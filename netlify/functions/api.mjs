import { getStore } from '@netlify/blobs';

const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'same-origin'}});
const unauthorized=()=>json({error:'Teacher PIN is incorrect.'},401);
const expected=()=>process.env.TEACHER_PIN||'';
const isAdmin=req=> Boolean(expected())&&req.headers.get('x-teacher-pin')===expected();
const roomOk=code=>Boolean(process.env.ROOM_CODE)&&String(code||'').trim()===process.env.ROOM_CODE.trim();
const cleanText=(s,max=160)=>String(s??'').trim().slice(0,max);
const nRange=(n,a,b)=>Number.isInteger(Number(n))&&Number(n)>=a&&Number(n)<=b;
const idOK=x=>/^[a-f0-9-]{20,60}$/i.test(String(x||''));
const TYPE_CODES=new Set(('WHO WHAT WHERE WHEN WHY WHICH WHOSE HOW HOW_MANY HOW_MUCH HOW_LONG HOW_OFTEN HOW_FAR HOW_SOON WHAT_TIME WHAT_KIND WHAT_FOR YES_NO NEGATIVE TAG ALTERNATIVE EMBEDDED REQUEST SUGGESTION OFFER INVITATION PERMISSION OPINION ADVICE STATEMENT COMMAND').split(' '));
const getSettings=()=>getStore('toeic-two-stage-settings');
const getAttempts=()=>getStore('toeic-two-stage-attempts');
const qkey=(t,n)=>`t${t}-q${n}`;
async function configFor(t){return (await getSettings().get(`test-${t}`,{type:'json',consistency:'strong'}))||{};}
const complete=x=>Boolean(x&&TYPE_CODES.has(x.type)&&['A','B','C'].includes(x.response)&&Array.isArray(x.distractors)&&x.distractors.length===2&&x.distractors.every(y=>TYPE_CODES.has(y)&&y!==x.type)&&x.distractors[0]!==x.distractors[1]);
const safePublic=(config)=>Object.fromEntries(Object.entries(config).filter(([,v])=>complete(v)).map(([k,v])=>[k,{options:[v.type,...v.distractors],cutStatus:v.cutStatus||'auto',questionText:''}]));
const calc=(answers,config)=>{
  const out={recognition:0,response:0,recognitionTotal:0,responseTotal:0,detail:{}};
  for(let n=7;n<=31;n++){
    const k=String(n), cfg=config[k],a=answers?.[k]||{};
    if(!complete(cfg)) continue;
    out.recognitionTotal++;out.responseTotal++;
    const r=String(a.type||'')===cfg.type, s=String(a.response||'')===cfg.response;
    if(r)out.recognition++;if(s)out.response++;
    out.detail[k]={typeCorrect:r,responseCorrect:s,correctType:cfg.type,correctResponse:cfg.response,selectedType:a.type||null,selectedResponse:a.response||null};
  }
  return out;
};
const pathOp=url=>new URL(url).pathname.replace(/^\/api\/?/,'').replace(/^\/?.netlify\/functions\/api\/?/,'');
export default async function handler(req){
 try{
   if(!expected()||!process.env.ROOM_CODE)return json({error:'Configure TEACHER_PIN and ROOM_CODE in Netlify environment variables before use.'},503);
   const op=pathOp(req.url);const body=req.method==='POST'?await req.json().catch(()=>({})):{};
   if(op==='ping')return json({ok:true});
   if(op==='status'){
     const tests={};for(let t=1;t<=5;t++){let c=await configFor(t);tests[t]=Array.from({length:25},(_,i)=>i+7).filter(n=>complete(c[String(n)])).length;}
     return json({tests});
   }
   if(op==='join'&&req.method==='POST'){
     if(!roomOk(body.room))return json({error:'Incorrect class room code.'},403);
     if(!nRange(body.test,1,5))return json({error:'Invalid test.'},400);
     let cfg=await configFor(Number(body.test));let ready=Object.fromEntries(Object.entries(safePublic(cfg)));
     return json({ready,readyCount:Object.keys(ready).length});
   }
   if(op==='progress'&&req.method==='POST'){
     if(!roomOk(body.room))return json({error:'Incorrect class room code.'},403);
     if(!nRange(body.test,1,5)||!idOK(body.attemptId)||!cleanText(body.name,90)||!body.answers||typeof body.answers!=='object')return json({error:'Invalid submission.'},400);
     const test=Number(body.test);const cfg=await configFor(test);
     const safeAnswers={};
     for(let n=7;n<=31;n++){
       const a=body.answers[String(n)];if(!a)continue;
       safeAnswers[String(n)]={type:TYPE_CODES.has(a.type)?a.type:null,response:['A','B','C'].includes(a.response)?a.response:null};
     }
     const saved={id:body.attemptId,name:cleanText(body.name,90),test,answers:safeAnswers,completed:Boolean(body.completed)&&Object.keys(safeAnswers).filter(n=>safeAnswers[n].type&&safeAnswers[n].response).length===25,updatedAt:new Date().toISOString(),score:calc(safeAnswers,cfg)};
     await getAttempts().setJSON(`attempt-${test}-${body.attemptId}`,saved);
     return json({ok:true,completed:saved.completed,score:saved.completed&&saved.score.recognitionTotal===25?saved.score:null,pending:saved.completed&&saved.score.recognitionTotal!==25});
   }
   if(!isAdmin(req))return unauthorized();
   if(op==='teacher/config'&&req.method==='GET'){
     const tests={};for(let t=1;t<=5;t++)tests[t]=await configFor(t);
     return json({tests});
   }
   if(op==='teacher/save'&&req.method==='POST'){
     if(!nRange(body.test,1,5)||!nRange(body.number,7,31))return json({error:'Invalid test/question.'},400);
     const test=Number(body.test),number=Number(body.number);
     const config=await configFor(test);
     const p=body.data||{};
     if(p.type&&!TYPE_CODES.has(p.type))return json({error:'Invalid classification.'},400);
     if(p.response&&!['A','B','C'].includes(p.response))return json({error:'Invalid response key.'},400);
     if(p.distractors&&(!Array.isArray(p.distractors)||p.distractors.length!==2||p.distractors.some(x=>!TYPE_CODES.has(x)||x===p.type)||new Set(p.distractors).size!==2))return json({error:'Choose two different valid distractors.'},400);
     config[String(number)]={type:p.type||'',response:p.response||'',distractors:Array.isArray(p.distractors)?p.distractors:[],questionText:cleanText(p.questionText,500),notes:cleanText(p.notes,500),cutStatus:cleanText(p.cutStatus,30)||'auto'};
     await getSettings().setJSON(`test-${test}`,config);
     return json({ok:true,ready:complete(config[String(number)]),configured:Object.values(config).filter(complete).length});
   }
   if(op==='teacher/attempts'&&req.method==='GET'){
     let results=[];
     const store=getAttempts();
     const it=await store.list({prefix:'attempt-',paginate:true});
     for await (const page of it){
       for(const b of page.blobs){
         const s=await store.get(b.key,{type:'json'}).catch(()=>null);
         if(s)results.push(s);
       }
     }
     results.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
     return json({attempts:results.slice(0,500)});
   }
   if(op==='teacher/regrade'&&req.method==='POST'){
     const store=getAttempts();let count=0;
     const it=await store.list({prefix:'attempt-',paginate:true});
     for await(const page of it){for(const b of page.blobs){const a=await store.get(b.key,{type:'json'}).catch(()=>null);if(!a)continue;a.score=calc(a.answers,await configFor(a.test));await store.setJSON(b.key,a);count++;}}
     return json({ok:true,count});
   }
   return json({error:'Unknown API route'},404);
 }catch(e){console.error(e);return json({error:'Server error. Check Netlify function logs.'},500);}
}
