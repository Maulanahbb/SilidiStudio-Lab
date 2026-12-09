#!/usr/bin/env python3
"""Render the preserved MADEVERSE Episode 01 fixture, never publish or synthesize."""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import shlex
import shutil
import subprocess
import sys

from verify_workspace import EPISODE, ROOT, SOURCE_COMMIT, digest, read_json, require, verify_workspace

PROJECT = ROOT / "engine" / "remotion"
FROZEN = ROOT / "episodes" / EPISODE
STAGING = PROJECT / "output"
DELIVERY = ROOT / "render-output"
REVIEW_FRAMES = [399, 682, 920, 1200, 1500, 1792, 2076, 2365, 2658, 2948]


def verify_staged() -> None:
    public = PROJECT / "public" / "crane-hybrid"
    for original in (FROZEN / "assets").iterdir():
        if original.is_file():
            staged = public / original.name
            require(staged.is_file() and digest(staged) == digest(original),
                    f"Staged asset differs; run prepare_episode.py: {original.name}")
    for original, staged in [
        (FROZEN / "plan" / "detail-props.json", STAGING / "detail-props.json"),
        (FROZEN / "plan" / "detail-callouts.json", public / "detail-callouts.json"),
    ]:
        require(staged.is_file() and digest(staged) == digest(original),
                f"Staged input differs; run prepare_episode.py: {original.name}")


def run(args, *, cwd: Path = ROOT, capture: bool = False, stderr=None):
    command = list(map(str, args))
    print("RUN", shlex.join(command), flush=True)
    return subprocess.run(command, cwd=cwd, check=True, stdin=subprocess.DEVNULL,
                          stdout=subprocess.PIPE if capture else None,
                          stderr=stderr, text=capture)


def probe(path: Path, *, count: bool = False) -> dict:
    command = ["ffprobe", "-v", "error"]
    if count:
        command.append("-count_frames")
    command += ["-show_streams", "-show_format", "-of", "json", str(path)]
    return json.loads(run(command, capture=True).stdout)


def check_video(path: Path, frames: int, width: int = 1080, height: int = 1920) -> dict:
    metadata = probe(path, count=True)
    video = next(s for s in metadata["streams"] if s["codec_type"] == "video")
    require(video["width"] == width and video["height"] == height
            and video["r_frame_rate"] == "60/1", f"Unexpected video format: {path}")
    require(int(video["nb_read_frames"]) == frames, f"Unexpected frame count: {path}")
    run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", path, "-f", "null", "-"])
    return metadata


def render(first: int, last: int, path: Path, scale: str) -> None:
    require(isinstance(first, int) and isinstance(last, int) and 0 <= first <= last < 3380,
            "Invalid render range")
    require((PROJECT / "dist" / "index.html").is_file(),
            "Bundle first: npx --no-install remotion bundle src/crane-index.tsx --out-dir=dist")
    path.parent.mkdir(parents=True, exist_ok=True)
    run(["npx", "--no-install", "remotion", "render", "dist", "MadeverseCranePortrait",
         path, f"--frames={first}-{last}", f"--scale={scale}", "--crf=17", "--gl=swangle",
         "--concurrency=1", "--props=output/detail-props.json", "--overwrite"], cwd=PROJECT)


def raw_hash(path: Path) -> str:
    command = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
               "-map", "0:v:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.check_output(command, stdin=subprocess.DEVNULL)
    return hashlib.sha256(raw).hexdigest()


