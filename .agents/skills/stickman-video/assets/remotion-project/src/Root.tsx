import React from "react";
import { CalculateMetadataFunction, Composition, Still } from "remotion";
import { StickmanVideo } from "./compositions/StickmanVideo";
import { ThumbnailPoster } from "./compositions/ThumbnailPoster";
import {PoolShort} from "./compositions/PoolShort";
import {DEFAULT_POOL,total,type PoolProps} from "./episodes/PoolModel";
import defaultPropsJson from "./generated/video-props.json";
import { slugifyTitle } from "./lib/text-utils";
import type { VideoProps } from "./types/scene";

const defaultVideoProps = defaultPropsJson as unknown as VideoProps;

const calculateLandscapeMetadata: CalculateMetadataFunction<VideoProps> = ({ props }) => {
  const totalFrames = Math.max(
    1,
    props.totalFrames ||
      props.scenes.reduce((acc, s) => acc + Math.max(1, s.durationInFrames), 0),
  );
  return {
    durationInFrames: totalFrames,
    fps: props.fps || 30,
    width: 1920,
    height: 1080,
    defaultOutName: `${slugifyTitle(props.title)}-16x9`,
  };
};

const calculatePortraitMetadata: CalculateMetadataFunction<VideoProps> = ({ props }) => {
  const totalFrames = Math.max(
    1,
    props.totalFrames ||
      props.scenes.reduce((acc, s) => acc + Math.max(1, s.durationInFrames), 0),
  );
  return {
    durationInFrames: totalFrames,
    fps: props.fps || 30,
    width: 1080,
    height: 1920,
    defaultOutName: `${slugifyTitle(props.title)}-9x16`,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StickmanVideo"
        component={StickmanVideo}
        durationInFrames={Math.max(1, defaultVideoProps.totalFrames)}
        fps={defaultVideoProps.fps || 30}
        width={1920}
        height={1080}
        defaultProps={{ ...defaultVideoProps, aspectRatio: "16:9" }}
        calculateMetadata={calculateLandscapeMetadata}
      />
      <Composition
        id="StickmanVideoPortrait"
        component={StickmanVideo}
        durationInFrames={Math.max(1, defaultVideoProps.totalFrames)}
        fps={defaultVideoProps.fps || 30}
        width={1080}
        height={1920}
        defaultProps={{ ...defaultVideoProps, aspectRatio: "9:16" }}
        calculateMetadata={calculatePortraitMetadata}
      />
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
      <Still
        id="StickmanThumbnailPortrait"
        component={ThumbnailPoster}
        width={1080}
        height={1920}
        defaultProps={{ ...defaultVideoProps, aspectRatio: "9:16" }}
      />
    </>
  );
};
