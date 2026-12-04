import React from "react";
import {Composition,registerRoot} from "remotion";
import {ClockPilot} from "./ClockPilot";
import {DEFAULT_PROPS,validateTimeline,type PilotProps} from "./director";
const Root:React.FC=()=> <>
 <Composition id="ClockCinematicPilot" component={ClockPilot} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={DEFAULT_PROPS} calculateMetadata={({props}:{props:PilotProps})=>({durationInFrames:validateTimeline(props.cues)})}/>
 <Composition id="ClockWorldTour360" component={ClockPilot} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{...DEFAULT_PROPS,mode:"tour" as const}}/>
</>;
registerRoot(Root);
