// Scent and Glow: everything the shop owner may want to change is in this file.
/* ===== EDIT THE SHOP HERE ===== */
const SHOP={
  name:'Scent and Glow',
  whatsapp:'263778877639',      // full number with country code, digits only
  currency:'$',
  // Pay now button (cards and mobile money through Paynow). Turn on only when the products,
  // prices and delivery prices below are real and Paynow has set the account live. See README.
  payOnline:false,
  // Delivery choices shown when paying online: [place, price]. SAMPLE PRICES.
  delivery:[['Harare',3],['Anywhere else in Zimbabwe',6],['Outside Zimbabwe',35]]
};
// How to burn a candle safely, used by every candle below.
const CARE='Trim the wick short and let the top melt to the edge the first time you light it. Never leave it burning alone, and keep it away from children, pets and curtains.';
// Each product:
//   cat: makeup, skin, hair, scent, natural or candle     big: true makes a double-size tile
//   img: the photo     more: a second photo (optional)
//   shades: [name, colour, photo, second photo]
//   use: how to use it     with: ids of products that go well with it
//   soon: true shows Coming soon and a WhatsApp question instead of a price. To start selling,
//         remove soon:true and add a price, for example price:6
//   was: 12 shows an old price crossed out     soldOut: true stops orders for it
// To use a real photo, put it in the img folder and change the file name here.
const PRODUCTS=[
 {id:'lip',cat:'makeup',big:true,name:'Velvet lipstick',size:'3.5 g',price:8,text:'A creamy bullet lipstick with a soft matte finish.',shades:[['Cherry','#c40022','img/lip.webp','img/c-lip.webp'],['Fuchsia','#d1005c','img/lip-1.webp','img/c-lip-1.webp'],['Brick','#8f2f1c','img/lip-2.webp','img/c-lip-2.webp'],['Cocoa','#4f1d14','img/lip-3.webp','img/c-lip-3.webp'],['Coral','#e8541e','img/lip-4.webp','img/c-lip-4.webp']],
  use:'Start at the middle of your lips and work outwards. Blot once and add a second layer for deeper colour.',with:['blush', 'mascara']},
 {id:'serum',cat:'skin',name:'Vitamin C serum',size:'30 ml',price:15,img:'img/serum.webp',more:'img/c-serum.webp',text:'A light daily serum. Use a few drops in the morning, then sunscreen.',
  use:'Press a few drops into clean skin in the morning. Follow with moisturiser and sunscreen.',with:['wash', 'cream']},
 {id:'curl',cat:'hair',name:'Curl butter',size:'250 ml',price:11,img:'img/curl.webp',more:'img/c-curl.webp',text:'A rich leave-in butter for curls, coils and twist-outs.',
  use:'Work a little through damp hair in sections, from the ends up. Style as usual.',with:['shampoo', 'lotion']},
 {id:'cream',cat:'skin',name:'Daily glow moisturiser',size:'50 ml',price:12,img:'img/cream.webp',more:'img/c-cream.webp',text:'An everyday face cream that sits well under makeup.',
  use:'Smooth over face and neck after cleansing or serum. Wait a minute before makeup.',with:['serum', 'found']},
 {id:'found',cat:'makeup',name:'Skin tint foundation',size:'30 ml',price:14,text:'Light to medium coverage with a natural finish.',shades:[['Honey','#c58a56','img/found.webp','img/c-found.webp'],['Caramel','#a0622f','img/found-1.webp','img/c-found-1.webp'],['Chestnut','#74401f','img/found-2.webp','img/c-found-2.webp'],['Espresso','#40200f','img/found-3.webp','img/c-found-3.webp']],
  use:'Dot onto the centre of your face and blend outwards with fingers, a sponge or a brush. Build where you want more cover.',with:['cream', 'blush']},
 {id:'shampoo',cat:'hair',name:'Moisture shampoo',size:'400 ml',price:9,img:'img/shampoo.webp',more:'img/c-shampoo.webp',text:'A gentle wash for dry or textured hair.',
  use:'Massage into a wet scalp, let the lather run through the lengths, then rinse well.',with:['curl', 'lotion']},
 {id:'mist',cat:'scent',name:'Citrus body mist',size:'150 ml',price:10,img:'img/mist.webp',more:'img/c-mist.webp',text:'A light spray with orange and mandarin.',
  use:'Spray over skin after a shower, or any time you want to freshen up.',with:['lotion', 'bloom']},
 {id:'bloom',cat:'scent',big:true,name:'Bloom eau de parfum',size:'50 ml',price:28,img:'img/bloom.webp',more:'img/c-bloom.webp',text:'A floral scent with rose, pear and warm musk.',
  use:'Spray onto wrists and neck from a short distance and let it dry without rubbing.',with:['mist', 'lip']},
 {id:'blush',cat:'makeup',name:'Pressed blush',size:'6 g',price:9,text:'A buildable powder blush in a mirrored compact.',shades:[['Coral','#f2674a','img/blush.webp','img/c-blush.webp'],['Rose','#ea4668','img/blush-1.webp','img/c-blush-1.webp'],['Berry','#8d1240','img/blush-2.webp','img/c-blush-2.webp']],
  use:'Tap a brush into the powder, shake off the extra and sweep over the cheeks. Build slowly.',with:['lip', 'found']},
 {id:'wash',cat:'skin',name:'Gentle gel cleanser',size:'150 ml',price:10,img:'img/wash.webp',more:'img/c-wash.webp',text:'A low-foam face wash for morning and evening.',
  use:'Massage onto wet skin for about a minute, then rinse and pat dry. Keep out of eyes.',with:['serum', 'cream']},
 {id:'mascara',cat:'makeup',name:'Big lash mascara',size:'10 ml',price:9,img:'img/mascara.webp',more:'img/c-mascara.webp',text:'A black mascara with a full, curved brush.',
  use:'Wiggle the brush from the roots to the tips. Let the first coat set before adding another.',with:['lip', 'blush']},
 {id:'lotion',cat:'scent',name:'Shimmer body lotion',size:'250 ml',price:13,img:'img/lotion.webp',more:'img/c-lotion.webp',text:'A body lotion with a soft golden shimmer.',
  use:'Smooth over arms, legs and shoulders. Let it sink in before you get dressed.',with:['mist', 'curl']},
 // Naturals. The small line under each name is its local name or what it is made from.
 {id:'loofah',cat:'natural',big:true,soon:true,name:'Zimbabwean loofah',size:'Chishambo, a natural plant sponge',img:'img/loofah.webp',more:'img/c-loofah.webp',text:'A whole dried loofah gourd with a cord to hang it by. Firm when dry, softer once wet.',
  use:'Soak it in warm water until it softens, then use it with soap in small circles. Rinse it, hang it up to dry fully and replace it when it wears down. Skip it on broken or sore skin.',with:['soap', 'mafura']},
 {id:'baobab',cat:'natural',soon:true,name:'Baobab oil',size:'Mawuyu seed oil',img:'img/baobab.webp',more:'img/c-baobab.webp',text:'A golden oil pressed from baobab seeds, for skin and hair.',
  use:'Warm a few drops in your hands and press into damp skin, or smooth over the ends of your hair. Test a little on your inner arm first.',with:['marula', 'mafura']},
 {id:'marula',cat:'natural',soon:true,name:'Marula oil',size:'Mapfura kernel oil',img:'img/marula.webp',more:'img/c-marula.webp',text:'An oil from the kernels inside marula fruit, for face and body.',
  use:'Press a few drops over moisturiser in the evening. Test a little on your inner arm first, and leave it out if you react to nuts until you have asked a doctor.',with:['baobab', 'soap']},
 {id:'mafura',cat:'natural',soon:true,name:'Mafura butter',size:'Rich seed butter',img:'img/mafura.webp',more:'img/c-mafura.webp',text:'A thick butter from mafura tree seeds, for elbows, heels and hands.',
  use:'Rub a little between your palms until it melts, then work it into dry patches. Test a little on your inner arm first.',with:['loofah', 'baobab']},
 {id:'soap',cat:'natural',soon:true,name:'Zumbani soap',size:'Umsuzwane leaf bar',img:'img/soap.webp',more:'img/c-soap.webp',text:'A herbal bar with zumbani, the lemony bush many of us know as tea.',
  use:'Lather in wet hands or on a loofah, then rinse well. Keep it on a dry dish between washes. Test a little on your inner arm first.',with:['loofah', 'candle-zumbani']},
 // Candles
 {id:'candle-zumbani',cat:'candle',soon:true,name:'Zumbani candle',size:'Lemony wild leaf',img:'img/candle-0.webp',more:'img/c-candle-0.webp',text:'Fresh and lemony, like zumbani leaves crushed in your hand.',use:CARE,with:['candle-honey', 'soap']},
 {id:'candle-pine',cat:'candle',soon:true,name:'Nyanga pine candle',size:'Pine and cool mountain air',img:'img/candle-1.webp',more:'img/c-candle-1.webp',text:'Green pine and eucalyptus, like a cold morning up in Nyanga.',use:CARE,with:['candle-bush', 'mist']},
 {id:'candle-honey',cat:'candle',soon:true,name:'Wild honey candle',size:'Honey and warm beeswax',img:'img/candle-2.webp',more:'img/c-candle-2.webp',text:'The soft, sweet smell of honeycomb and beeswax.',use:CARE,with:['candle-zumbani', 'mafura']},
 {id:'candle-bush',cat:'candle',soon:true,name:'Resurrection bush candle',size:'Mufandichimuka, dry herbs',img:'img/candle-3.webp',more:'img/c-candle-3.webp',text:'Warm and herbal, after the bush that looks dead until the rain comes.',use:CARE,with:['candle-pine', 'baobab']}
];

// Routine finder: each answer lists the ids of the products it suggests.
const ROUTINE=[
 {ask:'My skin is',answers:[['Dry',['wash','cream','lotion']],['Oily',['wash','serum']],['In between',['wash','serum','cream']]]},
 {ask:'My hair is',answers:[['Curly or coily',['shampoo','curl']],['Relaxed or straight',['shampoo']],['Skip hair',[]]]},
 {ask:'I want to look',answers:[['Fresh and natural',['found','mist']],['Bold and dressed up',['lip','mascara','bloom']],['Skip makeup',[]]]}
];

// Lets the payment server read the same prices. Leave this line as it is.
if(typeof module!=='undefined')module.exports={SHOP,PRODUCTS};
