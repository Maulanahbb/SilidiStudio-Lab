import type { BuiltScene } from "../types/scene";

export interface EpisodeStageProps {
  globalFrame: number;
  globalSec: number;
  totalFrames: number;
  fps: number;
  width: number;
  height: number;
  activeScene: BuiltScene;
  activeSceneIdx: number;
  localFrame: number;
  localSec: number;
  mouthOpen: number;
  sceneStarts: number[];
}
