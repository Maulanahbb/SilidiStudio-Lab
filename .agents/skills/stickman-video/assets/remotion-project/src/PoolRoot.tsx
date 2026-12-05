import React from "react";
import {Composition} from "remotion";
import {PoolShort} from "./compositions/PoolShort";
import {DEFAULT_POOL,total,type PoolProps} from "./episodes/PoolModel";
// Isolated episode root: no Eiffel/Monas generated props or previous artifacts.
export const PoolRoot:React.FC=()=>(
 <Composition
  id="MadeversePoolPortrait"
  component={PoolShort}
  durationInFrames={total(DEFAULT_POOL)}
  fps={60}
  width={1080}
  height={1920}
  defaultProps={DEFAULT_POOL}
  calculateMetadata={({props}:{props:PoolProps})=>({durationInFrames:total(props),fps:60,width:1080,height:1920})}
 />
);
