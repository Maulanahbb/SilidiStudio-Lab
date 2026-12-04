import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { getMouthOpenness } from "../MouthSync";
import { getEpisodeStageComponent } from "../../episodes/registry";
import type { BuiltScene } from "../../types/scene";

const AUDIO_OFFSET_FRAMES = 3;

interface Continuous3DWorldProps {
  episodeStage: string;
  scenes: BuiltScene[];
  sceneStarts: number[];
  totalFrames: number;
}

/**
 * Persistent single-WebGL-context ThreeCanvas spanning an entire Continuous 3D episode.
 * Eliminates cross-scene ThreeCanvas teardown, shares GLB/texture caches, and enables true
 * 360-degree continuous camera fly-throughs synchronized with narration & captions.
 */
export const Continuous3DWorld: React.FC<Continuous3DWorldProps> = ({
  episodeStage,
  scenes,
  sceneStarts,
  totalFrames,
}) => {
  const globalFrame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const StageComp = getEpisodeStageComponent(episodeStage);

  let activeSceneIdx = 0;
  for (let i = 0; i < sceneStarts.length; i++) {
    if (globalFrame >= sceneStarts[i]) {
      activeSceneIdx = i;
    }
  }
  const activeScene = scenes[activeSceneIdx] ?? scenes[0];
  const sceneFrom = sceneStarts[activeSceneIdx] ?? 0;
  const localFrame = Math.max(0, globalFrame - sceneFrom);
  const localSec = localFrame / Math.max(1, fps);
  const audioSec = Math.max(0, (localFrame - AUDIO_OFFSET_FRAMES) / Math.max(1, fps));
  const mouthOpen = activeScene ? getMouthOpenness(activeScene.words, audioSec) : 0;

  if (!StageComp || !activeScene) {
    return null;
  }

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={episodeStage === "madeverse_eiffel_repair" ? 1 : [1, 2]}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: episodeStage === "madeverse_eiffel_repair" ? .96 : 1.06,
        }}
      >
        <StageComp
          globalFrame={globalFrame}
          globalSec={globalFrame / Math.max(1, fps)}
          totalFrames={totalFrames}
          fps={fps}
          width={width}
          height={height}
          activeScene={activeScene}
          activeSceneIdx={activeSceneIdx}
          localFrame={localFrame}
          localSec={localSec}
          mouthOpen={mouthOpen}
          sceneStarts={sceneStarts}
        />
      </ThreeCanvas>
    </div>
  );
};
