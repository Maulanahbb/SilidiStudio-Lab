export type Point=[number,number];
export type DetailFrame={shot:number;slot:{x:number;y:number;w:number;h:number;side:"L"|"R"};anchor:Point;route:Point[];title:string;sub:string;tag:string;kind:"ring"|"bracket"|"arrow"|"diamond";alpha:number;draw:number};
