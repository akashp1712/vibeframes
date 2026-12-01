#!/usr/bin/env python3
"""Bridge to content-studio's free voices (reelkit.tts.synth, default provider edge-tts). Reads a JSON list of lines on stdin,
writes <out>/line-N.wav and <out>/narration.json: {"lines":[{"wav","duration","words":[{"w","s","e"}]}]}.
Calls content-studio's code unchanged: STUDIO_DIR=/path/to/content-studio python3 scripts/studio_narrate.py --voice andrew --out DIR
Paid providers are refused here on purpose (free voices only)."""
import argparse, json, os, sys

ap = argparse.ArgumentParser()
ap.add_argument("--voice", default="andrew")
ap.add_argument("--rate", default="+0%")
ap.add_argument("--engine", default=os.environ.get("NARRATION_ENGINE", "edge"), choices=["edge", "kokoro"])
ap.add_argument("--out", required=True)
a = ap.parse_args()
studio = os.environ.get("STUDIO_DIR")
if not studio or not os.path.isdir(studio):
    sys.exit("set STUDIO_DIR to a content-studio checkout")
if os.environ.get("REEL_TTS_PROVIDER", "edge") != "edge":
    sys.exit("only the free edge provider is allowed in this adapter (unset REEL_TTS_PROVIDER)")
lines = json.load(sys.stdin)
os.makedirs(a.out, exist_ok=True)
out = []
if a.engine == "kokoro":
    # StackTale brand voice: content-studio's vendor/stacktale/kokoro_say.py, run unchanged in its own venv (kokoro-onnx, free, local).
    # STUDIO_KOKORO_DIR = folder with kokoro-v1.0.onnx + voices-v1.0.bin; PYTHON = a python with kokoro-onnx + faster-whisper.
    import subprocess, yaml
    bv = yaml.safe_load(open(os.path.join(studio, "brand/stacktale/brand.yaml"))).get("voice", {})
    job = {"voice": bv.get("voice", "bm_fable:70,bm_george:30"), "speed": bv.get("speed", 0.96), "lang": bv.get("lang", "en-gb"),
           "cache": os.path.abspath(a.out), "lines": [{"id": f"l{i}", "text": t} for i, t in enumerate(lines)]}
    jp = os.path.join(a.out, "job.json"); json.dump(job, open(jp, "w"))
    r = subprocess.run([os.environ.get("PYTHON", sys.executable), os.path.join(studio, "vendor/stacktale/kokoro_say.py"), jp], capture_output=True, text=True)
    if r.returncode: sys.exit("kokoro failed: " + r.stderr[-600:])
    res = json.loads(r.stdout.strip().splitlines()[-1])
    for i in range(len(lines)):
        v = res[f"l{i}"]
        out.append({"wav": v["wav"], "duration": round(float(v["dur"]), 3), "words": v["words"]})
    json.dump({"lines": out}, open(os.path.join(a.out, "narration.json"), "w"), indent=1)
    print(json.dumps({"ok": True, "lines": len(out), "engine": "kokoro"})); sys.exit(0)
sys.path.insert(0, studio)
from reelkit.tts import synth  # noqa: E402
for i, text in enumerate(lines):
    wav, words, dur = synth(text, {"provider": "edge", "voice": a.voice, "rate": a.rate}, os.path.join(a.out, f"line-{i}"))
    out.append({"wav": wav, "duration": round(float(dur), 3), "words": words})
json.dump({"lines": out}, open(os.path.join(a.out, "narration.json"), "w"), indent=1)
print(json.dumps({"ok": True, "lines": len(out)}))