def smoke(sample: str) -> dict:
    verify_workspace()
    verify_staged()
    plan = read_json(FROZEN / "plan" / "detail-callouts.json")["frames"]
    actual = []
    for shot in range(1, 11):
        ids = [i for i, p in enumerate(plan) if p and p["shot"] == shot]
        actual.append(ids[len(ids) // 2])
    require(actual == REVIEW_FRAMES, "Frozen representative frames changed")
    frames = [682, 1792] if sample == "validation" else REVIEW_FRAMES
    folder = STAGING / ("validation-smoke" if sample == "validation" else "preview-smoke")
    folder.mkdir(parents=True, exist_ok=True)
    clips = []
    for frame in frames:
        require(all(plan[i] and plan[i]["shot"] == plan[frame]["shot"]
                    for i in range(frame, frame + 5)), "Smoke span crosses a shot")
        path = folder / f"smoke-{frame}.mp4"
        render(frame, frame + 4, path, ".5")
        check_video(path, 5, 540, 960)
        run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-y", "-i", path,
             "-vf", r"select=eq(n\,2)", "-frames:v", "1", folder / f"frame-{frame}.png"])
        clips.append({"frame": frame, "shot": plan[frame]["shot"], "sha256": digest(path)})
    repeat = folder / "repeat.mp4"
    render(frames[0], frames[0] + 4, repeat, ".5")
    check_video(repeat, 5, 540, 960)
    first_hash, repeat_hash = raw_hash(folder / f"smoke-{frames[0]}.mp4"), raw_hash(repeat)
    require(first_hash == repeat_hash, "Repeated render pixels differ")
    result = {"status": "passed", "mode": sample, "episode_id": "MADEVERSE-001",
              "source_commit": SOURCE_COMMIT, "clips": clips,
              "repeat_raw_pixel_sha256": first_hash,
              "note": "Actual video-derived frames; sample/repeat check is not a full-motion review."}
    (folder / "smoke-report.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    return result


def chunk(part: str) -> dict:
    verify_workspace()
    verify_staged()
    rows = read_json(FROZEN / "matrix.json")["include"]
    item = next((row for row in rows if row["part"] == part), None)
    require(item is not None, f"Unknown chunk: {part}")
    first, last = map(int, item["frames"].split("-"))
    raw = STAGING / f"raw-{part}.mp4"
    render(first, last, raw, "1")
    folder = DELIVERY / "checkpoints"
    folder.mkdir(parents=True, exist_ok=True)
    output = folder / f"chunk-{part}.mp4"
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", raw,
         "-map", "0:v:0", "-an", "-c", "copy", output])
    check_video(output, item["count"])
    sha = digest(output)
    (folder / f"chunk-{part}.sha256").write_text(f"{sha}  {output.name}\n", encoding="utf-8")
    result = {**item, "episode_id": "MADEVERSE-001", "source_commit": SOURCE_COMMIT,
              "sha256": sha, "bytes": output.stat().st_size}
    (folder / f"chunk-{part}.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    return result


def assemble(chunks: Path) -> dict:
    verify_workspace()
    rows = read_json(FROZEN / "matrix.json")["include"]
    folder = DELIVERY / "final"
    folder.mkdir(parents=True, exist_ok=True)
    concat = []
    for row in rows:
        part = row["part"]
        matches = list(chunks.resolve().rglob(f"chunk-{part}.mp4"))
        require(len(matches) == 1, f"Expected exactly one completed checkpoint {part}")
        path = matches[0]
        expected = path.with_suffix(".sha256").read_text(encoding="utf-8").split()[0]
        require(digest(path) == expected, f"Checkpoint {part} checksum mismatch")
        report = read_json(path.with_suffix(".json"))
        require(report["source_commit"] == SOURCE_COMMIT and report["episode_id"] == "MADEVERSE-001"
                and report["count"] == row["count"], f"Checkpoint {part} provenance mismatch")
        escaped = path.as_posix().replace("'", "'\\''")
        concat.append(f"file '{escaped}'")
    concat_path = folder / "concat.txt"
    concat_path.write_text("\n".join(concat) + "\n", encoding="utf-8")
    video = folder / "MADEVERSE_EP001_Crane_Replay_1080p60.mp4"
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0",
         "-i", concat_path, "-i", FROZEN / "input" / "voice-mix.m4a",
         "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", "-movflags", "+faststart", video])
    metadata = check_video(video, 3380)
    audio_hash = run(["ffmpeg", "-nostdin", "-v", "error", "-i", video,
                      "-map", "0:a:0", "-c", "copy", "-f", "hash", "-hash", "sha256", "-"],
                     capture=True).stdout.strip()
    expected_audio = (FROZEN / "input" / "audio-packets.sha256").read_text().strip()
    require(audio_hash == expected_audio, "Original encoded narration was changed")
    (folder / "audio-packets.sha256").write_text(audio_hash + "\n", encoding="utf-8")
    (folder / "ffprobe.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    STAGING.mkdir(parents=True, exist_ok=True)
    run([sys.executable, PROJECT / "lab" / "crane_temporal.py", video,
         FROZEN / "input" / "timeline.json"], cwd=PROJECT)
    shutil.copyfile(STAGING / "temporal-audit.json", folder / "temporal-audit.json")
    with (folder / "loudness-measurement.log").open("w", encoding="utf-8") as log:
        run(["ffmpeg", "-nostdin", "-hide_banner", "-i", video, "-vn", "-af",
             "loudnorm=I=-14:TP=-2:LRA=9:print_format=json", "-f", "null", "-"], stderr=log)
    select = "+".join(f"eq(n\\,{n})" for n in REVIEW_FRAMES)
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", video,
         "-vf", f"select={select},scale=360:640,tile=5x2", "-frames:v", "1", folder / "contact-sheet.jpg"])
    for source in [FROZEN / "plan", FROZEN / "input", FROZEN / "assets"]:
        destination = folder / "provenance" / source.name
        destination.mkdir(parents=True, exist_ok=True)
        for path in source.iterdir():
            if path.is_file() and path.suffix in {".json", ".sha256", ".srt"}:
                shutil.copyfile(path, destination / path.name)
    shutil.copyfile(FROZEN / "episode.json", folder / "episode.json")
    sha = digest(video)
    (folder / "video.sha256").write_text(f"{sha}  {video.name}\n", encoding="utf-8")
    temporal = read_json(folder / "temporal-audit.json")
    result = {"status": "rendered", "episode_id": "MADEVERSE-001", "frames": 3380,
              "fps": 60, "width": 1080, "height": 1920, "source_commit": SOURCE_COMMIT,
              "sha256": sha, "bytes": video.stat().st_size, "audio_packets_preserved": True,
              "temporal_luma_candidates": len(temporal["local_luma_candidates"]),
              "temporal_edge_candidates": len(temporal["local_edge_candidates"]),
              "publication": "not requested; no upload to a channel",
              "limitations": ["Historical 04/CRANE badge intentionally preserved from approved renderer.",
                              "Replayed encoding is not asserted byte-identical to the approved master.",
                              "Technical screening is not a substitute for full playback review."]}
    (folder / "render-report.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    return result


def request(mode: str, episode: str, request_id: str | None) -> None:
    require(episode == EPISODE, "Only preserved EP001 replay is implemented")
    now = datetime.now(timezone.utc)
    payload = {"mode": mode, "episode": episode,
               "request_id": request_id or now.strftime("ep001-%Y%m%dT%H%M%SZ"),
               "requested_at_utc": now.isoformat(timespec="seconds"),
               "scope": "Replay the approved Episode01 fixture only; no asset generation, TTS or publishing."}
    path = ROOT / "production" / "render-request.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(payload, indent=2))


def request_info(mode: str | None, episode: str | None) -> None:
    payload = read_json(ROOT / "production" / "render-request.json")
    mode = mode or payload["mode"]
    episode = episode or payload["episode"]
    require(mode in {"none", "preview", "final"}, "Unknown render request mode")
    require(episode == EPISODE, "Unsupported episode; authoring a new topic is a separate operation")
    matrix = read_json(FROZEN / "matrix.json")
    print(f"mode={mode}\nepisode={episode}\nmatrix={json.dumps(matrix, separators=(',', ':'))}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sm = sub.add_parser("smoke", help="Render five-frame clips plus repeat pixel check")
    sm.add_argument("--sample", choices=["validation", "all"], default="validation")
    ch = sub.add_parser("chunk", help="Render one full-resolution scene checkpoint")
    ch.add_argument("--part", required=True, choices=[f"{n:02d}" for n in range(1, 7)])
    ass = sub.add_parser("assemble", help="Join checked checkpoints and original AAC")
    ass.add_argument("--chunks", type=Path, required=True)
    req = sub.add_parser("request", help="Write a request; a later Git push triggers its workflow")
    req.add_argument("--mode", required=True, choices=["none", "preview", "final"])
    req.add_argument("--episode", choices=[EPISODE], default=EPISODE)
    req.add_argument("--request-id")
    info = sub.add_parser("request-info", help="Emit safe GitHub Actions matrix outputs")
    info.add_argument("--mode", choices=["", "none", "preview", "final"], default="")
    info.add_argument("--episode", choices=["", EPISODE], default="")
    args = parser.parse_args()
    if args.command == "smoke":
        smoke(args.sample)
    elif args.command == "chunk":
        chunk(args.part)
    elif args.command == "assemble":
        assemble(args.chunks)
    elif args.command == "request":
        request(args.mode, args.episode, args.request_id)
    else:
        request_info(args.mode, args.episode)


if __name__ == "__main__":
    main()
