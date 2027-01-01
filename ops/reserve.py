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
from gate import published, complete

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


def covered(runs, now, this):
    # Plan at most once per 12 h. The 12 h overlap protects renewal from lost
    # cron events. Finished/cancelled plans never count. Prefer older requests
    # if two timers arrive together.
    return any(r['id'] < this and r['event'] in ('schedule','workflow_dispatch')
               and r['head_branch']=='main' and r['status'] != 'completed'
               and 0 <= now - epoch(r['created_at']) < 12*H for r in runs)


def active_plans(now, this, request=api):
    # Filter by active states so short, completed checks cannot push a whole
    # day's reservations out of the first results page. A workflow_run can be
    # either a one-off recovery or a day plan seeded by the normal schedule.
    for state in ('waiting','in_progress'):
        path='workflows/reserve.yml/runs?branch=main&per_page=100&status='+state
        for r in request(path)['workflow_runs']:
            if r['event']=='workflow_run' and r['id']<this:
                jobs=request('runs/'+str(r['id'])+'/jobs?per_page=100')['jobs']
                if not any(j['name'].startswith('reserve at hour ') for j in jobs):
                    continue
                r=dict(r,event='schedule')
            if covered([r],now,this):
                return True
    return False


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
        # Only native schedule events (plus an explicit manual day plan) can
        # renew a plan. A release dispatched by this workflow cannot renew it.
        if run['event']!='schedule':
            return note('No additional retry is needed for this request.')
    if active_plans(now,int(os.environ['GITHUB_RUN_ID'])):
        return note('An active release plan already covers the next 12 hours.')
    first,minutes = aligned(time.time())
    note('Planned checks from '+label(first)+' through '+label(first+23)+' UTC+8. First wait: '+str(minutes)+' min.')
    output(mode='reserve',first=first,delay=f'lantu-release-{minutes:02}m')


def arrange_check(hour):
    # Arrange exactly one check before requesting inference so even an aborted
    # publication has a recovery path. A recovery cannot arm another check.
    if int(time.time())-hour*H >= 35*60:
        return
    try:
        result=api('workflows/recheck.yml/dispatches', {
            'ref':'main','inputs':{'issue':str(hour)},'return_run_details':True})
        note('Reserved a single 15-minute follow-up. '+result.get('html_url',''))
    except (OSError,ValueError) as ex:
        note('::warning::Follow-up unavailable: '+type(ex).__name__+'. Continuing with publication.')


def check_renewal(offset):
    # At most one additional day if native cron events have gone missing.
    # A bot-originated emergency plan is explicitly ineligible for this handoff.
    if offset != 18*60 or os.environ.get('GITHUB_ACTOR','github-actions[bot]')=='github-actions[bot]':
        return
    try:
        if not active_plans(int(time.time()),float('inf')):
            result=api('workflows/reserve.yml/dispatches',{'ref':'main','return_run_details':True})
            note('No recent renewal. Requested one bounded backup plan. '+result.get('html_url',''))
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
