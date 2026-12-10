"""Independent ToonStory CI adapter. Original source archive is not modified."""
import hashlib
import json
import os
import re
import stat
import subprocess
import sys
import zipfile
from fractions import Fraction
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "toonstory"
JOB = SRC / "jobs" / "ci"
ARCHIVE = ROOT / "toonstory.zip"
CONFIG = ROOT / "toonstory-ci" / "render-config.json"
STATE = ROOT / "toonstory-ci" / ".resolved-config.json"
ORIGINAL_SHA = "63a07f0cfe15d68404a332bae0162dc2ebbdd7b75b3504b171d21448c2ef885e"
DEFAULT_SAMPLES = {"check": 4, "preview": 8, "final": 48}


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def prepare():
    config = {"mode": "check", "story": "jam_kantor.json", "samples": 0,
              "sha256": ORIGINAL_SHA}
    if CONFIG.exists():
        config.update(load(CONFIG))
    if os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch":
        inputs = load(Path(os.environ["GITHUB_EVENT_PATH"])).get("inputs", {})
        for key in ("mode", "story", "samples"):
            if inputs.get(key) not in (None, ""):
                config[key] = inputs[key]
    require(config["mode"] in DEFAULT_SAMPLES, "Unknown render mode")
    require(bool(re.fullmatch(r"[A-Za-z0-9_-]+\.json", config["story"])), "Invalid story filename")
    config["samples"] = int(config["samples"]) or DEFAULT_SAMPLES[config["mode"]]
    require(1 <= config["samples"] <= 256, "Samples must be 1..256")
    require(ARCHIVE.is_file(), "Upload original toonstory.zip at repository root on studio/toonstory.")
    actual = hashlib.sha256(ARCHIVE.read_bytes()).hexdigest()
    require(actual == config["sha256"], "Source ZIP SHA-256 mismatch. Review and explicitly update config for a new source version.")
    require(not SRC.exists(), "Unexpected extracted source; use a clean checkout.")
    with zipfile.ZipFile(ARCHIVE) as archive:
        require(sum(x.file_size for x in archive.infolist()) <= 100 * 1024 * 1024, "Source ZIP exceeds extraction limit")
        seen = set()
        for member in archive.infolist():
            p = PurePosixPath(member.filename)
            require(not p.is_absolute() and p.parts and p.parts[0] == "toonstory" and
                    ".." not in p.parts and "\\" not in member.filename and
                    not stat.S_ISLNK(member.external_attr >> 16) and
                    str(p) not in seen,
                    "Unsafe or duplicate ZIP member: " + member.filename)
            seen.add(str(p))
        require(archive.testzip() is None, "ZIP CRC failure")
        archive.extractall(ROOT)
    for file in ("run.py", "engine/tts.py", "engine/plan.py", "engine/textures.py",
                 "engine/bl_render.py", "engine/compose.py", "engine/fonts/Poppins-Bold.ttf",
                 "engine/fonts/ArchivoBlack-Regular.ttf", "engine/fonts/ComicRelief-Regular.ttf",
                 "engine/fonts/ComicRelief-Bold.ttf", "stories/" + config["story"]):
        require((SRC / file).is_file(), "Missing engine input: " + file)
    story = load(SRC / "stories" / config["story"])
    require(story.get("fps", 30) == 30, "ToonStory source format is locked to 30 fps")
    shots = story.get("shots", [])
    require(bool(shots) and all(isinstance(s.get("vo"), str) and s["vo"].strip() for s in shots),
            "Every shot needs narration")
    subprocess.run([sys.executable, "-m", "compileall", "-q", str(SRC / "run.py"),
                    str(SRC / "engine")], check=True)
    write(STATE, config)
    print("Verified source SHA256:", actual)
    print("Render config:", config, "shots:", len(shots))


def render():
    config = load(STATE)
    mode = config["mode"]
    cmd = [sys.executable, "-u", "run.py", "stories/" + config["story"],
           "--job", "ci", "--engine", "CYCLES", "--device", "CPU",
           "--samples", str(config["samples"])]
    if mode == "check":
        cmd += ["--check", "--preview", "--fake-tts"]
    elif mode == "preview":
        cmd += ["--preview"]
    print("Executing:", cmd, flush=True)
    subprocess.run(cmd, cwd=SRC, check=True)


def qa():
    from PIL import Image
    config = load(STATE)
    mode = config["mode"]
    tl = load(JOB / "timeline.json")
    words = load(JOB / "words.json")
    shots = tl["shots"]
    fps = tl["fps"]
    require(fps == 30 and tl["frame_start"] == 1 and shots[0]["f0"] == 1 and
            shots[-1]["f1"] == tl["frame_end"] and
            all(a["f1"] + 1 == b["f0"] for a, b in zip(shots, shots[1:])),
            "Timeline continuity failure")
    require(all(s["f1"] - s["f0"] + 1 >= 6 for s in shots), "Invalid shot duration")
    require(bool(words["words"]), "Missing word timing")
    result = {"status": "pass", "mode": mode, "source_sha256": config["sha256"],
              "fps": fps, "shots": len(shots), "frames": tl["frame_end"],
              "duration_sec": tl["frame_end"] / fps}
    if mode == "check":
        expected = [(s["f0"] + s["f1"]) // 2 for s in shots][::max(1, len(shots) // 6)]
        for f in expected:
            path = JOB / "stills" / f"still_{f:04d}.png"
            require(path.is_file(), "Missing expected still: " + path.name)
            with Image.open(path) as im:
                require(im.size == (540, 960), "Wrong still resolution")
                im.verify()
        require((JOB / "scene.blend").stat().st_size > 0, "Missing scene.blend")
        result.update(stills=len(expected), resolution="540x960", narration="estimated timing only")
    else:
        output = JOB / (mode + ".mp4")
        require(output.is_file() and output.stat().st_size > 0, "Missing video output")
        probe = json.loads(subprocess.check_output([
            "ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format",
            "-of", "json", str(output)], text=True))
        video = next((s for s in probe["streams"] if s["codec_type"] == "video"), {})
        audio = next((s for s in probe["streams"] if s["codec_type"] == "audio"), {})
        require((video.get("width"), video.get("height")) == (1080, 1920) and
                video.get("codec_name") == "h264" and
                Fraction(video.get("avg_frame_rate", "0/1")) == fps and
                int(video.get("nb_read_frames", 0)) == tl["frame_end"],
                "Video format or frame count mismatch")
        require(audio.get("codec_name") == "aac" and (JOB / "vo.mp3").stat().st_size > 0,
                "Narration missing; never pass a silent video as final")
        require(abs(float(probe["format"]["duration"]) - result["duration_sec"]) < 0.15,
                "Output duration mismatch")
        require(bool(load(JOB / "captions.json")), "Missing captions")
        result.update(resolution="1080x1920", codec="h264", audio="aac",
                      output=output.name, bytes=output.stat().st_size)
    write(JOB / "qa.json", result)
    print(json.dumps(result, indent=2))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("### ToonStory QA passed\n\n")
            for key, value in result.items():
                f.write(f"- **{key}:** {value}\n")


if __name__ == "__main__":
    {"prepare": prepare, "render": render, "qa": qa}[sys.argv[1]]()
