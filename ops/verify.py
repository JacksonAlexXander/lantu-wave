"""Validate current data and compare later observations to first-saved forecasts."""
import datetime as dt
import json
import math
import os
from pathlib import Path
import sys
import time

HOUR = 3_600_000
SITES = {"C6W08":"马祖","46787A":"金门","46735A":"澎湖","C6W10":"七美"}
MODELS = ("v4","ty","storm","joint")
WEB = Path("web")
WAITING = Path("ops/waiting.json")
LIVE = WEB / "live.json"

def check(condition, message):
    if not condition:
        raise ValueError(message)

def validate(d,previous,now):
    stamp = d["issued"]
    cloud = d["cloud"]
    check(stamp%HOUR==0 and stamp>=previous["issued"],"older or invalid issue")
    check(stamp<=d["fetched"]<=cloud["completed"]<=now<stamp+HOUR,"invalid processing or issue time")
    check(len(d["sites"])==10 and d["sites"][0]["name"]=="平潭东侧","invalid grid count or location")
    check(len({s["name"] for s in d["sites"]})==10,"duplicate grid")
    check(len({b["id"] for b in d["buoys"]})==len(d["buoys"]),"duplicate station")
    def series(values):
        return len(values)==24 and all(math.isfinite(v) for v in values)
    for s in d["sites"]:
        for k in ("h","grid","gfs","wind","windDir","period","direction","background"):
            check(series(s[k]),"incomplete "+k)
        check(all(0<=v<30 for v in s["h"]),"bad wave height")
    for b in d["buoys"]:
        check(SITES[b["id"]]==b["name"] and 6<=b["site"]<=9,"invalid station")
        check(all(row[0]<=stamp and 0<row[1]<24 for row in b["rows"]),"future or missing observation")
        for k in MODELS:
            if k in b:
                check(series(b[k]) and "joint" in b and all(0<=v<30 for v in b[k]),"invalid buoy series")
        if "v4" in b:
            check("ty" in b and series(b["v4pi"]) and min(b["v4pi"])>0,"missing V4 interval")
    counts = {k:sum(k in b for b in d["buoys"]) for k in MODELS}
    check(cloud["counts"]==counts, "incorrect coverage report")
    if stamp==previous["issued"] and "cloud" in previous:
        def rank(archive):
            return {b["id"]:next((len(MODELS)-i for i,k in enumerate(MODELS) if k in b),0) for b in archive["buoys"]}
        before,after=rank(previous),rank(d)
        check(all(after.get(s,0)>=level for s,level in before.items()),"same issue would degrade a station")
    json.dumps(d, allow_nan=False)

def update(d,previous,waiting,run):
    stamp = d["issued"]
    completed = d["cloud"]["completed"]
    track = previous.get("forward",{})
    old = track.get("rows",[])
    by_key = {(r["id"],r["issue"],r["lead"]):r for r in old}
    obs = {(b["id"],row[0]):row[1] for b in d["buoys"] for row in b["rows"]}
    pending = {(b["id"],b["issue"]):b for b in waiting if stamp-b["issue"]<=72*HOUR}
    added = 0
    for b in d["buoys"]:
        if "joint" not in b or (b["id"],stamp) in pending:
            continue
        method = next(k for k in MODELS if k in b)
        pending[b["id"],stamp] = dict(id=b["id"],issue=stamp,completed=completed,method=method,
                     pred=b[method],old=b["joint"],base=b["lastInput"],file=run)
        added+=1
    for (code,t),a in pending.items():
        # The display window (24 issues) is shorter than our observation retry
        # window (72 h). Never count evicted rows again on the following run.
        matched=set(a.get("matched",[]))
        for lead,pred in enumerate(a["pred"],1):
            valid=t+lead*HOUR
            key=(code,t,lead)
            if key in by_key:
                matched.add(lead)
            if lead in matched or not a["completed"]<valid<completed or (code,valid) not in obs:
                continue
            matched.add(lead)
            by_key[key]=dict(id=code,name=SITES[code],issue=t,completed=a["completed"],lead=lead,
                valid=valid,seen=completed,obs=obs[code,valid],pred=pred,base=a["base"],method=a["method"],
                old=a["old"][lead-1],file=a["file"],obsfile=run)
        a["matched"]=sorted(matched)
    # Keep the web response bounded. Retain every original forecast in the commit history.
    issues=sorted({k[1] for k in by_key})[-24:]
    rows=[r for k,r in sorted(by_key.items(),key=lambda pair:(pair[0][1],pair[0][0],pair[0][2])) if k[1] in issues]
    for r in rows:
        check(r["issue"]<=r["completed"]<r["valid"]<r["seen"] and r["valid"]==r["issue"]+r["lead"]*HOUR,"timing mismatch")
    d["forward"]=dict(issues=issues,rows=rows,total=track.get("total",0)+len(by_key)-len(old),saved=track.get("saved",0)+added)
    d["cloud"]["run"]=run
    return list(pending.values())

def write(path,d):
    tmp=path.with_suffix(".tmp")
    text=json.dumps(d,allow_nan=False,ensure_ascii=False,separators=(",",":"))
    # Stable boundaries between records keep hourly diffs small.
    tmp.write_text(text.replace("},{", "},\n{")+"\n",encoding="utf-8")
    check(json.loads(tmp.read_bytes())==d,"JSON roundtrip failed")
    tmp.replace(path)

def main():
    now=int(time.time()*1000)
    d=json.loads(Path(sys.argv[1]).read_bytes())
    prior=json.loads(LIVE.read_bytes())
    validate(d,prior,now)
    run = "actions-"+os.environ["GITHUB_RUN_ID"]+"-"+os.environ["GITHUB_RUN_ATTEMPT"]
    waiting=update(d,prior,json.loads(WAITING.read_bytes()) if WAITING.exists() else [],run)
    for name in ("index.html","app.js","stats.json","v4.json","v4.bin","replay.bin","field4.json","lucide-LICENSE.txt"):
        check((WEB/name).stat().st_size>0,"missing website asset")
    for p in WEB.rglob("*"):
        check(not p.is_symlink() and (p.is_dir() or p.suffix in {".css",".html",".js",".bin",".png",".txt",".json"}),"unsafe publication path")
    write(WAITING,waiting)
    write(LIVE,d)
    when=dt.datetime.fromtimestamp(d["issued"]/1000,dt.timezone(dt.timedelta(hours=8)))
    summary=f'Forecast issued {when:%Y-%m-%d %H:%M} UTC+8 · 10 grids · {d["cloud"]["counts"]["v4"]}/4 V4 buoys · {len(d["forward"]["rows"])} verified pairs in current window'
    print(summary)
    if "GITHUB_STEP_SUMMARY" in os.environ:
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as f:
            print("### "+summary,file=f)

if __name__=="__main__":
    main()

