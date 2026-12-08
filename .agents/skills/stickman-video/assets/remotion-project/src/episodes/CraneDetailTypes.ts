export type Point=[number,number];
export type DetailFrame={shot:number;anchor:Point;route:Point[];badge:Point|null;slot:{x:number;y:number;w:number;h:number;side:"L"|"R"}|null;title:string;sub:string;tag:string;kind:"ring"|"bracket"|"arrow"|"diamond";alpha:number;draw:number;age:number;remaining:number;leaderAlpha:number;leaderAge?:number;leaderRemaining?:number};
