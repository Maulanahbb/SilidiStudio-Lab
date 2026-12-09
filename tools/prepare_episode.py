#!/usr/bin/env python3
"""Stage exact approved Episode 01 assets; never regenerate frozen inputs."""
from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

from verify_workspace import EPISODE, ROOT, verify_workspace


def prepare_episode(episode: str = EPISODE) -> dict:
    if episode != EPISODE:
        raise ValueError("This replay tool only supports the approved EP001-crane fixture")
    result = verify_workspace()
    source = ROOT / "episodes" / episode
    project = ROOT / "engine" / "remotion"
    public = project / "public" / "crane-hybrid"
    output = project / "output"
    public.mkdir(parents=True, exist_ok=True)
    output.mkdir(parents=True, exist_ok=True)
    for path in (source / "assets").iterdir():
        if path.is_file():
            shutil.copyfile(path, public / path.name)
    for path in (source / "plan").iterdir():
        if path.is_file():
            shutil.copyfile(path, output / path.name)
    shutil.copyfile(source / "plan" / "detail-callouts.json", public / "detail-callouts.json")
    (output / "prepare-report.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return {"status": "prepared", "episode": episode,
            "public": str(public.relative_to(ROOT)), "output": str(output.relative_to(ROOT)),
            "props": "engine/remotion/output/detail-props.json"}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--episode", default=EPISODE, choices=[EPISODE])
    args = parser.parse_args()
    print(json.dumps(prepare_episode(args.episode), indent=2))


if __name__ == "__main__":
    main()
