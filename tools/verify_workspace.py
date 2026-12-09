#!/usr/bin/env python3
"""Verify the isolated MADEVERSE Episode 01 replay inputs without changing them."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EPISODE = "EP001-crane"
SOURCE_COMMIT = "24e79e917dd23550ef59bdeea6ace2f6c5298be5"
SCENE_FRAMES = [533, 517, 600, 569, 586, 575]


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def digest(path: Path) -> str:
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def resolve_inside(base: Path, relative: str) -> Path:
    require(isinstance(relative, str) and bool(relative), "Empty manifest path")
    candidate = Path(relative)
    require(not candidate.is_absolute() and ".." not in candidate.parts,
            f"Unsafe manifest path: {relative}")
    resolved = (base / candidate).resolve()
    require(resolved.is_relative_to(base.resolve()), f"Path escapes scope: {relative}")
    return resolved


def verify_lock(name: str, scope: str) -> set[str]:
    payload = read_json(ROOT / "manifests" / name)
    rows = payload.get("files")
    require(isinstance(rows, list) and bool(rows), f"Empty lock: {name}")
    paths: set[str] = set()
    for row in rows:
        relative, expected = row["path"], row["sha256"]
        require(relative.startswith(scope + "/"), f"Out-of-scope lock entry: {relative}")
        require(relative not in paths, f"Duplicate lock entry: {relative}")
        require(len(expected) == 64 and all(c in "0123456789abcdef" for c in expected),
                f"Invalid SHA256: {relative}")
        path = resolve_inside(ROOT, relative)
        require(path.is_file(), f"Missing locked file: {relative}")
        require(digest(path) == expected, f"Locked bytes changed: {relative}")
        paths.add(relative)
    return paths


def verify_sha_file(directory: Path, name: str) -> int:
    rows = (directory / name).read_text(encoding="utf-8").splitlines()
    require(bool(rows), f"Empty checksum manifest: {directory / name}")
    for line in rows:
        expected, relative = line.split(None, 1)
        relative = relative.lstrip(" *")
        path = resolve_inside(directory, relative)
        require(path.is_file() and digest(path) == expected,
                f"Original checksum mismatch: {directory.name}/{relative}")
    return len(rows)


def verify_workspace() -> dict:
    source_paths = verify_lock("source-lock.json", "engine/remotion")
    input_paths = verify_lock("ep001-lock.json", f"episodes/{EPISODE}")
    engine = ROOT / "engine" / "remotion"
    expected_sources = {
        "src/crane-index.tsx", "src/compositions/CraneShort.tsx",
        "src/episodes/CraneModel.ts", "src/episodes/CraneStage.tsx",
        "src/episodes/CraneDetailOverlay.tsx", "src/episodes/CraneDetailTypes.ts",
        "src/episodes/CraneConnectedMotion.ts", "package-lock.json",
        "package.json", "tsconfig.crane.json", "lab/crane_qa.ts",
    }
    require(all(f"engine/remotion/{p}" in source_paths for p in expected_sources),
            "Source lock does not cover required engine files")
    generated = {"node_modules", "dist", "output", ".cache", "__pycache__"}
    for path in engine.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(engine)
        if any(part in generated for part in rel.parts) or rel.suffix == ".pyc":
            continue
        if rel.as_posix().startswith("public/crane-hybrid/"):
            continue
        require(path.relative_to(ROOT).as_posix() in source_paths,
                f"Untracked engine source outside the release lock: {rel}")
    require({p.name for p in (ROOT / "engine").iterdir() if p.is_dir()} == {"remotion"},
            "An unrelated engine exists inside the MADEVERSE engine directory")

    episode = ROOT / "episodes" / EPISODE
    approval = read_json(episode / "episode.json")
    approved_fields = {
        "episode_id": "MADEVERSE-001", "production_id": EPISODE,
        "episode_number": 1, "status": "approved",
        "approved_source_commit": SOURCE_COMMIT, "fps": 60,
        "width": 1080, "height": 1920, "total_frames": 3380,
    }
    for key, value in approved_fields.items():
        require(approval.get(key) == value, f"Episode approval mismatch: {key}")
    require(approval.get("publication_status") in {"not_published", "published"},
            "Unknown publication metadata; replay never publishes")
    original_checksums = {
        "assets": verify_sha_file(episode / "assets", "assets.sha256"),
        "input": verify_sha_file(episode / "input", "input.sha256"),
        "plan": verify_sha_file(episode / "plan", "detail.sha256"),
    }
    props = read_json(episode / "plan" / "detail-props.json")
    timeline = read_json(episode / "input" / "timeline.json")
    require(props["variant"] == "C" and props["look"] == "ao", "Wrong approved variant/look")
    require(props["sceneFrames"] == SCENE_FRAMES, "Wrong measured episode props")
    require(timeline["scene_frames"] == SCENE_FRAMES and timeline["total_frames"] == 3380
            and timeline["fps"] == 60, "Measured timeline mismatch")
    rows = read_json(episode / "matrix.json")["include"]
    require(len(rows) == 6, "Expected six render chunks")
    cursor = 0
    for index, row in enumerate(rows):
        count = SCENE_FRAMES[index]
        require(row == {"variant": "C", "part": f"{index + 1:02d}",
                        "frames": f"{cursor}-{cursor + count - 1}", "count": count},
                f"Noncontiguous/incorrect chunk {index + 1}")
        cursor += count
    require(cursor == 3380, "Chunk coverage mismatch")
    plan = read_json(episode / "plan" / "detail-callouts.json")["frames"]
    audit = read_json(episode / "plan" / "detail-callout-audit.json")
    require(len(plan) == 3380 and sum(p is not None for p in plan) == 2526,
            "Callout plan coverage mismatch")
    require(audit["connectedShots"] == audit["localLabelShots"] == 10
            and audit["headerLabelShots"] == 0, "Local callout count mismatch")
    require(audit["anchorMismatch"] == audit["detachedTextFrames"] == 0
            and audit["referenceShot2Preserved"], "Attachment/reference gate failed")
    require(audit["distinctDockEdges"] >= 3 and audit["maxLeaderLengthPixels"] <= 360.01
            and audit["maxBarStepPixels"] <= 2.1, "Callout stability gate failed")
    require(all(s["fullyReadableFrames"] >= 60 for s in audit["shots"]),
            "Insufficient readable callout duration")
    for p in filter(None, plan):
        require(math.dist(p["route"][0], p["anchor"]) <= .02
                and math.dist(p["route"][-1], p["bar"]["dock"]) <= .02,
                "Disconnected leader in frozen plan")
    return {"status": "passed", "episode_id": approval["episode_id"],
            "source_commit": SOURCE_COMMIT, "locked_source_files": len(source_paths),
            "locked_episode_files": len(input_paths), "checksums": original_checksums,
            "frames": 3380, "fps": 60, "callouts": 10,
            "note": "Historical 04/CRANE badge retained; official registry episode is 01. No publication."}


def main() -> None:
    argparse.ArgumentParser(description=__doc__).parse_args()
    print(json.dumps(verify_workspace(), indent=2))


if __name__ == "__main__":
    main()
