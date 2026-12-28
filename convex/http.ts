
import {httpRouter} from 'convex/server'; import {httpAction} from './_generated/server'; import {internal} from './_generated/api';
const http=httpRouter();
async function verify(req:Request,body:string){const secret=process.env.N8N_SHARED_SECRET; const given=req.headers.get('x-lendloop-signature')??''; if(!secret) return false;
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(body));
 const expected=[...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(given.length!==expected.length) return false; let d=0; for(let i=0;i<given.length;i++) d|=given.charCodeAt(i)^expected.charCodeAt(i); return d===0;}
// n8n daily workflow: POST signed {} -> overdue loans (ids/dates only; n8n resolves contacts in its own credential store)
http.route({path:'/overdue',method:'POST',handler:httpAction(async(ctx,req)=>{const body=await req.text(); if(!(await verify(req,body))) return new Response('Bad signature',{status:401});
 const loans:any[]=await ctx.runQuery(internal.overdue.list,{}); return Response.json({loans});})});
http.route({path:'/reminder-sent',method:'POST',handler:httpAction(async(ctx,req)=>{const body=await req.text(); if(!(await verify(req,body))) return new Response('Bad signature',{status:401});
 const {requestId,idempotencyKey}=JSON.parse(body); if(!requestId||!idempotencyKey) return new Response('Missing fields',{status:400});
 const r=await ctx.runMutation(internal.lendloop.recordAutomation,{requestId,kind:'reminder.sent',idempotencyKey}); return Response.json(r);})});
export default http;
