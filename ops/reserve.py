"""Queue a finite set of hourly Pages releases, independent of later cron delivery.

Only the GitHub runner's short-lived token can dispatch this repository's
forecast workflow. No website request or upstream data can supply a ref or URL.
"""
import datetime as dt
import json
import os
from pathlib import Path
import sys
import time
import urllib.request
from gate import published, complete, STATIONS

H = 3600
REPO = 'JacksonAlexXander/lantu-wave'
API = 'https://api.github.com/repos/' + REPO + '/actions/'
BJ = dt.timezone(dt.timedelta(hours=8))


def epoch(s):
    return int(dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp())


def label(hour):
    return dt.datetime.fromtimestamp(hour * H, BJ).strftime('%Y-%m-%d %H:00')


def api(path, data=None):
    if os.environ['GITHUB_REPOSITORY'] != REPO or os.environ['GITHUB_REF'] != 'refs/heads/main':
        raise ValueError('Unexpected repository or branch')
    req = urllib.request.Request(API+path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={'Accept':'application/vnd.github+json','Authorization':'Bearer '+os.environ['GH_TOKEN'],
                 'Content-Type':'application/json','User-Agent':'lantu-hourly-publication'})
    with urllib.request.urlopen(req, timeout=20) as r:
        raw = r.read()
        return json.loads(raw) if raw else {}


def note(message):
    print(message, flush=True)
    if 'GITHUB_STEP_SUMMARY' in os.environ:
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            print(message+'\n',file=f)


def output(**fields):
    with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
        for name,value in fields.items():
            print(name+'='+str(value),file=f)


