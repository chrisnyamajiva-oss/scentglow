// Scent and Glow: everything the shop owner may want to change is in this file.
/* ===== EDIT THE SHOP HERE ===== */
const SHOP={
  name:'Scent and Glow',
  whatsapp:'263778877639',      // full number with country code, digits only
  currency:'$'
};
// Each product:
//   cat: makeup, skin, hair or scent     big: true makes a double-size tile
//   img: the photo     more: a second photo (optional)
//   shades: [name, colour, photo, second photo]
//   use: how to use it     with: ids of products that go well with it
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
  use:'Smooth over arms, legs and shoulders. Let it sink in before you get dressed.',with:['mist', 'curl']}
];

// Routine finder: each answer lists the ids of the products it suggests.
const ROUTINE=[
 {ask:'My skin is',answers:[['Dry',['wash','cream','lotion']],['Oily',['wash','serum']],['In between',['wash','serum','cream']]]},
 {ask:'My hair is',answers:[['Curly or coily',['shampoo','curl']],['Relaxed or straight',['shampoo']],['Skip hair',[]]]},
 {ask:'I want to look',answers:[['Fresh and natural',['found','mist']],['Bold and dressed up',['lip','mascara','bloom']],['Skip makeup',[]]]}
];
