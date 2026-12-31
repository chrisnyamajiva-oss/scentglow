// The part of checkout that must not run in the page: prices, signing and talking to Paynow.
// Secrets come from the host's environment settings and are never written in this repository.
//   PAYNOW_ID, PAYNOW_KEY      from Paynow, Integration Keys
//   RESEND_KEY, ORDER_EMAIL    who gets the email with each paid order
//   PAYNOW_TEST_EMAIL          only while testing: the email of the Paynow account itself
//   SITE_URL                   only if the shop moves to another address
import {createHash,createCipheriv,createDecipheriv,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import products from '../products.js';
const {SHOP,PRODUCTS}=products;

const env=k=>(process.env[k]||'').trim();
const site=()=>(env('SITE_URL')||'https://scentglow.vercel.app').replace(/\/$/,'');
const paynow=()=>env('PAYNOW_BASE')||'https://www.paynow.co.zw';
const resend=()=>env('RESEND_BASE')||'https://api.resend.com';
export const ready=()=>['PAYNOW_ID','PAYNOW_KEY','RESEND_KEY','ORDER_EMAIL'].every(env);
const cents=n=>Math.round(n*100),show=c=>SHOP.currency+(c/100).toFixed(2);
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});

/* ---------- Paynow messages ---------- */
export const sign=(pairs,key)=>createHash('sha512').update(pairs.filter(([k])=>k.toLowerCase()!=='hash').map(([,v])=>v).join('')+key.toLowerCase(),'utf8').digest('hex').toUpperCase();
function read(text){
 const pairs=[...new URLSearchParams(text)],m=Object.fromEntries(pairs.map(([k,v])=>[k.toLowerCase(),v]));
 const a=Buffer.from(sign(pairs,env('PAYNOW_KEY'))),b=Buffer.from((m.hash||'').toUpperCase());
 return {m,ok:a.length===b.length&&timingSafeEqual(a,b)};
}
const post=(url,body='')=>fetch(url,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(20000),redirect:'error'}).then(r=>r.text());
const theirs=u=>{try{return new URL(u).origin===new URL(paynow()).origin}catch{return false}};

/* ---------- sealed notes: only this server can read or change them ---------- */
const secret=use=>createHash('sha256').update(use+':'+env('PAYNOW_KEY')).digest();
export function seal(use,data){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',secret(use),iv),x=Buffer.concat([c.update(JSON.stringify(data)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),x]).toString('base64url')}
export function unseal(use,text){try{const b=Buffer.from(String(text),'base64url'),d=createDecipheriv('aes-256-gcm',secret(use),b.subarray(0,12),{authTagLength:16});d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]))}catch{return null}}

/* ---------- the order, priced from products.js and never from the page ---------- */
const clean=(v,n)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n);
export function price(body){
 const bad=t=>{throw Object.assign(new Error(t),{say:t})};
 if(!Array.isArray(body?.items)||!body.items.length||body.items.length>30)bad('Your bag is empty.');
 const lines=body.items.map(l=>{
  const p=PRODUCTS.find(p=>p.id===l?.id),n=Number(l?.n),s=Number(l?.s)||0;
  if(!p||p.soon||p.soldOut||!(p.price>0)||p.shades&&!p.shades[s])bad(`${p?p.name:'Something in your bag'} cannot be ordered right now. Please remove it and try again.`);
  if(!Number.isInteger(n)||n<1||n>50)bad('Please check the quantities in your bag.');
  return {id:p.id,name:p.name+(p.shades?` (${p.shades[s][0]})`:''),n,c:cents(p.price)*n};
 });
 const d=(SHOP.delivery||[])[Number(body.delivery)];if(!d||body.delivery==='')bad('Please choose where we deliver.');
 const o={name:clean(body.name,60),phone:clean(body.phone,30),email:clean(body.email,100),address:clean(body.address,200),note:clean(body.note,160)};
 if(!o.name)bad('Please add your name.');
 if(!/^\S+@\S+\.\S+$/.test(o.email))bad('Please add an email address so you get a receipt.');
 if(o.phone.replace(/\D/g,'').length<7)bad('Please add a phone number so we can reach you about delivery.');
 if(o.address.length<6)bad('Please add your full delivery address.');
 const total=lines.reduce((t,l)=>t+l.c,0)+cents(d[1]);
 return {...o,lines:lines.map(l=>[l.name,l.n,l.c]),to:[d[0],cents(d[1])],total};
}

/* ---------- three small endpoints ---------- */
export async function info(){return json({ready:ready(),test:!!env('PAYNOW_TEST_EMAIL')})}

