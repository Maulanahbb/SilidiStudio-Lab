// Pure dimension contract. Separate radial footprints, including tolerance for bevels.
export const gasketDimensions=(w:number,h:number)=>({
 rubber:{outerW:w-.01,outerH:h-.01,innerW:w-.35,innerH:h-.35},
 guide:{outerW:w-.39,outerH:h-.39,innerW:w-.55,innerH:h-.55},
 radialClearance:.02,
});
export const macroSeal={
 side:{center:1.325,height:2.24},
 lower:{center:.36,height:.31},
 upper:{center:2.29,height:.31},
 horizontal:{lower:.095,upper:2.555,height:.18},
};
export const extent=(center:number,height:number)=>[center-height/2,center+height/2] as const;
