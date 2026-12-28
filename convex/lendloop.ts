
import {query,mutation,internalAction,internalMutation} from './_generated/server';
import {v} from 'convex/values'; import {internal} from './_generated/api';
async function meRead(ctx:any){const id=await ctx.auth.getUserIdentity(); if(!id) throw new Error('Unauthenticated');
 return ctx.db.query('users').withIndex('by_clerk',(q:any)=>q.eq('clerkId',id.subject)).unique();}
async function me(ctx:any){const id=await ctx.auth.getUserIdentity(); if(!id) throw new Error('Unauthenticated');
 let u=await ctx.db.query('users').withIndex('by_clerk',(q:any)=>q.eq('clerkId',id.subject)).unique();
 if(!u){const uid=await ctx.db.insert('users',{clerkId:id.subject,name:id.name??'Neighbour',email:id.email,role:'user',trustedLender:false}); u=await ctx.db.get(uid);} return u;}
async function requireAdmin(ctx:any){const u=await me(ctx); if(u.role!=='admin') throw new Error('Admin only'); return u;}
const clean=(s:string,n:number)=>{const x=s.trim(); if(!x||x.length>n) throw new Error('Invalid field'); return x;};
export const publicTools=query({args:{},handler:async ctx=>{const t=await ctx.db.query('tools').collect(); return t.filter(x=>x.available).map(x=>({id:x._id,name:x.name,category:x.category}));}});
export const allTools=query({args:{category:v.optional(v.string())},handler:async(ctx,a)=>{const id=await ctx.auth.getUserIdentity(); if(!id) throw new Error('Unauthenticated'); const t=await ctx.db.query('tools').collect(); return a.category?t.filter(x=>x.category===a.category):t;}});
export const createTool=mutation({args:{name:v.string(),category:v.string(),condition:v.string(),description:v.string()},handler:async(ctx,a)=>{const u=await me(ctx); return ctx.db.insert('tools',{ownerId:u._id,name:clean(a.name,80),category:clean(a.category,40),condition:clean(a.condition,40),description:clean(a.description,500),available:true});}});
export const updateTool=mutation({args:{id:v.id('tools'),name:v.string(),category:v.string(),condition:v.string(),description:v.string(),available:v.boolean()},handler:async(ctx,a)=>{const u=await me(ctx); const t=await ctx.db.get(a.id); if(!t) throw new Error('Not found'); if(u.role!=='admin'&&t.ownerId!==u._id) throw new Error('Forbidden'); await ctx.db.patch(a.id,{name:clean(a.name,80),category:clean(a.category,40),condition:clean(a.condition,40),description:clean(a.description,500),available:a.available});}});
export const deleteTool=mutation({args:{id:v.id('tools')},handler:async(ctx,a)=>{const u=await me(ctx); const t=await ctx.db.get(a.id); if(!t) return; if(u.role!=='admin'&&t.ownerId!==u._id) throw new Error('Forbidden'); await ctx.db.delete(a.id);}});
export const requestBorrow=mutation({args:{toolId:v.id('tools'),start:v.number(),end:v.number()},handler:async(ctx,a)=>{const u=await me(ctx); if(!(a.end>a.start)) throw new Error('Invalid date range'); const t=await ctx.db.get(a.toolId); if(!t||!t.available) throw new Error('Unavailable'); if(t.ownerId===u._id) throw new Error('Cannot borrow own tool');
 const existing=await ctx.db.query('requests').withIndex('by_tool',(q:any)=>q.eq('toolId',a.toolId)).collect();
 if(existing.some(r=>r.status==='approved'&&a.start<r.end&&r.start<a.end)) throw new Error('Dates overlap an approved loan');
 const id=await ctx.db.insert('requests',{toolId:a.toolId,borrowerId:u._id,start:a.start,end:a.end,status:'pending'});
 await ctx.scheduler.runAfter(0,internal.lendloop.notify,{requestId:id,kind:'request.created'}); return id;}});
