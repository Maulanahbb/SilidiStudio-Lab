import React from "react";
import { CanyonRailDemoStage } from "./CanyonRailDemoStage";
import { FullWorldTourStage } from "./FullWorldTourStage";
import { HybridArchStage } from "./HybridArchStage";
import { HybridArchV2Stage } from "./HybridArchV2Stage";
import { MonasStage } from "./MonasStage";
import { MonasTriptychStage } from "./MonasTriptychStage";
import { EiffelStage } from "./EiffelStage";
import { EiffelRepairStage } from "./EiffelRepairStage";
import type { EpisodeStageProps } from "./types";

const EPISODE_STAGES: Record<string, React.FC<EpisodeStageProps>> = {
  canyon_rail_360_demo: CanyonRailDemoStage,
  full_world_tour_360: FullWorldTourStage,
  hybrid_arch_01: HybridArchStage,
  hybrid_arch_02: HybridArchV2Stage,
  madeverse_monas_01: MonasStage,
  madeverse_monas_triptych: MonasTriptychStage,
  madeverse_eiffel_duo: EiffelStage,
  madeverse_eiffel_repair: EiffelRepairStage,
};

export function getEpisodeStageComponent(stageId?: string): React.FC<EpisodeStageProps> | null {
  if (!stageId) return null;
  return EPISODE_STAGES[stageId] ?? null;
}
