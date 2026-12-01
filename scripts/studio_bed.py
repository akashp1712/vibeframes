#!/usr/bin/env python3
"""StackTale bed (quiet A-minor pad + soft scene pops) from content-studio's studiokit.stacktale_audio.bed, unchanged.
STUDIO_DIR=/path/to/content-studio python3 scripts/studio_bed.py --total 12.0 --starts 0,4.2,8.0 --out bed.wav  (needs numpy, soundfile)"""
import argparse, os, sys
ap = argparse.ArgumentParser(); ap.add_argument("--total", type=float, required=True); ap.add_argument("--starts", default="0"); ap.add_argument("--out", required=True)
a = ap.parse_args()
studio = os.environ.get("STUDIO_DIR")
if not studio or not os.path.isdir(studio): sys.exit("set STUDIO_DIR to a content-studio checkout")
sys.path.insert(0, studio)
import soundfile as sf
from studiokit.stacktale_audio import bed, SR
pad, fx = bed(a.total, [float(x) for x in a.starts.split(",") if x])
sf.write(a.out, pad + fx, SR)
