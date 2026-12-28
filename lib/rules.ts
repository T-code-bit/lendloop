
export type Role='admin'|'user';
export const canEditListing=(role:Role,uid:string,ownerId:string)=>role==='admin'||uid===ownerId;
export const canActOnRequest=(role:Role,uid:string,ownerId:string,borrowerId:string)=>role==='admin'||uid===ownerId||uid===borrowerId;
export const validRange=(s:number,e:number)=>Number.isFinite(s)&&Number.isFinite(e)&&e>s;
export const overlaps=(aS:number,aE:number,bS:number,bE:number)=>aS<bE&&bS<aE;
export const isOverdue=(end:number,now:number,status:string)=>status==='approved'&&end<now;
