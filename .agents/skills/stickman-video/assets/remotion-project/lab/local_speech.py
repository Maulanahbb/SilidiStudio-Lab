"""Offline Indonesian speech adapter. Generated files only; no provider impersonation."""
import hashlib, json, subprocess, sys, tempfile, wave
from datetime import datetime, timezone
from pathlib import Path

path=Path(sys.argv[1])
data=json.loads(path.read_text(encoding="utf-8"))
out=Path("output/audio"); out.mkdir(parents=True,exist_ok=True)
now=datetime.now(timezone.utc).isoformat()
provider="local-espeak-ng"
version=subprocess.check_output(["espeak-ng","--version"],text=True).splitlines()[0]
manifest={"version":1,"activeProvider":provider,"scenesPath":str(path),"generatedAt":now,"scenes":{}}
for s in data["scenes"]:
    sid=s["id"]; text=s["text"]
    key=hashlib.sha256((version+"|id|186|"+text).encode()).hexdigest()[:16]
    name=f"{sid}_{key}.wav"; wav=out/name
    with tempfile.TemporaryDirectory() as d:
        raw=Path(d)/"speech.wav"
        subprocess.run(["espeak-ng","-v","id","-s","186","-p","46","-w",str(raw),text],check=True)
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(raw),"-af","highpass=f=85,lowpass=f=6800,volume=1.15","-ar","44100","-ac","1","-c:a","pcm_s16le",str(wav)],check=True)
    with wave.open(str(wav),"rb") as f:
        duration=f.getnframes()/f.getframerate()
    entry={"sceneId":sid,"cacheKey":key,"provider":provider,"voiceId":"id","modelId":version,"style":"offline synthetic preview","rate":"186 wpm","pitch":"46","durationSec":duration,"audioFileName":name}
    meta={**entry,"format":"wav","sampleRate":44100,"channels":1,"charCount":len(text),"createdAt":now}
    (out/f"{sid}_{key}.meta.json").write_text(json.dumps(meta,indent=2),encoding="utf-8")
    manifest["scenes"][sid]=entry
    print(sid,round(duration,2),name,flush=True)
(out/"tts-manifest.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
