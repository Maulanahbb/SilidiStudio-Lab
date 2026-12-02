import { interpolate, spring } from "remotion";
import type { ActionCue, ActionName, CharacterExpression, HatType } from "../types/scene";
import { interpolatePose, POSES, type JointPose } from "./poses";

export interface EvaluatedCharacterState {
  pose: JointPose;
  x: number;
  y: number;
  facing: "left" | "right";
  activeAction: ActionName;
  expression?: CharacterExpression;
  hat?: HatType;
}

function getActionStaticPose(action: ActionName, localFrame: number, fps: number): JointPose {
  const cycleSec = localFrame / fps;
  switch (action) {
    case "walk":
    case "walk_in_from_left":
    case "walk_in_from_right": {
      const wave = 0.5 + 0.5 * Math.sin(cycleSec * Math.PI * 3.2);
      return interpolatePose(POSES.walking_a, POSES.walking_b, wave);
    }
    case "wave": {
      const wave = 0.5 + 0.5 * Math.sin(cycleSec * Math.PI * 3.6);
      return interpolatePose(POSES.waving_a, POSES.waving_b, wave);
    }
    case "laugh": {
      const wave = 0.5 + 0.5 * Math.sin(cycleSec * Math.PI * 4.5);
      return interpolatePose(POSES.laughing_a, POSES.laughing_b, wave);
    }
    case "point":
      return POSES.pointing;
    case "think": {
      const nod = Math.sin(cycleSec * Math.PI * 1.2) * 3;
      return { ...POSES.thinking, headTilt: POSES.thinking.headTilt + nod };
    }
    case "sit":
      return POSES.sitting;
    case "shocked": {
      // Spring-driven overshoot squash-and-stretch on shock reaction
      const pop = spring({
        frame: localFrame,
        fps,
        config: { damping: 10, stiffness: 240, mass: 0.6 },
        durationInFrames: 18,
      });
      const overshoot = Math.sin(pop * Math.PI) * 0.08;
      return {
        ...POSES.shocked,
        squashX: POSES.shocked.squashX - overshoot,
        squashY: POSES.shocked.squashY + overshoot,
      };
    }
    case "shrug":
      return POSES.shrug;
    case "look_up":
      return POSES.look_up;
    case "wake_startle": {
      const pop = spring({
        frame: localFrame,
        fps,
        config: { damping: 11, stiffness: 220, mass: 0.65 },
        durationInFrames: 16,
      });
      const overshoot = Math.sin(pop * Math.PI) * 0.06;
      const breath = Math.sin(cycleSec * Math.PI * 1.6) * 2.5;
      return {
        ...POSES.wake_startle,
        torsoTilt: POSES.wake_startle.torsoTilt - breath * 0.4,
        rightShoulder: POSES.wake_startle.rightShoulder + breath,
        squashX: POSES.wake_startle.squashX - overshoot,
        squashY: POSES.wake_startle.squashY + overshoot,
      };
    }
    case "lying_sleep": {
      const breath = Math.sin(cycleSec * Math.PI * 0.9) * 1.6;
      return {
        ...POSES.lying_sleep,
        torsoTilt: POSES.lying_sleep.torsoTilt + breath * 0.4,
      };
    }
    case "lying_awake": {
      const jolt = spring({
        frame: localFrame,
        fps,
        config: { damping: 12, stiffness: 260, mass: 0.55 },
        durationInFrames: 12,
      });
      const lift = Math.sin(jolt * Math.PI) * 3.5;
      return {
        ...POSES.lying_awake,
        torsoTilt: POSES.lying_awake.torsoTilt + lift,
      };
    }
    case "sit_in_bed": {
      const breath = Math.sin(cycleSec * Math.PI * 1.1) * 1.4;
      return {
        ...POSES.sit_in_bed,
        torsoTilt: POSES.sit_in_bed.torsoTilt + breath * 0.3,
      };
    }
    case "check_phone": {
      const tiltOsc = Math.sin(cycleSec * Math.PI * 1.1) * 2;
      return {
        ...POSES.check_phone,
        headTilt: POSES.check_phone.headTilt + tiltOsc,
      };
    }
    case "read_book": {
      const nod = Math.sin(cycleSec * Math.PI * 0.9) * 2;
      return {
        ...POSES.read_book,
        headTilt: POSES.read_book.headTilt + nod,
      };
    }
    case "cover_ears": {
      const shake = Math.sin(cycleSec * Math.PI * 3.6) * 6;
      return {
        ...POSES.cover_ears,
        headTilt: POSES.cover_ears.headTilt + shake,
        leftElbow: POSES.cover_ears.leftElbow + shake * 0.5,
        rightElbow: POSES.cover_ears.rightElbow - shake * 0.5,
      };
    }
    case "chew_gum": {
      const bob = Math.sin(cycleSec * Math.PI * 2.2) * 2.5;
      return {
        ...POSES.chew_gum,
        headTilt: POSES.chew_gum.headTilt + bob,
      };
    }
    case "yawn": {
      const swell = Math.sin(Math.min(1, cycleSec / 1.4) * Math.PI);
      const sway = Math.sin(cycleSec * Math.PI * 1.1) * 3;
      return {
        ...POSES.yawn,
        torsoTilt: POSES.yawn.torsoTilt - swell * 4,
        headTilt: POSES.yawn.headTilt - swell * 7 + sway * 0.4,
        leftShoulder: POSES.yawn.leftShoulder - swell * 22,
        rightShoulder: POSES.yawn.rightShoulder + swell * 8,
        squashX: 1 - swell * 0.04,
        squashY: 1 + swell * 0.05,
      };
    }
    case "suppress_yawn": {
      const tremble = Math.sin(cycleSec * Math.PI * 3.0) * 2.2;
      return {
        ...POSES.suppress_yawn,
        headTilt: POSES.suppress_yawn.headTilt + tremble,
        rightElbow: POSES.suppress_yawn.rightElbow + tremble * 1.4,
      };
    }
    case "pour_can": {
      const tiltWave = Math.sin(cycleSec * Math.PI * 1.4) * 5;
      return {
        ...POSES.pour_can,
        rightShoulder: POSES.pour_can.rightShoulder + tiltWave,
        rightElbow: POSES.pour_can.rightElbow + tiltWave * 0.7,
      };
    }
    case "peep_curtain": {
      const twitch = Math.sin(cycleSec * Math.PI * 2.4) * 2.5;
      return {
        ...POSES.peep_curtain,
        headTilt: POSES.peep_curtain.headTilt + twitch,
      };
    }
    case "crouch_hide": {
      const shiver = Math.sin(cycleSec * Math.PI * 5.0) * 2.0;
      return {
        ...POSES.crouch_hide,
        torsoTilt: POSES.crouch_hide.torsoTilt + shiver,
        headTilt: POSES.crouch_hide.headTilt + shiver,
      };
    }
    case "scribble_notebook": {
      const write = Math.sin(cycleSec * Math.PI * 5.2) * 7;
      return {
        ...POSES.scribble_notebook,
        rightElbow: POSES.scribble_notebook.rightElbow + write,
        headTilt: POSES.scribble_notebook.headTilt + Math.sin(cycleSec * Math.PI * 1.5) * 2,
      };
    }
    case "facepalm": {
      const shake = Math.sin(cycleSec * Math.PI * 2.0) * 2.5;
      return {
        ...POSES.facepalm,
        headTilt: POSES.facepalm.headTilt + shake,
      };
    }
    case "lift_lid": {
      const lift = Math.min(1, cycleSec * 1.2) * 14;
      return {
        ...POSES.lift_lid,
        rightShoulder: POSES.lift_lid.rightShoulder + lift,
      };
    }
    case "stir_trowel": {
      const scoop = Math.sin(cycleSec * Math.PI * 3.0) * 10;
      return {
        ...POSES.stir_trowel,
        rightShoulder: POSES.stir_trowel.rightShoulder + scoop,
        rightElbow: POSES.stir_trowel.rightElbow + scoop * 0.8,
      };
    }
    case "jump": {
      const cycleLen = Math.max(14, Math.round(fps * 0.9));
      const cycleFrame = localFrame % cycleLen;
      const jumpProgress = Math.min(1, cycleFrame / (fps * 0.8));
      const arc = Math.sin(jumpProgress * Math.PI);
      const base = interpolatePose(POSES.standing, POSES.jumping, arc);

      // Spring-based takeoff anticipation & landing squash
      const landingSquash =
        jumpProgress > 0.78
          ? spring({
              frame: Math.max(0, cycleFrame - Math.round(cycleLen * 0.7)),
              fps,
              config: { damping: 9, stiffness: 280, mass: 0.5 },
              durationInFrames: 10,
            }) *
            Math.sin(((jumpProgress - 0.78) / 0.22) * Math.PI)
          : 0;
      const takeoffStretch = jumpProgress < 0.25 ? Math.sin((jumpProgress / 0.25) * Math.PI) * 0.08 : 0;

      return {
        ...base,
        squashX: base.squashX - takeoffStretch + landingSquash * 0.14,
        squashY: base.squashY + takeoffStretch - landingSquash * 0.14,
      };
    }
    case "stop":
    case "idle":
    default: {
      const breath = Math.sin(cycleSec * Math.PI * 1.1) * 1.2;
      return {
        ...POSES.standing,
        rightShoulder: POSES.standing.rightShoulder + breath,
        leftShoulder: POSES.standing.leftShoulder - breath,
      };
    }
  }
}

