// The page customers land on after Paynow. It only says "paid" when Paynow has said so to our server.
{
const $=i=>document.getElementById(i),KEY='scent-and-glow-bag';
let o={};try{o=JSON.parse(localStorage.getItem(KEY+'-paid'))||{}}catch{}
if(location.hash==='#preview')o.preview=true;
const ref=o.ref||new URLSearchParams(location.search).get('ref')||'';
const say=(h,t,next)=>{$('head').textContent=h;$('say').textContent=t;$('next').hidden=!next;if(next)$('next').textContent=next};
$('ask').href=`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(`Hi ${SHOP.name}, I have a question about my order ${ref}.`)}`;
if(o.lines){
 const row=(a,b,c)=>[['dt',a],['dd',b]].forEach(([t,x])=>{const e=document.createElement(t);e.textContent=x;if(c)e.className=c;$('list').append(e)});
 o.lines.forEach(l=>row(...l));row('Delivery, '+o.delivery[0],o.delivery[1]);row('Total',o.total,'sum');row('Order number',ref);$('list').hidden=false;
}
const paid=()=>{say(o.preview?'This is how a paid order looks':'Thank you, it is paid',o.preview?'Preview only: nothing was charged. A real customer sees the Paynow payment page first, then this page.':`We have your order and will message you about delivery. Paynow sends your receipt to ${o.email||'your email'}.`,'Back to the shop');
 // The bag is done with, but saved products and the customer's details stay.
 if(!o.preview)try{const b=JSON.parse(localStorage.getItem(KEY));b.cart=[];localStorage.setItem(KEY,JSON.stringify(b))}catch{}};
const slow=()=>say('We are still waiting for Paynow','If you have paid, you do not need to pay again. We are told as soon as it clears. Keep your order number and ask us on WhatsApp if you are unsure.','Back to the shop');
let left=20;
async function check(){
 let s='unknown';try{s=(await(await fetch('/api/status?check='+encodeURIComponent(o.check))).json()).state}catch{}
 if(s==='paid')return paid();
 if(s==='cancelled')return say('The payment did not go through','You have not been charged for this order. Your bag is still full, so you can try again.','Back to my bag');
 if(--left>0)setTimeout(check,4000);else slow();
}
if(o.preview)paid();else if(o.check)check();else slow();
}
