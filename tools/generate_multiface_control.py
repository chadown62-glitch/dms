#!/usr/bin/env python3
"""Synthetic spatial multi-face control, using two copies of a public-domain portrait.
Not a real multi-person dataset, gaze ground truth, or identity test."""
import argparse
import hashlib
from pathlib import Path
import subprocess
from PIL import Image
from skimage import data

EXPECTED = "88431cd9653ccd539741b555fb0a46b61558b301d4110412b5bc28b5e3ea6cb5"
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists():
        raise ValueError("Output already exists")
    src = Path(data.__file__).parent / "astronaut.png"
    if hashlib.sha256(src.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError("Unexpected portrait asset")
    portrait = Image.open(src).convert("RGB").crop((105,15,365,275)).resize((480,480), Image.Resampling.BICUBIC)
    frames = []
    for left,right in [(True,False),(True,True),(False,True)]:
        canvas = Image.new("RGB",(960,480),(128,128,128))
        if left:
            canvas.paste(portrait,(0,0))
        if right:
            canvas.paste(portrait,(480,0))
        frames.append(canvas.tobytes())
    cmd = ["ffmpeg","-nostdin","-v","error","-f","rawvideo","-pix_fmt","rgb24","-s","960x480","-r","30","-i","pipe:0","-an","-c:v","libvpx","-deadline","realtime","-threads","2",str(args.output)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        try:
            for i in range(450):
                proc.stdin.write(frames[0 if i<150 else 1 if i<300 or i>=390 else 2])
        finally:
            proc.stdin.close()
        if proc.wait(timeout=60):
            raise RuntimeError("Unable to generate multi-face fixture")
    print("0-5s left only; 5-10s both; 10-13s right only; 13-15s both.")
if __name__=="__main__":
    main()
