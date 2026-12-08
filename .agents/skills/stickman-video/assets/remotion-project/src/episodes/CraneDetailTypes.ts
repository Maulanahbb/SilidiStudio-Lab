export type Point=[number,number];
export type DetailFrame={shot:number;anchor:Point;route:Point[];badge:Point|null;title:string;sub:string;tag:string;kind:"ring"|"bracket"|"arrow"|"diamond";alpha:number;draw:number};