export async function pay(req){
 if(!ready())return json({error:'Card payments are not open yet. Please order on WhatsApp.'},503);
 const from=req.headers.get('origin');if(from&&from!==new URL(site()).origin)return json({error:'Please pay from the shop itself.'},403);
 let o;try{const t=await req.text();if(t.length>8000)throw 0;o=price(JSON.parse(t))}catch(e){return json({error:e.say||'Something was missing from the order. Please try again.'},400)}
 const now=new Date(),ref='SG'+now.toISOString().slice(2,10).replace(/-/g,'')+'-'+Array.from({length:5},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('');
 const pairs=[['id',env('PAYNOW_ID')],['reference',ref],['amount',(o.total/100).toFixed(2)],
  ['additionalinfo',clean(o.lines.map(l=>`${l[1]} x ${l[0]}`).join(', ')+`, delivery: ${o.to[0]}`,240)],
  ['returnurl',`${site()}/thanks.html?ref=${ref}`],['resulturl',`${site()}/api/result?o=${seal('order',{ref,...o})}`],
  ['authemail',env('PAYNOW_TEST_EMAIL')||o.email],['status','Message']];
 pairs.push(['hash',sign(pairs,env('PAYNOW_KEY'))]);
 try{
  const {m,ok}=read(await post(paynow()+'/interface/initiatetransaction',new URLSearchParams(pairs).toString()));
  if((m.status||'').toLowerCase()!=='ok'||!ok||!theirs(m.browserurl)||!theirs(m.pollurl)){console.error('Paynow refused',ref,m.status,m.error||(ok?'':'bad signature'));throw 0}
  return json({url:m.browserurl,ref,total:show(o.total),check:seal('poll',{ref,url:m.pollurl})});
 }catch(e){if(e)console.error('Paynow unreachable',ref,e.message);return json({error:'We could not reach the payment page. You have not been charged. Please try again, or order on WhatsApp.'},502)}
}

const PAID=['paid','awaiting delivery','delivered'];
export async function status(req){
 const p=ready()&&unseal('poll',new URL(req.url).searchParams.get('check'));
 if(!p||!theirs(p.url))return json({state:'unknown'},400);
 try{const {m,ok}=read(await post(p.url)),s=(m.status||'').toLowerCase();
  if(!ok||m.reference!==p.ref)return json({state:'unknown'},502);
  return json({state:PAID.includes(s)?'paid':['cancelled','failed'].includes(s)?'cancelled':['refunded','disputed'].includes(s)?'unknown':'waiting',ref:p.ref});
 }catch{return json({state:'unknown'},502)}
}

// Paynow calls this. An error answer makes Paynow try again, so a paid order is not lost if the email fails.
export async function result(req){
 if(!ready())return new Response('not ready',{status:503});
 const {m,ok}=read(await req.text()),o=unseal('order',new URL(req.url).searchParams.get('o'));
 if(!ok||!o||m.reference!==o.ref)return new Response('refused',{status:400});
 if(!PAID.includes((m.status||'').toLowerCase()))return new Response('noted');
 const short=cents(Number(m.amount))<o.total;
 const text=[short?`CHECK THIS ORDER: Paynow says ${show(cents(Number(m.amount)))} was paid, but the order is ${show(o.total)}.`:`Paid in full: ${show(o.total)}.`,'',
  ...o.lines.map(l=>`${l[1]} x ${l[0]}, ${show(l[2])}`),`Delivery, ${o.to[0]}: ${show(o.to[1])}`,'',
  `Name: ${o.name}`,`Phone: ${o.phone}`,`Email: ${o.email}`,`Address: ${o.address}`,...(o.note?[`Note: ${o.note}`]:[]),'',
  `Our reference: ${o.ref}`,`Paynow reference: ${m.paynowreference||'not given'}`,'Check the payment in your Paynow account before you send the order.'].join('\n');
 const r=await fetch(resend()+'/emails',{method:'POST',headers:{authorization:'Bearer '+env('RESEND_KEY'),'content-type':'application/json','idempotency-key':'paid-'+o.ref},signal:AbortSignal.timeout(15000),
  body:JSON.stringify({from:`${SHOP.name} orders <${env('ORDER_FROM')||'onboarding@resend.dev'}>`,to:[env('ORDER_EMAIL')],reply_to:o.email,subject:`${short?'CHECK':'PAID'} ${o.ref}, ${show(o.total)}`,text})}).catch(e=>({ok:false,status:e.message}));
 if(!r.ok){console.error('Order email failed',o.ref,r.status);return new Response('try again',{status:500})}
 return new Response('ok');
}