def aligned(now):
    # Target :03 to :08 and round up to the next preconfigured 5-minute timer.
    # A delayed seed during the first three minutes may still serve this hour.
    hour, elapsed = divmod(int(now), H)
    first = hour if elapsed <= 180 else hour+1
    minutes = max(5, ((first*H+180-int(now)+299)//300)*5)
    if not 5 <= minutes <= 60:
        raise ValueError('No matching release timer')
    return first, minutes


def latest_plan(now, this, request=api):
    # Read actual scheduled hours, not run age: a successor can be waiting
    # overnight before its first issue. Ignore one-off recoveries entirely.
    latest = None
    for state in ('waiting','in_progress'):
        path='workflows/reserve.yml/runs?branch=main&per_page=100&status='+state
        for run in request(path)['workflow_runs']:
            if run['id'] >= this or run['head_branch']!='main' or run['status']=='completed':
                continue
            jobs=request('runs/'+str(run['id'])+'/jobs?per_page=100')['jobs']
            for j in jobs:
                if j['name'].startswith('reserve at hour '):
                    start = int(j['name'].split()[-1])
                    if now//H-24 < start <= now//H+16:
                        latest = start if latest is None else max(latest,start)
    return latest


def next_batch(now, latest, automatic):
    hour, sec = divmod(int(now), H)
    # One day at a time. After 6 successful clock hours, arrange the next
    # day with a 3-hour overlap, even when cron delivery is interrupted.
    # Round back to :03..:08 on each handoff instead of accumulating drift.
    if automatic and latest==hour-6 and 180 <= sec < 1080:
        return hour+15, 900-5*((sec-180)//300)
    if latest is not None and latest>hour-12:
        return None
    return aligned(now)


def current(hour, read=published):
    try:
        d = read()
        issue = d['issued']
        if issue > hour*H*1000:
            return True
        return issue == hour*H*1000 and complete(d)
    except (ValueError,KeyError,TypeError,AttributeError,TimeoutError,OSError):
        # The publisher has its own second guard and can restore a missing site.
        return False


def recovery_hour(run, now):
    start = epoch(run['created_at'])
    hour, elapsed = divmod(start,H)
    # A recovery can never create another recovery. Only requests started early
    # in this issue and still within the issue can receive a single delayed check.
    if (elapsed < 15*60 and start <= now < hour*H+35*60
            and run['head_branch']=='main' and run['head_repository']['full_name']==REPO
            and (run['event'] in ('workflow_dispatch','schedule') or run['conclusion']=='failure')):
        return hour
    return None


def plan():
    now = int(time.time())
    if os.environ['GITHUB_EVENT_NAME']=='workflow_run':
        run = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_bytes())['workflow_run']
        if run['head_repository']['full_name']!=REPO or run['head_branch']!='main':
            raise RuntimeError('Unexpected upstream repository or branch')
        if run['event']=='workflow_dispatch' and run.get('actor',{}).get('login')=='github-actions[bot]':
            return note('Automated releases already have an independent verification timer.')
        first = recovery_hour(run,now)
        if first is not None and (run['conclusion']!='success' or not current(first)):
            note('One additional publication check for '+label(first)+' UTC+8 in 15 minutes.')
            return output(mode='recover',first=first,delay='lantu-release-15m')
        # A forecast completion cannot initiate a new batch of releases.
        if run['event']!='schedule':
            return note('No additional retry is needed for this request.')
    latest=latest_plan(now,int(os.environ['GITHUB_RUN_ID']))
    automatic=(os.environ['GITHUB_EVENT_NAME']=='workflow_dispatch'
               and os.environ.get('GITHUB_ACTOR')=='github-actions[bot]')
    batch=next_batch(time.time(),latest,automatic)
    if not batch:
        return note('An active release plan already covers the next 12 hours.')
    first,minutes=batch
    note('Planned checks from '+label(first)+' through '+label(first+23)+' UTC+8. First wait: '+str(minutes)+' min.')
    output(mode='reserve',first=first,delay=f'lantu-release-{minutes:02}m')


def arrange_check(hour):
    # Each accepted request starts one independent 15-minute timer. Never
    # arm a new timer from :35 onward, even for a missing station.
    if int(time.time())-hour*H >= 35*60:
        return
    try:
        result=api('workflows/recheck.yml/dispatches', {
            'ref':'main','inputs':{'issue':str(hour)},'return_run_details':True})
        note('Reserved a 15-minute follow-up. '+result.get('html_url',''))
    except (OSError,ValueError) as ex:
        note('::warning::Follow-up unavailable: '+type(ex).__name__+'. Continuing with publication.')


def later_allowed(hour, now, started):
    # Check both the wall-clock deadline and the *actual* previous wait.
    # This caps the initial check plus subsequent checks at three per issue
    # and prevents a dispatch loop even if the environment timer is removed.
    return hour*H <= started <= now-900 and 900 <= now-hour*H < 35*60


def follow_up(hour, now):
    if (os.environ.get('GITHUB_WORKFLOW')!='Verify reserved forecast on Pages'
            or now-hour*H >= 35*60):
        return
    try:
        run=api('runs/'+str(int(os.environ['GITHUB_RUN_ID'])))
        if (run['path']=='.github/workflows/recheck.yml' and run['event']=='workflow_dispatch'
                and later_allowed(hour,now,epoch(run['created_at']))):
            arrange_check(hour)
    except (ValueError,OSError,KeyError) as ex:
        note('::warning::Could not schedule an additional check: '+type(ex).__name__)


def station_ready(data, hour, raw):
    # Only skip if all missing stations still lack the required t-1 reading.
    # A degraded model with valid input is always worth retrying.
    import io
    import xml.etree.ElementTree as ET
    import zipfile
    if data.get('issued')!=hour*H*1000:
        return True
    missing=STATIONS-{s['id'] for s in data['buoys'] if len(s.get('v4',[]))==24}
    if not missing or any(b['id'] in missing and b.get('joint') for b in data['buoys']):
        return True
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        for station in sorted(missing):
            f=z.getinfo(station+'.xml')
            if f.file_size>3_000_000:
                return True
            root=ET.fromstring(z.read(f))
            if root.findtext('.//{*}StationID')!=station:
                return True
            samples=root.findall('.//{*}StationObsTime')
            if not samples:
                return True
            for row in samples:
                if epoch(row.findtext('{*}DataTime'))!=(hour-1)*H:
                    continue
                try:
                    h=float(row.findtext('.//{*}WaveHeight'))
                except (ValueError,TypeError):
                    continue
                if 0<h<24:
                    return True
    return False


def station_pending(hour):
    # When the source cannot be checked reliably, give the main job a chance.
    try:
        data=published()
        if data['issued']!=hour*H*1000 or len(data['sites'])!=10:
            return False
        if any(len(s.get('h',[]))!=24 for s in data['sites']):
            return False
        src='https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/O-B0075-001.zip'
        with urllib.request.urlopen(src,timeout=20) as response:
            raw=response.read(12_000_000)
        return not station_ready(data,hour,raw)
    except Exception as ex:
        note('Station precheck unavailable: '+type(ex).__name__)
        return False


def check_renewal(offset):
    # Never renew at startup. A handoff requires an existing delayed job,
    # at least six elapsed hours and no newer reservation. Later attempts
    # cover service outages. The next plan checks coverage a second time.
    if offset not in (360,720,1080,1260,1380):
        return
    try:
        now=int(time.time())
        start=int(os.environ['FIRST'])
        if now-start*H < 6*H:
            return
        latest=latest_plan(now,float('inf'))
        if latest is not None and latest>start:
            return
        if next_batch(now,latest,True) is None:
            return
        result=api('workflows/reserve.yml/dispatches',{'ref':'main','return_run_details':True})
        note('Requested the next release window. '+result.get('html_url',''))
    except (OSError,ValueError,KeyError) as ex:
        note('::warning::Could not check renewal: '+type(ex).__name__)


def release():
    now = int(time.time())
    offset = int(os.environ['OFFSET'])
    mode = os.environ['MODE']
    if mode not in ('reserve','recover') or offset not in range(0,24*60,60) or (mode=='recover' and offset):
        raise ValueError('Invalid release slot')
    hour = int(os.environ['FIRST'])+offset//60
    seconds = now-hour*H
    if seconds < (900 if mode=='recover' else 0):
        raise RuntimeError('Timer fired early. Check the release environment. No dispatch.')
    if seconds >= H:
        if mode=='recover':
            return note('Expired recovery for '+label(hour)+' UTC+8. No historical backfill.')
        # Timer queues may be released late. Keep the other 23 slots useful
        # even if the very first job had to wait through a whole hour.
        note('Delayed slot for '+label(hour)+' UTC+8. Checking only the current issue.')
        hour = now//H
    if mode=='reserve':
        check_renewal(offset)
    if current(hour):
        return note('Already published complete 24 h forecasts for '+label(hour)+' UTC+8.')
    if mode=='reserve':
        arrange_check(hour)
    else:
        follow_up(hour,int(time.time()))
    if mode=='recover' and station_pending(hour):
        return note('Still missing required buoy observations. Kept the issued forecast and its original timestamps.')
    # Never hand a credential to the website. Only dispatch this fixed workflow on main.
    for attempt in range(3):
        if int(time.time())//H != hour:
            return note('Hour changed before dispatch.')
        try:
            result = api('workflows/forecast.yml/dispatches',{'ref':'main','return_run_details':True})
            return note('Requested forecast for '+label(hour)+' UTC+8. '+result.get('html_url',''))
        except OSError:
            if attempt == 2:
                raise
            time.sleep(4*(attempt+1))
            if current(hour):
                return note('Publication already caught up.')


if __name__=='__main__':
    {'plan':plan,'release':release}[sys.argv[1]]()
