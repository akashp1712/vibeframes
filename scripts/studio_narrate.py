#!/usr/bin/env python3
"""Bridge to content-studio's free voices (reelkit.tts.synth, default provider edge-tts). Reads a JSON list of lines on stdin,
writes <out>/line-N.wav and <out>/narration.json: {"lines":[{"wav","duration","words":[{"w","s","e"}]}]}.
Calls content-studio's code unchanged: STUDIO_DIR=/path/to/content-studio python3 scripts/studio_narrate.py --voice andrew --out DIR
Paid providers are refused here on purpose (free voices only)."""
import argparse, json, os, sys

ap = argparse.ArgumentParser()
ap.add_argument("--voice", default="andrew")
ap.add_argument("--rate", default="+0%")
ap.add_argument("--out", required=True)
a = ap.parse_args()
studio = os.environ.get("STUDIO_DIR")
if not studio or not os.path.isdir(studio):
    sys.exit("set STUDIO_DIR to a content-studio checkout")
if os.environ.get("REEL_TTS_PROVIDER", "edge") != "edge":
    sys.exit("only the free edge provider is allowed in this adapter (unset REEL_TTS_PROVIDER)")
sys.path.insert(0, studio)
from reelkit.tts import synth  # noqa: E402

lines = json.load(sys.stdin)
os.makedirs(a.out, exist_ok=True)
out = []
for i, text in enumerate(lines):
    wav, words, dur = synth(text, {"provider": "edge", "voice": a.voice, "rate": a.rate}, os.path.join(a.out, f"line-{i}"))
    out.append({"wav": wav, "duration": round(float(dur), 3), "words": words})
json.dump({"lines": out}, open(os.path.join(a.out, "narration.json"), "w"), indent=1)
print(json.dumps({"ok": True, "lines": len(out)}))
