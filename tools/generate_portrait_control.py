#!/usr/bin/env python3
"""Public-domain NASA portrait fixture; not a natural driver video."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import tempfile

EXPECTED = "88431cd9653ccd539741b555fb0a46b61558b301d4110412b5bc28b5e3ea6cb5"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--occlusion", action="store_true", help="Synthetic full-frame occlusion at 5–7 s")
    args = parser.parse_args()
    from skimage import data
    from PIL import Image
    # Pinned source bundled with scikit-image 0.26.0, verify exact asset.
    source = Path(data.__file__).parent / "astronaut.png"
    if hashlib.sha256(source.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError("Unexpected public-domain source image digest")
    if args.output.exists():
        raise ValueError("Output already exists")
    with tempfile.TemporaryDirectory() as d:
        still = Path(d) / "portrait.png"
        # Crop to upper body / face region of source to approximate camera framing.
        Image.open(source).crop((105, 15, 365, 275)).save(still)
        filters = "scale=480:480,pad=640:480:80:0:gray,fps=30"
        if args.occlusion:
            filters += ",drawbox=x=0:y=0:w=iw:h=ih:color=gray:t=fill:enable='between(t,5,7)'"
        subprocess.run(["ffmpeg","-nostdin","-v","error","-loop","1","-i",str(still),
                        "-vf",filters,
                        "-t","12","-an","-c:v","libvpx","-threads","2",str(args.output)],
                        check=True,timeout=60)
    print("Generated static portrait control (NASA public-domain photograph); no motion/gaze accuracy claim.")

if __name__ == "__main__":
    main()
