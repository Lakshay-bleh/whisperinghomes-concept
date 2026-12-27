/* Every name, size, material, bulb, wire length and link here was read on whisperinghomes.com on 27 December 2026.
   w and h are the listed centimetres. Shape and "metal, glass, woven" are my own sorting; the drawings are mine. */
export const SHOP='https://www.whisperinghomes.com/products/'
export const SHAPES=['Dome','Globe','Cone','Drum'],MADE=['Woven','Glass','Metal']
/* long: table in cm. n: lamps in the row. Their page says two in a row over a longer table */
export const TABLES=[{long:120,seats:4,n:1},{long:180,seats:6,n:2},{long:240,seats:8,n:3}]
/* "Keep the shade bottom 75-90 cm above the tabletop", and "60-75 cm apart, centre to centre" for a row */
export const GUIDE={from:75,to:90,apart:70,href:SHOP+'color-pop-dome-pendant-lamp-yellow',name:'Color Pop Dome'}
export const ROOM={ceiling:275,table:75,wire:100}
const L=(shape,made,id,name,w,h,of,colour,bulb)=>({shape,made,id,name,w,h,of,colour,bulb,href:SHOP+id})
const E='E27 holder, up to 40 W. Bulb not included.'
export const LAMPS=[
 L(0,0,'dome-stripe-pendant-bamboo-lamp','Dome Stripe Pendant Bamboo Lamp',40,32,'Bamboo','Brown',E),
 L(1,0,'globo-rattan-hanging-lamp','Orbicular Rattan Hanging Lamp',41,35,'Bamboo','Brown',E),
 L(2,0,'bamboo-conical-pendant-lamp-brown','Bamboo Conical Pendant Lamp',32,45,'Bamboo','Brown',E),
 L(3,0,'woven-stripe-cylinder-pendant-lamp','Woven Stripe Cylinder Pendant Lamp',33,45,'Bamboo','Black',E),
 L(0,1,'dome-hanging-light-amber','Dome Hanging Light',30,24,'Glass','Amber',E),
 L(1,1,'glass-globe-gold-metal-hanging-pendant-light','Glass Globe Gold Metal Hanging Pendant Light',27,35,'Metal, Glass','Gold, Transparent',E),
 L(2,1,'berkshire-pleated-pendant-light-cone','Berkshire Pleated Pendant Light - Cone',15,17,'Metal, Glass','White, Gold',E),
 L(3,1,'glass-drum-shade-hanging-pendant-lamp','Glass Drum Shade Hanging Pendant Lamp',12,32,'Metal, Glass','Gold, Transparent',E),
 L(0,2,'color-pop-dome-pendant-lamp-yellow','Color Pop Dome Pendant Lamp',25,22,'Metal, Wood','Yellow',E),
 L(1,2,'metallic-globe-gold-pendant-light','Metallic Globe Gold Pendant Light',30,30,'Metal','Gold',E),
 L(2,2,'kensington-vintage-pendant-light-shallow-cone','Kensington Vintage Pendant Light - Cone',30,18,'Metal','Green',E),
 L(3,2,'european-drum-pendant-lamp-black','European Drum Pendant Lamp',20,40,'Metal','Black',E)]
export const find=(s,m)=>LAMPS.find(l=>l.shape==s&&l.made==m)
