#!/usr/bin/env python3
"""Compare full-frame inference profiles on an identical clip and host.
Do not promote a profile based on synthetic controls or throughput alone."""
import argparse
import json
from pathlib import Path
from statistics import median
from types import SimpleNamespace
from real_video_bench import run

def expected_size(decoded, profile):
    w,h=decoded["width"],decoded["height"]
    if not isinstance(w,int) or not isinstance(h,int) or min(w,h)<1:
        raise ValueError("Invalid decoded dimensions")
    scale=1 if profile=="native" else min(1,int(profile)/max(w,h))
    return {"width":max(1,int(w*scale+.5)),"height":max(1,int(h*scale+.5))}

def summarize(rows):
    out={}
    for profile in ("native","480","360"):
        attempts=[r for r in rows if r["profile"]==profile]
        valid=[r for r in attempts if r["verdict"]=="PASS_STATIC_PORTRAIT_CONTROL_ONLY"]
        out[profile]={"attempts":len(attempts),"successful":len(valid),
            "medianFPS":median(r["fps"] for r in valid) if valid else None,
            "medianP95Ms":median(r["p95Ms"] for r in valid) if valid else None,
            "worstUnknownFraction":max(r["unknown"] for r in valid) if valid else None,
            "inputSizes":[r["size"] for r in valid]}
    complete=all(v["attempts"]==v["successful"]==3 for v in out.values())
    if complete:
        complete=(len({(r["inputSha256"],r["applicationSha256"],json.dumps(r["platform"],sort_keys=True),json.dumps(r["decodedSize"],sort_keys=True)) for r in rows})==1
                  and all(r["backend"]=="CPU" and r["size"]==expected_size(r["decodedSize"],r["profile"]) for r in rows)
                  and all({r["repeat"] for r in rows if r["profile"]==p}=={1,2,3} for p in out))
    return {"schema":"dms-resolution-comparison-1","verdict":"REVIEW_REQUIRED" if complete else "BLOCKED_OR_FAILED",
            "summary":out,"runs":rows,
            "limitations":["Static portrait control only; no dynamic human gaze accuracy or physical camera qualification.",
                           "Successful-run summaries are descriptive; failed runs are retained. Native remains reference."]}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--video",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--authorized-input",action="store_true",required=True)
    p.add_argument("--allow-external-runtime",action="store_true",required=True)
    p.add_argument("--headed",action="store_true")
    args=p.parse_args()
    if args.output.exists():
        raise ValueError("Choose a fresh output")
    rows=[]
    for repeat,order in enumerate((("native","480","360"),("480","360","native"),("360","native","480")),1):
        for profile in order:
            opts=SimpleNamespace(video=args.video,mode="replay",backend="CPU",zone="all",input_profile=profile,
                seconds=10,calibrate_at=0,speed=50,overlay=False,headed=args.headed,
                negative_control=False,positive_control=True,trace_output=None)
            try:
                r=run(opts)
                if r["inputProfile"]!=profile:
                    raise ValueError("Unexpected input profile")
                rows.append({"repeat":repeat,"profile":profile,"backend":r["initializedBackend"],
                    "inputSha256":r["inputSha256"],"applicationSha256":r["applicationSha256"],
                    "platform":r["platform"],"decodedSize":r["decodedSize"],"size":r["inferenceInputSize"],
                    "fps":r["pipeline"]["averageProcessedFps"],"p95Ms":r["pipeline"]["callbackToDecision"]["p95Ms"],
                    "unknown":r["observations"]["calibratedUnknownFraction"],"verdict":r["verdict"],
                    "controlFailure":r.get("controlFailure"),"observations":r["observations"],"pipeline":r["pipeline"]})
            except Exception as exc:
                rows.append({"repeat":repeat,"profile":profile,"verdict":"BLOCKED_OR_FAILED","errorType":type(exc).__name__})
    result=summarize(rows)
    args.output.write_text(json.dumps(result,indent=2)+"\n")
    print(json.dumps(result,indent=2))
    if result["verdict"]=="BLOCKED_OR_FAILED":
        raise SystemExit(1)
if __name__=="__main__":
    main()
