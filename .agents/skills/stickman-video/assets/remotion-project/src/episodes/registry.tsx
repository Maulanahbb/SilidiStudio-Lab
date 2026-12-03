import React from "react";
import { CanyonRailDemoStage } from "./CanyonRailDemoStage";
import { FullWorldTourStage } from "./FullWorldTourStage";
import { HybridArchStage } from "./HybridArchStage";
import type { EpisodeStageProps } from "./types";

const EPISODE_STAGES: Record<string, React.FC<EpisodeStageProps>> = {
  canyon_rail_360_demo: CanyonRailDemoStage,
  full_world_tour_360: FullWorldTourStage,
  hybrid_arch_01: HybridArchStage,
};

export function getEpisodeStageComponent(stageId?: string): React.FC<EpisodeStageProps> | null {
  if (!stageId) return null;
  return EPISODE_STAGES[stageId] ?? null;
}