/**
 * Evaluate a character's deterministic joint pose and position at a specific frame
 * within its scene. Splits scene duration evenly across actions with smooth springs.
 */
export function evaluateCharacterAtFrame(params: {
  actions: ActionName[];
  actionCues?: ActionCue[];
  frameInScene: number;
  durationInFrames: number;
  fps: number;
  targetPosition: { x: number; y: number };
  defaultFacing: "left" | "right";
  startXOverride?: number;
}): EvaluatedCharacterState {
  const {
    actions,
    actionCues,
    frameInScene,
    durationInFrames,
    fps,
    targetPosition,
    defaultFacing,
    startXOverride,
  } = params;

  if (actionCues && actionCues.length > 0) {
    const sorted = [...actionCues].sort((a, b) => a.atSec - b.atSec);
    const sceneSec = frameInScene / Math.max(1, fps);
    let idx = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (sceneSec >= sorted[i].atSec) {
        idx = i;
      }
    }

    const curCue = sorted[idx];
    const prevCue = idx > 0 ? sorted[idx - 1] : curCue;
    const nextCue = idx + 1 < sorted.length ? sorted[idx + 1] : undefined;

    const curStartFrame = Math.round(curCue.atSec * fps);
    const prevStartFrame = Math.round(prevCue.atSec * fps);
    const localFrame = Math.max(0, frameInScene - curStartFrame);
    const cueDurFrames = Math.max(
      4,
      (nextCue ? Math.round(nextCue.atSec * fps) : durationInFrames) - curStartFrame,
    );
    const prevDurFrames = Math.max(4, curStartFrame - prevStartFrame);

    const currentPose = getActionStaticPose(curCue.action, localFrame, fps);
    const prevPose = getActionStaticPose(prevCue.action, prevDurFrames, fps);

    const transitionProgress =
      idx === 0
        ? 1
        : spring({
            frame: localFrame,
            fps,
            config: { damping: 14, stiffness: 200, mass: 0.7 },
            durationInFrames: Math.min(12, Math.max(5, Math.round(cueDurFrames * 0.45))),
          });

    const blendedPose = interpolatePose(prevPose, currentPose, transitionProgress);
    if (idx > 0 && localFrame < 10) {
      const bounce = Math.sin(transitionProgress * Math.PI) * 0.05;
      blendedPose.squashX += bounce;
      blendedPose.squashY -= bounce;
    }

    const startX =
      curCue.fromX !== undefined
        ? curCue.fromX
        : idx === 0
          ? (sorted[0].x ?? startXOverride ?? targetPosition.x)
          : (prevCue.x ?? sorted[0].x ?? targetPosition.x);
    const endX = curCue.x ?? startX;
    const isWalkAction =
      curCue.action === "walk" ||
      curCue.action === "walk_in_from_left" ||
      curCue.action === "walk_in_from_right";
    const moveEndFrame = isWalkAction
      ? curStartFrame + cueDurFrames
      : curStartFrame + Math.min(cueDurFrames, Math.max(6, Math.round(fps * 0.4)));

    const x =
      Math.abs(endX - startX) > 0.002
        ? interpolate(frameInScene, [curStartFrame, Math.max(curStartFrame + 1, moveEndFrame)], [startX, endX], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : endX;

    const startY =
      curCue.fromY !== undefined
        ? curCue.fromY
        : idx === 0
          ? (sorted[0].y ?? targetPosition.y)
          : (prevCue.y ?? sorted[0].y ?? targetPosition.y);
    const endY = curCue.y ?? startY;
    const y =
      Math.abs(endY - startY) > 0.002
        ? interpolate(frameInScene, [curStartFrame, Math.max(curStartFrame + 1, moveEndFrame)], [startY, endY], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : endY;

    let facing = curCue.facing ?? defaultFacing;
    if (!curCue.facing && Math.abs(endX - startX) > 0.01 && frameInScene < moveEndFrame) {
      facing = endX >= startX ? "right" : "left";
    }

    return {
      pose: blendedPose,
      x,
      y,
      facing,
      activeAction: curCue.action,
      expression: curCue.expression,
      hat: curCue.hat,
    };
  }

  const list: ActionName[] = actions.length > 0 ? actions : ["idle"];
  const segFrames = Math.max(1, durationInFrames / list.length);
  const rawIdx = Math.min(list.length - 1, Math.floor(frameInScene / segFrames));
  const localFrame = frameInScene - rawIdx * segFrames;
  const currentAction = list[rawIdx];
  const prevAction = rawIdx > 0 ? list[rawIdx - 1] : currentAction;

  const currentPose = getActionStaticPose(currentAction, localFrame, fps);
  const prevPose = getActionStaticPose(prevAction, segFrames, fps);

  const transitionProgress =
    rawIdx === 0
      ? 1
      : spring({
          frame: localFrame,
          fps,
          config: { damping: 14, stiffness: 180, mass: 0.75 },
          durationInFrames: Math.min(14, Math.max(6, Math.round(segFrames * 0.35))),
        });

  const blendedPose = interpolatePose(prevPose, currentPose, transitionProgress);

  // Subtle spring-driven pose-change micro-juice bounce
  if (rawIdx > 0 && localFrame < 12) {
    const bounce = Math.sin(transitionProgress * Math.PI) * 0.05;
    blendedPose.squashX += bounce;
    blendedPose.squashY -= bounce;
  }

  let x = targetPosition.x;
  let facing = defaultFacing;

  const firstWalkInLeft = list.indexOf("walk_in_from_left");
  const firstWalkInRight = list.indexOf("walk_in_from_right");

  if (firstWalkInLeft >= 0) {
    const walkEnd = (firstWalkInLeft + 1) * segFrames;
    const startX = startXOverride ?? -0.15;
    x = interpolate(frameInScene, [0, walkEnd], [startX, targetPosition.x], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    if (frameInScene < walkEnd) {
      facing = "right";
    }
  } else if (firstWalkInRight >= 0) {
    const walkEnd = (firstWalkInRight + 1) * segFrames;
    const startX = startXOverride ?? 1.15;
    x = interpolate(frameInScene, [0, walkEnd], [startX, targetPosition.x], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    if (frameInScene < walkEnd) {
      facing = "left";
    }
  } else if (startXOverride !== undefined && Math.abs(startXOverride - targetPosition.x) > 0.01) {
    const settleEnd = Math.min(durationInFrames * 0.35, fps * 1.0);
    x = interpolate(frameInScene, [0, Math.max(1, settleEnd)], [startXOverride, targetPosition.x], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  return {
    pose: blendedPose,
    x,
    y: targetPosition.y,
    facing,
    activeAction: currentAction,
  };
}
