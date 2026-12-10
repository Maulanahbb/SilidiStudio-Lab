#!/usr/bin/env python3
"""Validate actual rendered world-space contact diagnostics, not animation formulas.

Emit one JSON object after INK360_CONTACT on every rendered frame, AFTER the final
scene.updateMatrixWorld(true). Required fields:
  f: integer frame; contactActive: bool;
  gripWorld: [x,y,z] (hand.localToWorld(authored grip anchor));
  propGripWorld: [x,y,z] (label.localToWorld(authored grab anchor));
  palmReachError: float (IK residual, in scene metres).
Optional: footWorld / footAnchorWorld (matching lists of two XYZ positions).

Example: python3 validate_contact.py render.log --frames 90 --out contact-QA.json
This proves numerical attachment only. It does not replace visual/playback QA.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import re
import sys


def xyz(value):
    if not isinstance(value, list) or len(value) != 3:
        raise ValueError("world position must be a 3-value array")
    point = [float(v) for v in value]
    if not all(math.isfinite(v) for v in point):
        raise ValueError("non-finite world position")
    return point


def distance(a, b):
    return math.sqrt(sum((x-y)**2 for x, y in zip(xyz(a), xyz(b))))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("log", type=Path)
    parser.add_argument("--frames", type=int, required=True)
    parser.add_argument("--max-contact-error", type=float, default=.008)
    parser.add_argument("--max-held-ik-error", type=float, default=.002)
    parser.add_argument("--max-foot-error", type=float, default=.008)
    parser.add_argument("--max-hand-step", type=float, default=.12,
                        help="Largest per-frame world-space hand jump in metres")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    rows, failures, conflicting, duplicates = {}, [], [], 0
    decoder = json.JSONDecoder()
    for line_number, line in enumerate(args.log.read_text(errors="replace").splitlines(), 1):
        if "INK360_CONTACT" not in line:
            continue
        try:
            suffix = re.sub(r"\x1b\[[0-9;]*m", "", line.split("INK360_CONTACT", 1)[1])
            row = decoder.raw_decode(suffix[suffix.index("{"):])[0]
            frame = row["f"]
            if not isinstance(frame, int) or isinstance(frame, bool):
                raise ValueError("f must be an integer")
            if not isinstance(row["contactActive"], bool):
                raise ValueError("contactActive must be a boolean")
            xyz(row["gripWorld"])
            xyz(row["propGripWorld"])
            residual = float(row["palmReachError"])
            if not math.isfinite(residual) or residual < 0:
                raise ValueError("palmReachError must be finite and nonnegative")
            if frame in rows:
                duplicates += 1
                if row != rows[frame]:
                    conflicting.append(frame)
            rows[frame] = row
        except (ValueError, KeyError, TypeError) as error:
            failures.append(f"invalid diagnostic at log line {line_number}: {error}")

    expected = set(range(args.frames))
    missing, extra = sorted(expected-rows.keys()), sorted(rows.keys()-expected)
    if missing:
        failures.append(f"missing {len(missing)} frame diagnostics")
    if extra:
        failures.append(f"unexpected frame diagnostics: {extra}")
    if conflicting:
        failures.append(f"non-deterministic repeated diagnostics: {sorted(set(conflicting))}")

    measurements, held, steps, foot_errors = [], [], [], []
    collision_frames, collision_hits = [], []
    arm_frames, arm_failures, arm_steps, arm_angles = [], [], [], []
    last_arms = None
    last_last_arms = None
    arm_acceleration = []
    expected_solids = {"cart.top", "parcel.body", "parcel.tape", "parcel.paper", "sidewalk"}
    expected_parts = {"arm.0.tube", "arm.0.end.0", "arm.0.end.1", "arm.1.tube", "arm.1.end.0", "arm.1.end.1", "leg.0.tube", "leg.0.end.0", "leg.1.tube", "leg.1.end.0"}
    for frame in sorted(rows):
        row = rows[frame]
        item = {"f": frame, "contactActive": row["contactActive"],
                "contactErrorM": distance(row["gripWorld"], row["propGripWorld"]),
                "palmReachErrorM": float(row["palmReachError"])}
        measurements.append(item)
        # A contact anchor is insufficient: hard fail missing or overlapping geometry.
        try:
            c = row["collision"]
            if c["schema"] != 1 or set(c["parts"]) != expected_parts or len(c["colliders"]) != 13 or not expected_solids.issubset(c["colliders"]):
                raise ValueError("incomplete collision registry")
            if c["checkedPairs"] < 180 or c["toleranceM"] != .0005:
                raise ValueError("collision pair coverage/tolerance invalid")
            depth = float(c["maxPenetrationM"])
            if not math.isfinite(depth) or depth < 0:
                raise ValueError("invalid penetration depth")
            collision_frames.append({"f":frame, **c})
            if depth > .0005 or c["hits"]:
                collision_hits.append({"f":frame,"depthM":depth,"worstPair":c["worstPair"],"hits":c["hits"]})
        except (KeyError, TypeError, ValueError) as error:
            failures.append(f"invalid/missing mesh collision QA at frame {frame}: {error}")
        try:
            arms = row["armPose"]
            if len(arms) != 2 or [p["side"] for p in arms] != [0, 1]:
                raise ValueError("both authored arms required")
            current = []
            for p in arms:
                points = [xyz(p[k]) for k in ("shoulder", "elbow", "wrist")]
                a, b, c = points
                upper, lower = distance(a,b), distance(b,c)
                u = [x-y for x,y in zip(a,b)]
                v = [x-y for x,y in zip(c,b)]
                angle = math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(u,v))/(upper*lower)))))
                arm_angles.append({"f":frame,"side":p["side"],"degrees":angle})
                if not 45 <= angle <= 165 or abs(upper-.255) > .001 or abs(lower-.265) > .001:
                    arm_failures.append({"f":frame,"side":p["side"],"reason":"elbow/bone range","angleDeg":angle,"lengthsM":[upper,lower]})
                current.append((points,angle))
            if last_arms is not None and frame-1 in rows:
                for side, ((points,angle),(old,old_angle)) in enumerate(zip(current,last_arms)):
                    joint_steps = [distance(a,b) for a,b in zip(points,old)]
                    da = abs(angle-old_angle)
                    arm_steps.append({"f":frame,"side":side,"jointStepsM":joint_steps,"angleStepDeg":da})
                    if joint_steps[0]>.05 or joint_steps[1]>.14 or joint_steps[2]>.12 or da>35:
                        arm_failures.append({"f":frame,"side":side,"reason":"joint continuity","stepsM":joint_steps,"angleStepDeg":da})
                    if last_last_arms is not None and frame-2 in rows:
                        older = last_last_arms[side][0]
                        ea, wa = [math.sqrt(sum((x-2*y+z)**2 for x,y,z in zip(points[j],old[j],older[j]))) for j in (1,2)]
                        arm_acceleration.append({"f":frame,"side":side,"elbowVelocityChangeMPerFrame":ea,"wristVelocityChangeMPerFrame":wa})
                        if ea>.10 or wa>.10:
                            arm_failures.append({"f":frame,"side":side,"reason":"joint acceleration","elbow":ea,"wrist":wa})
            last_last_arms = last_arms
            last_arms = current
            arm_frames.append(frame)
        except (KeyError,ValueError,TypeError,ZeroDivisionError) as error:
            failures.append(f"invalid/missing arm pose QA at frame {frame}: {error}")
        if row["contactActive"]:
            held.append(item)
        if frame-1 in rows:
            steps.append({"f": frame, "distanceM": distance(rows[frame-1]["gripWorld"], row["gripWorld"])})
        if "footWorld" in row or "footAnchorWorld" in row:
            try:
                actual, anchors = row["footWorld"], row["footAnchorWorld"]
                if len(actual) != 2 or len(anchors) != 2:
                    raise ValueError("feet must have two world-space entries")
                foot_errors.append({"f":frame,"maxErrorM":max(distance(a,b) for a,b in zip(actual,anchors))})
            except (KeyError, ValueError, TypeError) as error:
                failures.append(f"invalid feet at frame {frame}: {error}")

    if len(held) < 4:
        failures.append("fewer than four actual contact frames; attachment was not demonstrated")
    max_contact = max(held, key=lambda x:x["contactErrorM"], default=None)
    max_ik = max(held, key=lambda x:x["palmReachErrorM"], default=None)
    max_step = max(steps, key=lambda x:x["distanceM"], default=None)
    max_foot = max(foot_errors, key=lambda x:x["maxErrorM"], default=None)
    if max_contact and max_contact["contactErrorM"] > args.max_contact_error:
        failures.append("held grip separates from authored prop grip")
    if max_ik and max_ik["palmReachErrorM"] > args.max_held_ik_error:
        failures.append("held prop target lies outside the arm's authored reach")
    if max_step and max_step["distanceM"] > args.max_hand_step:
        failures.append("hand trajectory contains a large one-frame world-space jump")
    if max_foot and max_foot["maxErrorM"] > args.max_foot_error:
        failures.append("planted foot deviates from authored world anchor")

    if len(arm_frames) != args.frames:
        failures.append("arm kinematic diagnostics do not cover all frames")
    if arm_failures:
        failures.append(f"arm pose/continuity violation in {len(arm_failures)} measurements")
    if len(collision_frames) != args.frames:
        failures.append("collision diagnostics do not cover every rendered frame")
    if collision_hits:
        failures.append(f"geometry collision at {len(collision_hits)} frames; inspect collisionHits before delivery")
    report = {
        "status":"pass" if not failures else "fail",
        "collisionScope":"posed limb sections and hand/shoe bounds vs 12 interaction solids and sidewalk; head ellipsoid vs mesh triangles; torso hull vertex test outside joint seams; nonadjacent limb bounds",
        "collisionFrames":len(collision_frames),
        "armPoseFrames":len(arm_frames),
        "armPoseFailures":arm_failures,
        "elbowAngleRangeDeg":[min((a["degrees"] for a in arm_angles),default=None),max((a["degrees"] for a in arm_angles),default=None)],
        "worstArmWristStep":max(arm_steps,key=lambda x:x["jointStepsM"][2],default=None),
        "worstArmElbowStep":max(arm_steps,key=lambda x:x["jointStepsM"][1],default=None),
        "worstArmAngleStep":max(arm_steps,key=lambda x:x["angleStepDeg"],default=None),
        "worstElbowVelocityChange":max(arm_acceleration,key=lambda x:x["elbowVelocityChangeMPerFrame"],default=None),
        "worstWristVelocityChange":max(arm_acceleration,key=lambda x:x["wristVelocityChangeMPerFrame"],default=None),
        "worstCollision":max(collision_frames,key=lambda x:x["maxPenetrationM"],default=None),
        "collisionHits":collision_hits,
        "scope":"world-space attachment, reach, trajectory continuity; not artistic approval",
        "expectedFrames":args.frames,"observedFrames":len(rows),
        "heldFrameCount":len(held),"missingFrames":missing,
        "duplicateDiagnostics":duplicates,
        "thresholdsM":{"contact":args.max_contact_error,"heldIK":args.max_held_ik_error,
                       "foot":args.max_foot_error,"handStepPerFrame":args.max_hand_step},
        "worstContact":max_contact,"worstHeldIK":max_ik,
        "worstHandStep":max_step,"worstFootAnchor":max_foot,
        "failures":failures,"frames":measurements,
    }
    args.out.write_text(json.dumps(report, indent=2)+"\n")
    print(json.dumps({k:v for k,v in report.items() if k!="frames"}, indent=2))
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
