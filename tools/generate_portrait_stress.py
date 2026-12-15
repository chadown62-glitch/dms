#!/usr/bin/env python3
"""Deterministic perturbations of a pinned public-domain portrait.
Not a natural-motion dataset, gaze ground truth, or physical-camera test."""
import argparse
import hashlib
import math
from pathlib import Path
import subprocess
from PIL import Image, ImageEnhance
from skimage import data

EXPECTED = "88431cd9653ccd539741b555fb0a46b61558b301d4110412b5bc28b5e3ea6cb5"
FPS = 30
DURATION = 30

def frame(portrait, t):
    image = portrait
    dx = dy = 0
    if 5 <= t < 10:
        dx = round(30 * math.sin((t - 5) * 2 * math.pi / 5))
        dy = round(20 * math.sin((t - 5) * 2 * math.pi / 5))
    elif 10 <= t < 15:
        image = image.rotate(12 * math.sin((t - 10) * 2 * math.pi / 5),
                             resample=Image.Resampling.BICUBIC, fillcolor=(128,128,128))
    elif 15 <= t < 20:
        factor = 1 - .35 * math.sin(math.pi * (t - 15) / 5)**2
        image = ImageEnhance.Brightness(image).enhance(factor)
    elif 20 <= t < 25:
        size = round(480 * (1 - .18 * math.sin(math.pi * (t - 20) / 5)**2))
        image = image.resize((size, size), Image.Resampling.BICUBIC)
    canvas = Image.new("RGB", (640,480), (128,128,128))
    canvas.paste(image, ((640-image.width)//2+dx, (480-image.height)//2+dy))
    return canvas

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.exists():
        raise ValueError("Output already exists")
    source = Path(data.__file__).parent / "astronaut.png"
    if hashlib.sha256(source.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError("Unexpected portrait asset")
    portrait = Image.open(source).convert("RGB").crop((105,15,365,275)).resize((480,480), Image.Resampling.BICUBIC)
    cmd = ["ffmpeg","-nostdin","-v","error","-f","rawvideo","-pix_fmt","rgb24","-s","640x480",
           "-r",str(FPS),"-i","pipe:0","-an","-c:v","libvpx","-deadline","realtime","-threads","2",str(args.output)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        try:
            for i in range(DURATION*FPS):
                proc.stdin.write(frame(portrait, i/FPS).tobytes())
        finally:
            proc.stdin.close()
        if proc.wait(timeout=60):
            raise RuntimeError("Unable to generate stress fixture")
    print("Synthetic portrait stress: 0-5s reference, 5-10 translation, 10-15 roll, 15-20 light, 20-25 scale, 25-30 recovery.")
if __name__ == "__main__":
    main()
