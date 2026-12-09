export type Point=[number,number];
export type CalloutBar={x:number;y:number;w:number;h:number;dock:Point;edge:"L"|"R"|"B"|"T";placement:"local"|"header"};
export type DetailFrame={shot:number;anchor:Point;route:Point[];bar:CalloutBar;title:string;sub:string;tag:string;kind:"ring"|"bracket"|"arrow"|"diamond";alpha:number;draw:number;age:number;remaining:number};