export const setRequestStatus=mutation({args:{id:v.id('requests'),status:v.union(v.literal('approved'),v.literal('declined'),v.literal('returned'))},handler:async(ctx,a)=>{const u=await me(ctx); const r=await ctx.db.get(a.id); if(!r) throw new Error('Not found'); const t=await ctx.db.get(r.toolId); if(!t) throw new Error('Tool missing');
 const owner=t.ownerId===u._id; if(u.role!=='admin'&&!owner&&!(a.status==='returned'&&r.borrowerId===u._id)) throw new Error('Forbidden');
 if(a.status==='approved'){const ex=await ctx.db.query('requests').withIndex('by_tool',(q:any)=>q.eq('toolId',r.toolId)).collect(); if(ex.some(x=>x._id!==r._id&&x.status==='approved'&&r.start<x.end&&x.start<r.end)) throw new Error('Overlap');}
 await ctx.db.patch(a.id,{status:a.status}); await ctx.scheduler.runAfter(0,internal.lendloop.notify,{requestId:a.id,kind:'request.'+a.status});}});
export const myViews=query({args:{},handler:async ctx=>{const u=await meRead(ctx); if(!u) return {role:'user' as const,trustedLender:false,myListings:[],myRequests:[],incoming:[],allLoans:[]}; const tools=await ctx.db.query('tools').collect(); const reqs=await ctx.db.query('requests').collect();
 const mine=tools.filter(t=>t.ownerId===u._id); const myIds=new Set(mine.map(t=>t._id));
 return {role:u.role,trustedLender:u.trustedLender,myListings:mine,myRequests:reqs.filter(r=>r.borrowerId===u._id),incoming:reqs.filter(r=>myIds.has(r.toolId)),allLoans:u.role==='admin'?reqs:[]};}});
export const adminRemove=mutation({args:{id:v.id('tools')},handler:async(ctx,a)=>{await requireAdmin(ctx); await ctx.db.delete(a.id);}});
export const adminTrust=mutation({args:{userId:v.id('users'),trusted:v.boolean()},handler:async(ctx,a)=>{await requireAdmin(ctx); await ctx.db.patch(a.userId,{trustedLender:a.trusted});}});
export const recordAutomation=internalMutation({args:{requestId:v.id('requests'),kind:v.string(),idempotencyKey:v.string()},handler:async(ctx,a)=>{
 const ex=await ctx.db.query('automationEvents').withIndex('by_key',(q:any)=>q.eq('idempotencyKey',a.idempotencyKey)).unique(); if(ex) return {duplicate:true};
 await ctx.db.insert('automationEvents',{...a,createdAt:Date.now()}); if(a.kind==='reminder.sent') await ctx.db.patch(a.requestId,{reminderSentAt:Date.now()}); return {duplicate:false};}});
async function hmac(secret:string,body:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']); const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(body)); return [...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,'0')).join('');}
export const notify=internalAction({args:{requestId:v.id('requests'),kind:v.string()},handler:async(ctx,a)=>{
 const url=process.env.N8N_WEBHOOK_URL, secret=process.env.N8N_SHARED_SECRET; const key=`${a.requestId}:${a.kind}`;
 const rec:any=await ctx.runMutation(internal.lendloop.recordAutomation,{requestId:a.requestId,kind:a.kind,idempotencyKey:key}); if(rec.duplicate) return;
 if(!url||!secret){console.log('[mock n8n]',a); return;}
 const body=JSON.stringify({event:a.kind,requestId:a.requestId,idempotencyKey:key,at:new Date().toISOString()}); // data-minimised: no names/emails
 for(let i=0;i<3;i++){try{const res=await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-lendloop-signature':await hmac(secret,body)},body}); if(res.ok) return;}catch(e){console.error('n8n retry',i,e);} await new Promise(r=>setTimeout(r,500*(i+1)));}
 throw new Error('n8n notification failed after retries');}});
export const seedIfEmpty=mutation({args:{},handler:async ctx=>{
 const existing=await ctx.db.query('tools').first(); if(existing) return {seeded:false};
 const ownerId=await ctx.db.insert('users',{clerkId:'system-seed',name:'LendLoop Neighbourhood',role:'user',trustedLender:true});
 const tools=[
  {name:'Cordless drill',category:'Power tools',condition:'Good',description:'18V drill with bits.'},
  {name:'Garden spade',category:'Garden',condition:'Worn but solid',description:'For weekend beds.'},
  {name:'Extension ladder',category:'Other',condition:'Excellent',description:'3.5m aluminium ladder.'}];
 for(const t of tools) await ctx.db.insert('tools',{ownerId,...t,available:true});
 return {seeded:true};}});
