// Shop behaviour. Products, prices and settings live in products.js.
{
const $=i=>document.getElementById(i),all=(s,r=document)=>[...r.querySelectorAll(s)];
const KEY='scent-and-glow-bag',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const money=n=>SHOP.currency+n.toFixed(2);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CATS=[['all','All'],['makeup','Makeup'],['skin','Skincare'],['hair','Hair care'],['scent','Fragrance and body'],['natural','Naturals'],['candle','Candles']];
const FIELDS=['buyer','area','note','email','tel','address'];
// Pay now shows only when it is switched on in products.js and the payment server says it is ready.
// 'preview' shows the whole flow without taking any payment.
let online=false,zone='';
const fee=()=>online&&zone!==''?SHOP.delivery[zone][1]:0;
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.5 15.5 3.5 9.300A4.6 4.6 0 0 1 12 6.800a4.6 4.6 0 0 1 8.5 2.500c0 6.2-8.5 11.2-8.5 11.200z"/></svg>';
const tone={};                       // shade showing on each tile
let cat='all',cart=[],saved=[],open=null,shade=0,qty=1,timer;

const get=id=>PRODUCTS.find(p=>p.id===id);
const photo=(p,s=0,n=0)=>p.shades?p.shades[s][2+n]:n?p.more:p.img;
const img=(src,alt='')=>`<img src="${esc(src)}" alt="${esc(alt)}" width="720" height="900" loading="lazy">`;
const pic=(p,s=0)=>img(photo(p,s));
const off=p=>p.soldOut||p.soon;      // cannot be ordered
const cost=p=>p.soon?'Coming soon':money(p.price)+(p.was?`<s aria-label="was ${money(p.was)}">${money(p.was)}</s>`:'');
const title=l=>{const p=get(l.id);return p.name+(p.shades?` (${p.shades[l.s][0]})`:'')};
const count=()=>cart.reduce((t,l)=>t+l.n,0),sum=()=>cart.reduce((t,l)=>t+get(l.id).price*l.n,0);
const items=n=>n+(n===1?' item':' items');

/* ---------- saving on this device ---------- */
const payBy=()=>document.querySelector('[name=pay]:checked').value;
const state=()=>({cart,saved,f:FIELDS.map(i=>$(i).value),pay:payBy(),zone});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state()))}catch{}};
const load=d=>{
 if(!d||!Array.isArray(d.cart))return;
 cart=d.cart.filter(l=>{const p=get(l.id);return p&&!off(p)&&l.n>0&&(!p.shades||p.shades[l.s])});
 saved=(Array.isArray(d.saved)?d.saved:[]).filter(get);
 FIELDS.forEach((i,k)=>$(i).value=d.f?.[k]||'');
 all('[name=pay]').forEach(r=>{if(r.value===d.pay)r.checked=true});
 zone=SHOP.delivery?.[d.zone]&&d.zone!==''?d.zone:'';
};

/* ---------- WhatsApp ---------- */
const wa=t=>`https://wa.me/${SHOP.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(t)}`;
const order=()=>[`Hi ${SHOP.name}, I would like to order:`,'',
 ...cart.map(l=>`${l.n} x ${title(l)}, ${money(get(l.id).price*l.n)}`),'',
 `Total before delivery: ${money(sum())}`,...(online?[]:[`Payment: ${payBy()}`]),
 ...[['Name','buyer'],...(online?[['Address','address']]:[['Delivery area','area']]),['Note','note']].filter(x=>$(x[1]).value.trim()).map(x=>`${x[0]}: ${$(x[1]).value.trim()}`)].join('\n');
const when=p=>wa(`Hi ${SHOP.name}, please tell me when ${p.name} is ${p.soon?'available':'back'}.`);
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5"/></svg>';
function toast(t,undo){
 const box=$('toast');box.innerHTML=(undo?'':TICK)+`<span>${esc(t)}</span>`+(undo?'<button type="button">Undo</button>':'');
 if(undo)box.querySelector('button').onclick=()=>{undo();box.classList.remove('on')};
 // An open dialog covers the page, so the message moves inside it.
 (all('dialog[open]').pop()||document.body).append(box);
 box.classList.remove('on');void box.offsetWidth;box.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>box.classList.remove('on'),undo?5000:2200);
}

