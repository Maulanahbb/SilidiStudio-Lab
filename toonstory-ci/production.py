"""ToonStory v1.1: frozen narration, sharded render, deterministic assembly, review gates."""
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
import runner as r

SHARD = r.ROOT / "toonstory-shard"
DOWNLOAD = r.ROOT / "toonstory-shards"


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def split_frames(total, count):
    if not 1 <= count <= 6 or total < 1:
        raise ValueError("Expected 1..6 shards and positive frame count")
    count = min(total, count)
    return [{"id": i + 1, "start": (i * total) // count + 1,
             "end": ((i + 1) * total) // count} for i in range(count)]


def out(name, value):
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
        f.write(f"{name}={value}\n")


def command(config, extra):
    cmd = [sys.executable, "-u", "run.py", "stories/" + config["story"],
           "--job", "ci", "--engine", "CYCLES", "--device", "CPU",
           "--samples", str(config["samples"])]
    if config["mode"] == "preview":
        cmd.append("--preview")
    subprocess.run(cmd + extra, cwd=r.SRC, check=True)


def validate_words(story, words):
    expected = [(i, w) for i, shot in enumerate(story["shots"]) for w in shot["vo"].split()]
    actual = [(w["shot"], w["text"]) for w in words["words"]]
    r.require(actual == expected, "Narration token coverage or shot order mismatch")
    duration = float(words["duration"])
    r.require(math.isfinite(duration) and duration > 0, "Invalid narration duration")
    prev = 0
    for w in words["words"]:
        a, b = w["t0"], w["t1"]
        r.require(math.isfinite(a) and math.isfinite(b) and 0 <= prev <= a < b <= duration + .1,
                  "Invalid/non-monotonic word timing")
        prev = a


def validate_captions(words, captions, total):
    r.require(bool(captions), "Missing captions")
    r.require([w for c in captions for w in c["text"].split()] ==
              [w["text"] for w in words["words"]], "Caption text is incomplete or reordered")
    prev = 0
    for c in captions:
        r.require(prev < c["f0"] <= c["f1"] <= total, "Caption overlap or frame range failure")
        r.require(1 <= len(c["text"].split()) <= 2, "Caption word-count style changed")
        prev = c["f1"]


def input_hashes():
    names = ["story.json", "words.json", "timeline.json", "vo.mp3"]
    names += [str(p.relative_to(r.JOB)) for p in sorted((r.JOB / "tex").rglob("*")) if p.is_file()]
    return {name: sha(r.JOB / name) for name in names}


def plan():
    config = r.load(r.STATE)
    mode = config["mode"]
    if mode == "check":
        out("mode", mode)
        out("matrix", json.dumps({"include": [{"id": 0}]}))
        return
    # A single true TTS request creates the shared timeline. Never use fake timing
    # or resynthesize narration separately in individual render shards.
    for attempt in range(3):
        try:
            command(config, ["--stage", "tts"])
            break
        except subprocess.CalledProcessError:
            if attempt == 2:
                raise
            print("TTS/plan attempt failed; retrying true TTS", flush=True)
            time.sleep(5 * (attempt + 1))
    story, words, tl = (r.load(r.JOB / p) for p in ["story.json", "words.json", "timeline.json"])
    validate_words(story, words)
    r.require(words.get("audio") == "vo.mp3" and (r.JOB / "vo.mp3").stat().st_size > 0,
              "Real voice audio required")
    r.require(tl["fps"] == 30 and tl["frame_start"] == 1, "Format changed")
    partitions = split_frames(tl["frame_end"], int(config.get("shards", 6)))
    frozen = {"config": config, "input_sha256": input_hashes(), "partitions": partitions,
              "frame_count": tl["frame_end"], "git_sha": os.environ.get("GITHUB_SHA", "")}
    r.write(r.JOB / "plan.json", frozen)
    out("mode", mode)
    out("matrix", json.dumps({"include": [{"id": p["id"]} for p in partitions]}))
    print("FROZEN PLAN:", json.dumps(frozen, indent=2))


def get_plan():
    frozen = r.load(r.JOB / "plan.json")
    r.require(frozen["config"] == r.load(r.STATE), "Resolved configuration mismatch")
    r.require(frozen["git_sha"] == os.environ.get("GITHUB_SHA", ""), "Commit mismatch")
    r.require(frozen["input_sha256"] == input_hashes(), "Frozen inputs changed")
    r.require(frozen["partitions"] == split_frames(frozen["frame_count"], len(frozen["partitions"])),
              "Partition integrity failed")
    return frozen


def size_for(config):
    return (540, 960) if config["mode"] == "preview" else (1080, 1920)


def verify_image(path, size):
    r.require(path.is_file() and path.stat().st_size > 0, "Missing frame: " + str(path))
    with Image.open(path) as im:
        r.require(im.size == size and im.format == "PNG", "Wrong frame format: " + str(path))
        im.verify()


def shard():
    frozen = get_plan()
    config = frozen["config"]
    sid = int(os.environ["SHARD_ID"])
    part = next(p for p in frozen["partitions"] if p["id"] == sid)
    frames = range(part["start"], part["end"] + 1)
    # Use the original engine's explicit still-frame range, avoiding edits to its
    # character, lighting, keyframes, interpolation, or scene construction.
    command(config, ["--stage", "render", "--stills", ",".join(map(str, frames))])
    SHARD.mkdir()
    (SHARD / "frames").mkdir()
    hashes = {}
    for f in frames:
        p = r.JOB / "stills" / f"still_{f:04d}.png"
        verify_image(p, size_for(config))
        name = f"{f:04d}.png"
        dest = SHARD / "frames" / name
        shutil.move(p, dest)
        hashes[name] = sha(dest)
    r.write(SHARD / "manifest.json", {"part": part, "plan_sha256": sha(r.JOB / "plan.json"),
                                     "frames": hashes})
    print("SHARD OK:", part)


def contact_sheet(story, tl, frames_dir):
    shots = tl["shots"]
    cols, w, h, label = 5, 180, 320, 24
    sheet = Image.new("RGB", (cols * w, ((len(shots) + cols - 1)//cols) * (h + label)), (23, 26, 30))
    draw = ImageDraw.Draw(sheet)
    for i, shot in enumerate(shots):
        f = (shot["f0"] + shot["f1"]) // 2
        with Image.open(frames_dir / f"{f:04d}.png") as im:
            xy = ((i % cols) * w, (i // cols) * (h + label))
            sheet.paste(im.convert("RGB").resize((w, h), Image.Resampling.LANCZOS), xy)
        draw.text((xy[0]+4, xy[1]+h+4), f"Shot {i+1:02d} | {(f-1)/tl['fps']:.2f}s", fill="white")
    sheet.save(r.JOB / "contact-sheet.jpg", quality=90)


def motion_review(story, tl, frames_dir):
    # Downsample native frames without captions, so flashing captions cannot
    # conceal a frozen visual. Hard cuts and scripted punch-ins are excluded.
    cuts = {s["f0"] for s in tl["shots"]}
    punches = {s["f0"]+int((s["f1"]-s["f0"])*spec["cam"]["punch"][0])
               for s, spec in zip(tl["shots"], story["shots"]) if "punch" in spec["cam"]}
    diffs, jumps, flat, freeze_runs = [], [], [], []
    prev = None
    freeze = None
    for f in range(1, tl["frame_end"] + 1):
        with Image.open(frames_dir / f"{f:04d}.png") as im:
            a = np.asarray(im.convert("L").resize((64, 112), Image.Resampling.BILINEAR), dtype=np.float32)
        if float(a.std()) < 2.0:
            flat.append(f)
        if prev is not None and f not in cuts and f not in punches:
            diff = float(np.abs(a-prev).mean())
            diffs.append(diff)
            if diff > 20:
                jumps.append({"frame": f, "delta": round(diff, 3)})
            if diff < .15:
                freeze = f if freeze is None else freeze
            elif freeze is not None:
                if f-freeze >= 15:
                    freeze_runs.append([freeze, f-1])
                freeze = None
        elif freeze is not None:
            if f-freeze >= 15:
                freeze_runs.append([freeze, f-1])
            freeze = None
        prev = a
    if freeze is not None and tl["frame_end"]+1-freeze >= 15:
        freeze_runs.append([freeze, tl["frame_end"]])
    return {"mean_frame_delta": round(float(np.mean(diffs)), 4) if diffs else None,
            "p95_frame_delta": round(float(np.percentile(diffs,95)), 4) if diffs else None,
            "flat_frame_count": len(flat), "flat_frame_examples": flat[:30],
            "near_freeze_runs": freeze_runs,
            "large_intra_shot_jumps": sorted(jumps, key=lambda j: j["delta"], reverse=True)[:30],
            "intentional_cuts_excluded": len(cuts)-1, "scripted_punches_excluded": len(punches)}


def audio_review(path):
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
                           "-vn", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json",
                           "-f", "null", "-"], capture_output=True, text=True, check=True)
    found = re.findall(r"\{\s*\"input_i\".*?\}", proc.stderr, re.S)
    r.require(bool(found), "Missing measured loudness")
    data = json.loads(found[-1])
    loudness, peak = float(data["input_i"]), float(data["input_tp"])
    r.require(math.isfinite(loudness) and math.isfinite(peak), "Audio is silent or invalid")
    r.require(-24 <= loudness <= -7 and peak <= .2, "Severe audio level failure")
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
                           "-vn", "-af", "silencedetect=noise=-45dB:d=0.8", "-f", "null", "-"],
                          capture_output=True, text=True, check=True)
    gaps = [float(d) for d in re.findall(r"silence_duration:\s*([\d.]+)", proc.stderr)]
    return {"integrated_lufs": loudness, "true_peak_dbtp": peak,
            "silences_over_0_8s": gaps, "target_lufs": -14,
            "target_level_pass": -16 <= loudness <= -12 and peak <= -1}


def assemble():
    frozen = get_plan()
    config = frozen["config"]
    # Require exactly one manifest per planned shard. Never publish a partial video.
    manifests = sorted(DOWNLOAD.glob("*/manifest.json"))
    r.require(len(manifests) == len(frozen["partitions"]), "Incomplete shard set")
    planned = {p["id"]: p for p in frozen["partitions"]}
    seen = set()
    frames_dir = r.JOB / ("frames_preview" if config["mode"] == "preview" else "frames")
    frames_dir.mkdir()
    for m in manifests:
        data = r.load(m)
        part = data["part"]
        sid = part["id"]
        r.require(sid in planned and sid not in seen and part == planned[sid], "Unexpected shard")
        r.require(data["plan_sha256"] == sha(r.JOB / "plan.json"), "Shard plan mismatch")
        expected = {f"{f:04d}.png" for f in range(part["start"], part["end"]+1)}
        r.require(set(data["frames"]) == expected, "Shard frame coverage mismatch")
        r.require({p.name for p in (m.parent / "frames").glob("*.png")} == expected,
                  "Unexpected shard files")
        for name in sorted(expected):
            p = m.parent / "frames" / name
            verify_image(p, size_for(config))
            r.require(sha(p) == data["frames"][name], "Frame checksum mismatch: " + name)
            shutil.move(p, frames_dir / name)
        seen.add(sid)
    r.require(len(list(frames_dir.glob("*.png"))) == frozen["frame_count"], "Incomplete timeline")
    story, words, tl = (r.load(r.JOB / p) for p in ["story.json", "words.json", "timeline.json"])
    contact_sheet(story, tl, frames_dir)
    motion = motion_review(story, tl, frames_dir)
    command(config, ["--stage", "compose"])
    r.qa()
    validate_words(story, words)
    validate_captions(words, r.load(r.JOB / "captions.json"), tl["frame_end"])
    audio = audio_review(r.JOB / (config["mode"] + ".mp4"))
    warnings = []
    if words.get("marks", 0) < .8 * len(words["words"]):
        warnings.append("Sparse/missing TTS word boundaries; inspect caption sync manually.")
    if not audio["target_level_pass"]:
        warnings.append("Audio differs from target -14 LUFS / <= -1 dBTP.")
    if audio["silences_over_0_8s"]:
        warnings.append("Long audio pauses require listening review.")
    if motion["near_freeze_runs"] or motion["large_intra_shot_jumps"] or motion["flat_frame_count"]:
        warnings.append("Review flagged motion/flat frames; intentional static poses are not automatic failures.")
    report = {"status": "technical_pass_needs_creative_review", "mode": config["mode"],
              "frozen_commit": frozen["git_sha"], "native_render_size": list(size_for(config)),
              "frames_verified": frozen["frame_count"], "audio": audio,
              "motion": motion, "warnings": warnings,
              "creative_review_required": ["character acting", "camera framing", "lighting",
                  "contact and collisions", "caption synchronization", "voice naturalness", "story pacing"]}
    r.write(r.JOB / "review.json", report)
    print(json.dumps(report, indent=2))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("\n### ToonStory production review\n\nTechnical gates passed. Creative approval remains manual.\n")
            f.write(f"- Verified frames: {frozen['frame_count']}\n- Measured audio: {audio['integrated_lufs']} LUFS\n")
            for warning in warnings:
                f.write("- Review: " + warning + "\n")


if __name__ == "__main__":
    {"plan": plan, "shard": shard, "assemble": assemble}[sys.argv[1]]()
