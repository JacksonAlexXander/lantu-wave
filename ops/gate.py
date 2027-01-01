"""Before downloading models, check whether Pages already serves the current complete issue."""
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

LIVE = 'https://jacksonalexxander.github.io/lantu-wave/live.json'
HOUR = 3_600_000
STATIONS = {'C6W08','46787A','46735A','C6W10'}

def published():
    with urllib.request.urlopen(LIVE+'?check='+str(time.time_ns()),timeout=15) as response:
        return json.loads(response.read(4_000_000))

def decide(local, now, event, read=published):
    hour = now // HOUR * HOUR
    if local['issued'] > hour:
        raise RuntimeError('The archived issue is newer than the runner clock.')
    if event!='schedule' or local['issued']<hour:
        return 'forecast'
    ready={s['id'] for s in local['buoys'] if len(s.get('v4',[]))==24}
    if ready!=STATIONS or len(local['sites'])!=10 or not local.get('cloud',{}).get('run'):
        return 'forecast'
    try:
        online=read()
    except (ValueError,OSError,TimeoutError):
        return 'republish'
    if online.get('issued',0)>local['issued'] or (online.get('issued')==local['issued'] and online.get('cloud',{}).get('completed',0)>local['cloud']['completed']):
        raise RuntimeError('A newer publication exists. Refusing to overwrite it.')
    return 'skip' if local==online else 'republish'

if __name__=='__main__':
    local=json.loads(Path('web/live.json').read_bytes())
    mode=decide(local,int(time.time()*1000),os.environ['GITHUB_EVENT_NAME'])
    with open(os.environ['GITHUB_OUTPUT'],'a')as stream:
        print('mode='+mode,file=stream)
    message={'skip':'Current issue already available on Pages with all four V4 forecasts.',
             'republish':'Publishing the existing verified issue again. No new inference needed.',
             'forecast':'Generating and verifying the latest forecast.'}[mode]
    print(message)
    if 'GITHUB_STEP_SUMMARY' in os.environ:
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a')as stream:
            print(message,file=stream)