/* ---------- small movements, all skipped for people who prefer less motion ---------- */
const POP=[{transform:'scale(1)'},{transform:'scale(.75)'},{transform:'scale(1.3)'},{transform:'scale(1)'}];
const pop=(el,ms=380)=>{if(!calm&&el)el.animate(POP,{duration:ms,easing:'ease-out'})};
function fly(src,from){
 const phone=innerWidth<=760&&$('bar').classList.contains('on'),to=(phone?$('bar'):$('bag')).getBoundingClientRect();
 if(calm||!src||!from.width){pop($('count'));return}
 const m=new Image,w=Math.min(from.width,150),h=w*1.25,x=from.left+(from.width-w)/2,y=Math.max(80,from.top+(from.height-h)/2);
 m.src=src;m.alt='';m.className='fly';m.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;document.body.append(m);
 const dx=to.left+(phone?40:to.width/2)-x-w/2,dy=to.top+to.height/2-y-h/2,up=phone?-60:Math.min(0,dy)*.55-20;
 m.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.45}px,${up}px) scale(.7)`,opacity:1,offset:.45},{transform:`translate(${dx}px,${dy}px) scale(.1)`,opacity:.5}],{duration:680,easing:'cubic-bezier(.4,0,.3,1)'}).onfinish=()=>{m.remove();pop($('count'));pop($('bar-n'))};
}

/* ---------- product grid ---------- */
const heart=p=>{const on=saved.includes(p.id);return `<button class="heart" type="button" data-save="${p.id}" aria-pressed="${on}" aria-label="Save ${esc(p.name)}">${HEART}</button>`};
const cats=()=>{const list=saved.length?[...CATS,['saved',`Saved (${saved.length})`]]:CATS;$('cats').innerHTML=list.map(c=>`<button type="button" data-cat="${c[0]}" aria-pressed="${c[0]===cat}">${c[1]}</button>`).join('')};
function tile(p,big){
 const s=tone[p.id]||0,two=photo(p,s,1);
 return `<article class="p${big?' big':''}${p.soldOut?' out':''}${p.soon?' soon':''}"><div class="card"><button class="pic" type="button" data-view="${p.id}" aria-label="View ${esc(p.name)}">${pic(p,s)}${two?img(two):''}</button>${heart(p)}</div><h3>${esc(p.name)}</h3><p class="s">${esc(p.size)}${p.shades?`, <span>${esc(p.shades[s][0])}</span>`:''}</p>${p.shades?`<div class="dots" role="group" aria-label="${esc(p.name)} shade">${p.shades.map((h,i)=>`<button type="button" data-tone="${p.id},${i}" aria-label="${esc(h[0])}" aria-pressed="${i===s}"><i style="background:${esc(h[1])}"></i></button>`).join('')}</div>`:''}<div class="row"><b>${cost(p)}</b>${p.soldOut?'<em>Sold out</em>':p.soon?`<a class="add" target="_blank" rel="noopener" href="${when(p)}" aria-label="Ask us about ${esc(p.name)}">Ask us</a>`:`<button class="add" type="button" data-add="${p.id}" aria-label="Add ${esc(p.name)} to bag">Add to bag</button>`}</div></article>`;
}
/* Filters: the price slider takes its ends from the prices in products.js. */
const PR=PRODUCTS.filter(p=>!p.soon).map(p=>p.price),LO=Math.floor(Math.min(...PR)),HI=Math.ceil(Math.max(...PR));
for(const i of ['pmin','pmax'])Object.assign($(i),{min:LO,max:HI,step:1,value:i==='pmin'?LO:HI});
const range=()=>[+$('pmin').value,+$('pmax').value],priced=()=>range()[0]>LO||range()[1]<HI,narrowed=()=>priced()||$('now').checked;
function filtered(){const [a,b]=range(),byPrice=priced(),now=$('now').checked;return p=>(!byPrice||!p.soon&&p.price>=a&&p.price<=b)&&(!now||!off(p))}
function slider(){const [a,b]=range(),at=v=>(v-LO)/(HI-LO||1)*100;$('span').textContent=priced()?`${SHOP.currency}${a} to ${SHOP.currency}${b}`:'any';$('range').style.setProperty('--a',at(a)+'%');$('range').style.setProperty('--b',at(b)+'%');$('pmin').style.zIndex=at(a)>50?2:1;
 $('pmin').setAttribute('aria-valuetext',SHOP.currency+a);$('pmax').setAttribute('aria-valuetext',SHOP.currency+b)}
function clearFilters(){$('pmin').value=LO;$('pmax').value=HI;$('now').checked=false;slider()}
function grid(){
 if(cat==='saved'&&!saved.length)cat='all';
 cats();
 const q=$('q').value.trim().toLowerCase(),o=$('sort').value,front=cat==='all'&&!q&&!o&&!narrowed();
 const words=p=>(p.name+' '+p.text+' '+p.size+' '+CATS.find(c=>c[0]===p.cat)[1]+' '+(p.shades||[]).map(h=>h[0]).join(' ')).toLowerCase();
 const near=filtered(),list=PRODUCTS.filter(p=>near(p)&&(cat==='all'||p.cat===cat||cat==='saved'&&saved.includes(p.id))&&q.split(/\s+/).every(w=>words(p).includes(w)));
 if(o)list.sort((x,y)=>o==='lo'?(x.price??1e9)-(y.price??1e9):o==='hi'?(y.price??-1)-(x.price??-1):x.name.localeCompare(y.name));
 $('grid').innerHTML=list.map(p=>tile(p,p.big&&front)).join('')+(front?`<aside class="help dark"><h3>Not sure which shade is yours?</h3><p>Send us a photo in daylight and we will help you pick.</p><a class="btn" target="_blank" rel="noopener" href="${wa(`Hi ${SHOP.name}, please help me choose a shade.`)}">Ask on WhatsApp</a></aside>`:'')
  ||'<p>Nothing matches. Try another word, a wider price or a different category.</p>';
 $('found').textContent=list.length+(list.length===1?' product':' products');$('clear').hidden=!narrowed();
}
// Choosing a category part way down the list goes back to the first product.
function toGrid(){const c=$('cats'),b=c.querySelector('[aria-pressed=true]');c.scrollLeft=b.offsetLeft-(c.clientWidth-b.offsetWidth)/2;if($('grid').getBoundingClientRect().top<c.getBoundingClientRect().bottom)$('grid').scrollIntoView({behavior:calm?'auto':'smooth'})}
function keep(id){
 saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];
 const on=saved.includes(id);
 all(`[data-save="${id}"]`).forEach(b=>{b.setAttribute('aria-pressed',on);if(b.classList.contains('x'))b.textContent=on?'Saved':'Save'});
 if(on)all(`[data-save="${id}"] svg`).forEach(x=>pop(x));cat==='saved'?grid():cats();save();toast(get(id).name+(on?' saved':' removed from saved'));
}

/* ---------- product page ---------- */
const shots=()=>[photo(open,shade),photo(open,shade,1)].filter(Boolean);
const reel=()=>shots().map((s,i)=>`<div class="pic">${img(s,open.name+(i?', close up':''))}</div>`).join('');
function view(){
 const p=open,n=shots().length,pairs=(p.with||[]).map(get).filter(Boolean);
 $('vin').innerHTML=`<div class="shots"><div class="reel" tabindex="0" aria-label="Photos">${reel()}</div>${n>1?`<div class="turn">${shots().map((x,i)=>`<button type="button" data-shot="${i}" aria-label="Photo ${i+1}" aria-current="${!i}"><i></i></button>`).join('')}</div>`:''}</div>
