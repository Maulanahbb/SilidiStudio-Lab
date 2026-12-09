import React from "react";
import {Composition,registerRoot} from "remotion";
import {CraneShort} from "./compositions/CraneShort";
import {DEFAULT_CRANE,total,type CraneProps} from "./episodes/CraneModel";
const CraneRoot:React.FC=()=>(
 <Composition id="MadeverseCranePortrait" component={CraneShort} durationInFrames={total(DEFAULT_CRANE)} fps={60} width={1080} height={1920} defaultProps={DEFAULT_CRANE}
 calculateMetadata={({props}:{props:CraneProps})=>({durationInFrames:total(props),fps:60,width:1080,height:1920})}/>
);
registerRoot(CraneRoot);