<div class="info"><div class="tools"><button class="x" type="button" data-save="${p.id}" aria-pressed="${saved.includes(p.id)}">${saved.includes(p.id)?'Saved':'Save'}</button>${self===top?'<button class="x" type="button" id="share">Share</button>':''}<button class="x" type="button" data-close>Close</button></div>
<h2>${esc(p.name)}</h2><p>${esc(p.text)}</p><p>${esc(p.size)}</p>
${p.shades?`<div class="sh" role="group" aria-label="Shade">${p.shades.map((s,i)=>`<button type="button" data-shade="${i}" aria-pressed="${i===shade}"><i style="background:${esc(s[1])}"></i>${esc(s[0])}</button>`).join('')}</div>`:''}
<b class="row">${cost(p)}</b>
${off(p)?`<a class="btn" target="_blank" rel="noopener" href="${when(p)}">${p.soon?'Tell me when it arrives':'Sold out: ask when it is back'}</a>`:`<div class="buy"><div class="qty"><button type="button" data-n="-1" aria-label="One fewer">−</button><span id="n" aria-live="polite">${qty}</span><button type="button" data-n="1" aria-label="One more">+</button></div><button class="btn" type="button" data-add="${p.id}">Add to bag</button></div>`}
${p.use?`<details><summary>How to use it</summary><p>${esc(p.use)}</p></details>`:''}
${pairs.length?`<div class="pair"><h3>Goes well with</h3><div>${pairs.map(x=>`<button type="button" data-view="${x.id}"><span class="pic">${pic(x,tone[x.id]||0)}</span><span>${esc(x.name)}<br>${cost(x)}</span></button>`).join('')}</div></div>`:''}</div>`;
 const box=$('vin').querySelector('.reel');
 box.addEventListener('scroll',()=>{const at=Math.round(box.scrollLeft/box.clientWidth);all('[data-shot]').forEach((b,i)=>b.setAttribute('aria-current',i===at))},{passive:true});
}
function show(id,s){open=get(id);shade=s??tone[id]??0;qty=1;view();if(!$('view').open)$('view').showModal();$('view').scrollTop=0;if(location.hash!=='#'+id)location.hash=id}
// The address carries the open product, so it can be shared and Back closes it.
function route(){const id=location.hash.slice(1);if(get(id)){if(open?.id!==id||!$('view').open)show(id)}else if($('view').open)$('view').close()}
$('view').addEventListener('close',()=>{if(open&&location.hash==='#'+open.id)try{history.replaceState(null,'',location.pathname+location.search)}catch{}open=null});
addEventListener('hashchange',route);

/* ---------- bag ---------- */
function put(id,s,n){const l=cart.find(l=>l.id===id&&l.s===s);l?l.n+=n:cart.push({id,s,n})}
function bag(){
 const n=count();$('count').textContent=$('bar-n').textContent=n;$('bar-n').textContent=items(n);$('bar-t').textContent=money(sum());
 $('bar').classList.toggle('on',n>0);document.body.classList.toggle('has-bag',n>0);$('form').hidden=$('pay').hidden=!n;
 $('items').innerHTML=cart.map((l,i)=>`<div class="li"><div class="in"><div class="pic">${pic(get(l.id),l.s)}</div><div><strong>${esc(title(l))}</strong><div class="qty"><button type="button" data-q="${i},-1" aria-label="Remove one ${esc(title(l))}">−</button><span>${l.n}</span><button type="button" data-q="${i},1" aria-label="Add one ${esc(title(l))}">+</button></div></div><b>${money(get(l.id).price*l.n)}</b></div></div>`).join('')||'<p style="padding:24px 0">Your bag is empty. Add a product and it will show here.</p>';
 link();save();
}
function drop(i){const [l]=cart.splice(i,1);l.n=Math.max(1,l.n);bag();toast(title(l)+' removed',()=>{cart.splice(i,0,l);bag()})}
// Swipe a line to the left to remove it. The minus button does the same.
{let row=null,x0=0,y0=0,dx=0,lock=0;const box=$('items');
box.addEventListener('touchstart',e=>{const li=e.target.closest('.li');if(!li||e.target.closest('button'))return;row=li;x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;lock=0},{passive:true});
box.addEventListener('touchmove',e=>{if(!row)return;const x=e.touches[0].clientX-x0,y=e.touches[0].clientY-y0;if(!lock&&Math.hypot(x,y)>8)lock=Math.abs(x)>Math.abs(y)?1:2;if(lock!==1)return;e.preventDefault();dx=Math.min(0,x);row.firstElementChild.style.transform=`translateX(${dx}px)`;row.classList.toggle('gone',dx<-90)},{passive:false});
const end=()=>{if(!row)return;const r=row,i=[...box.children].indexOf(r);row=null;if(dx<-90)drop(i);else{r.firstElementChild.style.transform='';r.classList.remove('gone')}};
box.addEventListener('touchend',end);box.addEventListener('touchcancel',()=>{dx=0;end()})}
function link(){
 $('send').href=wa(order());$('total').textContent=money(sum()+fee());if(!online)return;
 $('total-is').textContent=zone===''?'Total before delivery':'Total to pay';$('paynow').textContent=zone===''?'Pay now':'Pay '+money(sum()+fee())+' now';
 $('sums').innerHTML=zone===''?'':`<span>Products</span><span>${money(sum())}</span><span>Delivery, ${esc(SHOP.delivery[zone][0])}</span><span>${money(fee())}</span>`;
}

/* ---------- paying online ---------- */
function openPay(mode){
 online=mode;document.body.classList.add('online');$('send').textContent='Order on WhatsApp instead';$('send').className='x';
 $('zones').innerHTML=SHOP.delivery.map((d,i)=>`<label><input type="radio" name="zone" value="${i}"${zone===i?' checked':''}><span>${esc(d[0])}, ${money(d[1])}</span></label>`).join('');
 all('[name=zone]').forEach(r=>r.addEventListener('change',()=>{zone=+r.value;$('pay-error').hidden=true;link();save()}));
 if(mode==='preview')$('paynow').after(Object.assign(document.createElement('small'),{textContent:'Preview only: no payment is taken.'}));
 link();
}
const need=[['buyer','Please add your name.',v=>v],['email','Please add an email address so you get a receipt.',v=>/^\S+@\S+\.\S+$/.test(v)],['tel','Please add a phone number so we can reach you about delivery.',v=>v.replace(/\D/g,'').length>6],['address','Please add your full delivery address.',v=>v.length>5]];
async function payNow(){
 const say=t=>{$('pay-error').textContent=t;$('pay-error').hidden=!t},b=$('paynow');say('');
 const miss=need.find(([i,,ok])=>!ok($(i).value.trim()));
 if(miss){say(miss[1]);return $(miss[0]).focus()}
 if(zone===''){say('Please choose where we deliver.');return document.querySelector('[name=zone]').focus()}
 const note=o=>localStorage.setItem(KEY+'-paid',JSON.stringify({...o,lines:cart.map(l=>[`${l.n} x ${title(l)}`,money(get(l.id).price*l.n)]),delivery:[SHOP.delivery[zone][0],money(fee())],email:$('email').value.trim()}));
 b.disabled=true;b.textContent='Opening the payment page';
 try{
  if(online==='preview'){try{note({ref:'SG-PREVIEW',total:money(sum()+fee()),preview:true})}catch{}location.href='thanks.html#preview';return}
  const r=await fetch('/api/pay',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:cart,delivery:zone,name:$('buyer').value,email:$('email').value,phone:$('tel').value,address:$('address').value,note:$('note').value})}),d=await r.json();
  if(!r.ok||!d.url)throw Object.assign(new Error(),{say:d.error});
  try{note(d)}catch{}
  location.href=d.url;
 }catch(e){say(e.say||'We could not reach the payment page. You have not been charged. Please try again.');b.disabled=false;link()}
}
$('paynow').onclick=payNow;
// Coming back with the browser's Back button: the button must work again.
addEventListener('pageshow',e=>{if(e.persisted){$('paynow').disabled=false;link()}});

/* ---------- routine finder ---------- */
const picks=()=>[...new Set(ROUTINE.flatMap((r,i)=>r.answers[+document.querySelector(`[name=r${i}]:checked`).value][1]))].map(get).filter(p=>p&&!off(p));
$('ask-me').innerHTML=ROUTINE.map((r,i)=>`<fieldset><legend>${esc(r.ask)}</legend><div class="pick">${r.answers.map((a,k)=>`<label><input type="radio" name="r${i}" value="${k}"${k?'':' checked'}><span>${esc(a[0])}</span></label>`).join('')}</div></fieldset>`).join('');
function plan(){
 const list=picks(),t=list.reduce((a,p)=>a+p.price,0);
 $('plan').innerHTML=`<ul>${list.map(p=>`<li><button type="button" data-view="${p.id}"><span class="pic">${pic(p,tone[p.id]||0)}</span><span><strong>${esc(p.name)}</strong><small>${p.shades?esc(p.shades[tone[p.id]||0][0]):esc(p.size)}</small></span><b>${money(p.price)}</b></button></li>`).join('')}</ul><div class="tot"><span>${items(list.length)}</span><span>${money(t)}</span></div><button class="btn" type="button" data-plan>Add all to bag</button>`;
}
$('ask-me').addEventListener('change',plan);

/* ---------- clicks ---------- */
document.addEventListener('click',e=>{
 if(e.target.tagName==='DIALOG')return e.target.close();
 const b=e.target.closest('[data-cat],[data-tone],[data-view],[data-add],[data-shade],[data-shot],[data-save],[data-n],[data-q],[data-plan],[data-bag],[data-close],#share');if(!b)return;const d=b.dataset;
 if(d.cat){cat=d.cat;$('q').value='';if(b.tagName!=='BUTTON')clearFilters();grid();if(b.tagName==='BUTTON'){$('cats').querySelector(`[data-cat="${cat}"]`).focus({preventScroll:true});toGrid()}}
 else if(d.save)keep(d.save);
 else if(d.view)show(d.view,d.s?+d.s:undefined);
 else if(d.tone){const [id,i]=d.tone.split(','),p=get(id),c=b.closest('.p');tone[id]=+i;all('.pic img',c).forEach((m,k)=>m.src=photo(p,+i,k));c.querySelector('.s span').textContent=p.shades[i][0];all('[data-tone]',c).forEach(x=>x.setAttribute('aria-pressed',x===b));plan()}
 else if(d.shade){shade=tone[open.id]=+d.shade;all('[data-shade]').forEach(x=>x.setAttribute('aria-pressed',x===b));all('.reel img').forEach((m,k)=>m.src=shots()[k]);grid();plan()}
 else if(d.shot){const box=$('vin').querySelector('.reel');box.scrollTo({left:d.shot*box.clientWidth,behavior:calm?'auto':'smooth'})}
 else if(d.n){qty=Math.max(1,Math.min(20,qty+ +d.n));$('n').textContent=qty}
 else if(d.add){const p=get(d.add),inside=$('view').open;put(p.id,p.shades?(inside?shade:tone[p.id]||0):0,inside?qty:1);const pics=inside?$('vin').querySelector('.reel'):b.closest('.p')?.querySelector('.pic'),from=pics?.getBoundingClientRect(),src=pics?.querySelector('img')?.src;if(inside)$('view').close();bag();if(from)fly(src,from);toast(p.name+' added to bag')}
 else if('plan' in d){const list=picks();list.forEach(p=>put(p.id,p.shades?tone[p.id]||0:0,1));bag();fly(photo(list[0],tone[list[0].id]||0),$('plan').querySelector('.pic').getBoundingClientRect());toast(items(list.length)+' added to bag')}
 else if(d.q){const [i,n]=d.q.split(',').map(Number);cart[i].n+=n;if(cart[i].n<1)drop(i);else{bag();pop($('total'),260)}($('items').querySelector(`[data-q="${d.q}"]`)||$('cart').querySelector('[data-close]')).focus()}
 else if('bag' in d){$('sent').hidden=true;$('cart').showModal()}
 else if(b.id==='share')share();
 else b.closest('dialog').close();
});
async function share(){const u=location.href.split('#')[0]+'#'+open.id,data={title:open.name,text:`${open.name} at ${SHOP.name}`,url:u};
 try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(u);$('share').textContent='Link copied'}}catch(e){if(e.name!=='AbortError')$('share').textContent='Could not share'}}
$('menu-open').onclick=()=>$('menu').showModal();
$('menu').querySelector('nav').onclick=e=>{const t=e.target.closest('a');if(!t)return;e.preventDefault();$('menu').close();document.querySelector(t.hash).scrollIntoView({behavior:calm?'auto':'smooth'})};
$('q').oninput=$('sort').onchange=$('now').onchange=grid;
$('pmin').oninput=()=>{if(+$('pmin').value>+$('pmax').value)$('pmin').value=$('pmax').value;slider();grid()};
$('pmax').oninput=()=>{if(+$('pmax').value<+$('pmin').value)$('pmax').value=$('pmin').value;slider();grid()};
$('clear').onclick=()=>{clearFilters();grid();$('pmin').focus({preventScroll:true})};slider();
FIELDS.forEach(i=>$(i).addEventListener('input',()=>{$('pay-error').hidden=true;link();save()}));
all('[name=pay]').forEach(r=>r.addEventListener('change',()=>{link();save()}));
$('send').addEventListener('click',()=>$('sent').hidden=false);
$('empty').onclick=()=>{cart=[];bag();$('sent').hidden=true;toast('Your bag is empty')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(order());$('copy').textContent='Copied';pop($('copy'),260)}catch{$('copy').textContent='Copying is blocked here'}setTimeout(()=>$('copy').textContent='Copy order text',2200)};
$('ask').href=wa(`Hi ${SHOP.name}, I have a question.`);
$('demo').hidden=!!SHOP.whatsapp;$('phone').textContent=SHOP.whatsapp?'WhatsApp +'+SHOP.whatsapp.replace(/\D/g,''):'';

/* ---------- lipstick row and prices in the page ---------- */
{const o=[1,0,2,3,4],at=[.092,.276,.459,.645,.895],lip=get('lip'),sh=lip?.shades,sec=$('shades');
if(!sh)sec.hidden=true;else{let on=0;
$('names').innerHTML=o.map(i=>`<button type="button" data-mood="${i}">${esc(sh[i][0])}</button>`).join('');
// The picture is one long row of lipsticks. Choosing a name slides it to that lipstick.
const mood=i=>{on=i;const cam=$('cam'),m=cam.querySelector('img'),w=m.offsetWidth,v=cam.clientWidth,x=at[o.indexOf(i)]*w,left=Math.max(0,Math.min(w-v,x-v/2));
 m.style.transform=`translateX(${-left}px)`;cam.style.setProperty('--x',(x-left)/v*100+'%');
 sec.style.setProperty('--mood',sh[i][1]);all('[data-mood]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mood===i));$('lip-add').textContent=off(lip)?'Sold out':`Add ${sh[i][0]} to bag, ${money(lip.price)}`};
$('names').onclick=e=>{const b=e.target.closest('button');if(b)mood(+b.dataset.mood)};
$('lip-see').onclick=()=>show('lip',on);$('lip-add').disabled=!!off(lip);
$('lip-add').onclick=()=>{put('lip',on,1);bag();fly(sh[on][2],$('cam').getBoundingClientRect());toast(`${sh[on][0]} lipstick added to bag`)};
new ResizeObserver(()=>mood(on)).observe($('cam'));mood(0)}}
// Naturals and candles: tap a product in the picture, or its name below it.
for(const c of ['natural','candle']){const l=PRODUCTS.filter(p=>p.cat===c),box=$(c+'s');if(!l.length){box.hidden=true;continue}
 box.style.setProperty('--n',l.length);box.querySelector('.over').innerHTML=l.map(p=>`<button type="button" tabindex="-1" data-view="${p.id}"></button>`).join('');
 box.querySelector('.under').innerHTML=l.map(p=>`<button type="button" data-view="${p.id}"><strong>${esc(p.name.replace(/ candle$/,''))}</strong><small>${esc(p.size)}</small></button>`).join('')}
all('[data-price]').forEach(x=>{const p=get(x.dataset.price);if(p)x.textContent=`${p.name}, ${p.soon?'coming soon':money(p.price)}`});

/* ---------- start ---------- */
try{load(JSON.parse(localStorage.getItem(KEY)))}catch{}
grid();plan();bag();
if(SHOP.payOnline==='preview')openPay('preview');
else if(SHOP.payOnline)fetch('/api/pay').then(r=>r.json()).then(d=>{if(d.ready)openPay('live')}).catch(()=>{});
const bar=document.querySelector('header'),tint=()=>bar.classList.toggle('on',scrollY>60);addEventListener('scroll',tint,{passive:true});tint();
// Front page slide show: moves every 6.5 seconds, waits while a button is hovered or focused, stops with the pause button.
{const hero=document.querySelector('.hero'),sl=[...hero.querySelectorAll('.slide')],ctl=hero.querySelector('.ctl'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let at=0,run=!calm,sx=null,sy=0;
ctl.innerHTML=sl.map((x,i)=>`<button class="bar" type="button" data-slide="${i}" aria-label="Show slide ${i+1}: ${esc(x.querySelector('h1,h2').textContent)}"><i></i></button>`).join('')+'<button id="pause" type="button"></button>';
const go=i=>{at=(i+sl.length)%sl.length;sl.forEach((x,k)=>x.classList.toggle('on',k===at));const ink=sl[at].classList.contains('ink');[hero,bar].forEach(x=>x.classList.toggle('ink',ink));ctl.querySelectorAll('.bar').forEach((x,k)=>x.setAttribute('aria-current',k===at))};
const mode=()=>{hero.classList.toggle('play',run);$('pause').setAttribute('aria-label',run?'Pause slide show':'Play slide show');$('pause').innerHTML=run?'<svg viewBox="0 0 16 16"><path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z"/></svg>':'<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>'};
const hold={};const held=(k,v)=>{hold[k]=v;hero.classList.toggle('hold',Object.values(hold).some(Boolean))};
ctl.addEventListener('animationend',()=>go(at+1));
ctl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='pause'){run=!run;mode()}else go(+b.dataset.slide)});
hero.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k)go(at+k)});
hero.addEventListener('pointerover',e=>held('mouse',e.pointerType==='mouse'&&!!e.target.closest('.btn,.ctl')));hero.addEventListener('pointerleave',()=>held('mouse',false));
hero.addEventListener('focusin',e=>held('focus',e.target.matches(':focus-visible')));hero.addEventListener('focusout',()=>held('focus',false));
hero.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
hero.addEventListener('touchend',e=>{if(sx===null)return;const x=e.changedTouches[0].clientX-sx,y=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.4)go(at+(x<0?1:-1))},{passive:true});
new IntersectionObserver(es=>held('away',!es[es.length-1].isIntersecting)).observe(hero);
go(0);mode();$('pause').hidden=calm}
const hot=window.claude?.hot;hot?.snapshot?.(state);hot?.ready?.(d=>{if(d?.cart){load(d);grid();bag()}});
route();
// The other slides load once the first screen is in.
const late=()=>all('[data-src]').forEach(m=>{all('source',m.parentNode).forEach(x=>x.srcset=x.dataset.srcset);m.src=m.dataset.src;m.removeAttribute('data-src')});
document.readyState==='complete'?late():addEventListener('load',late);
}

// Calm movement. The page is complete without it: nothing is hidden in the CSS.
if(window.gsap&&window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);
 gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
  document.querySelectorAll('.shot').forEach(s=>gsap.fromTo(s.querySelector('img'),{scale:1.12},{scale:1,ease:'none',scrollTrigger:{trigger:s,start:'top bottom',end:'bottom bottom',scrub:true}}));
  gsap.to('.slide picture',{yPercent:12,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
 });
}
