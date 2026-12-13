// Fotoğraflar değiştirilmez. 300 × 300 referans koordinatlarında yalnızca
// ayakkabıyı çizen maskeler, aynı zamanda toz ve cila efektlerini sınırlar.
export const shoes=[
  ['boot.jpg','Deri çizme',[26,55,178,266],
    'M96 57 Q122 53 177 60 L174 129 L169 134 Q181 153 159 176 L157 190 Q169 204 167 215 L168 247 L153 250 L139 246 L139 231 Q127 236 118 254 Q113 264 31 265 Q17 257 48 248 Q95 235 95 177 L93 169 L99 156 L93 152 L97 140 Z'],
  ['boot_special_high_one.jpg','Körüklü çizme',[3,74,126,207],
    'M73 77 L124 86 L108 130 L103 134 L104 138 L99 148 L94 149 L101 172 L97 201 L94 201 L94 183 Q82 181 58 202 Q51 209 3 202 Q4 199 21 196 Q43 192 47 151 L54 133 L53 127 Z'],
  ['bot1.jpg','Chelsea bot',[83,194,238,280],
    'M95 197 L133 195 C144 233 179 248 216 250 Q240 252 237 269 Q226 284 153 275 L130 270 L128 275 L84 271 L85 256 Q101 233 99 219 Z'],
  ['carmen-siyah-rugan-terlik-siyah-rugan.jpeg','Rugan terlik',[181,80,282,239],
    'M235 82 L240 100 L281 128 L278 130 L239 105 Q230 117 253 166 Q260 180 249 187 L199 234 Q183 245 185 225 Q201 225 218 208 Q205 198 184 205 L189 188 Q214 182 232 162 Q213 143 218 127 Q235 99 235 82Z',1.08],
  ['hakiki-deri-siyah-kadin-deri-cizme-dp0--440a-.png','Klasik çizme',[19,99,173,221],
    'M136 100 Q156 102 172 111 L130 173 L124 186 L121 202 L110 221 L94 217 L99 207 Q78 208 68 215 Q52 215 19 200 Q20 197 44 198 Q72 197 88 177 Z'],
  ['havana-ayakkabi-siyah.jpeg','Bilekten bantlı topuklu',[8,107,247,201],
    'M9 161 Q11 153 36 156 Q77 153 152 171 C173 156 196 149 210 150 Q219 133 235 109 Q248 127 247 146 L225 160 L205 200 L201 199 L221 158 Q198 151 157 184 Q147 199 9 161Z'],
  ['stil4.webp','Nude stiletto',[28,114,265,212],
    'M29 201 Q35 198 100 186 Q133 203 170 179 L238 115 Q263 129 264 152 Q258 167 256 206 L248 206 Q251 162 242 163 Q202 171 165 205 Q161 217 29 203 Z'],
  ['stiletto2.jpg','Desenli topuklu',[35,123,238,237],
    'M35 224 Q43 217 91 208 Q96 224 127 214 Q152 204 169 160 Q182 135 200 124 L226 136 Q241 147 236 165 Q230 186 231 235 L224 235 Q227 169 212 175 Q193 175 168 218 Q154 239 134 236 Q48 231 35 226 Z'],
  ['timber-kadin-dolgu-topuk-deri-cizme-bo-5709d9.jpg','Bordo çizme',[53,93,148,227],
    'M81 100 Q115 103 134 94 Q146 124 143 167 L147 194 L142 216 L125 217 Q100 228 54 226 Q53 223 77 216 Q94 211 95 198 Q95 152 81 100Z'],
  ['wedge1.jpeg','Dolgu topuk sandaleti',[165,216,278,275],
    'M166 233 L183 236 L171 222 L174 216 L191 230 L222 221 L225 225 L196 235 L201 249 L244 242 L255 248 L256 261 L275 259 L277 257 L276 267 Q251 281 167 262 Z M173 237 L193 235 L199 248 Z M230 262 L244 262 L244 250 Z']
];

export async function loadShoe(index){
  const [file,name,bounds,path,angle=0]=shoes[index];
  try{
    const img=new Image();
    img.src='./models/assets/ayakkabi/'+file;
    await img.decode();
    return {img,name,bounds,angle,outline:new Path2D(path)};
  }catch{
    // Fotoğraf yoksa (klasör boşsa ya da yüklenmediyse) oyun kendi ayakkabısını çizer.
    return drawnShoe(index);
  }
}

// ------------------------------------------------------------------ çizilmiş ayakkabılar
// Lisans gerektirmeyen yedek ayakkabılar: 300 × 300 tuvale yandan görünüş, burun sağda.
// upper: saya, sole: taban/topuk; ikisinin birleşimi maske olarak kullanılır.
const DRAWN=[
  {name:'Siyah kundura',upper:'M44 226 L44 180 Q46 152 74 146 L124 142 Q150 150 176 162 Q232 174 262 194 Q282 208 279 226 Z',
    sole:'M40 226 L282 226 Q286 236 278 240 L104 240 L102 250 L40 250 Z',bounds:[38,140,286,252],
    color:['#3a3a3e','#101012'],soleColor:'#1b1512',kind:'oxford'},
  {name:'Taba Chelsea bot',upper:'M66 72 L132 66 Q138 120 140 158 Q178 172 232 186 Q274 198 276 222 L276 228 L62 228 Q58 150 66 72 Z',
    sole:'M58 228 L280 228 Q284 238 276 242 L112 242 L110 252 L58 252 Z',bounds:[56,64,286,254],
    color:['#a8693a','#5c3218'],soleColor:'#2b1d14',kind:'chelsea'},
  {name:'Kırmızı stiletto',upper:'M58 150 Q82 142 100 160 Q136 196 196 206 Q246 212 272 214 Q286 222 270 230 L188 232 Q122 222 86 192 Q70 180 58 172 Z',
    sole:'M66 188 L78 196 L80 250 L72 250 Z M188 232 L270 230 Q280 234 272 238 L190 238 Z',bounds:[54,140,288,252],
    color:['#d8323a','#7a1016'],soleColor:'#1c1414',kind:'stiletto'},
  {name:'Beyaz spor ayakkabı',upper:'M48 222 L50 170 Q54 140 86 134 L118 132 Q134 150 160 156 Q222 166 256 186 Q280 200 278 222 Z',
    sole:'M44 222 L282 222 Q288 236 278 246 L50 246 Q40 236 44 222 Z',bounds:[40,130,290,248],
    color:['#fbfbf6','#cfd2cc'],soleColor:'#efe9dc',kind:'sneaker'}
];
export function drawnShoe(index){
  const d=DRAWN[index%DRAWN.length];
  const c=document.createElement('canvas');c.width=c.height=300;
  // Tezgâh görünümü resmi dikeyde 1,5 kat uzatır; çizim önceden aynı oranda basıklaştırılır.
  const squash=new DOMMatrix().translate(0,252).scale(1,1/1.5).translate(0,-252);
  const g=c.getContext('2d'),upper=new Path2D(d.upper),sole=new Path2D(d.sole),outline=new Path2D();
  outline.addPath(new Path2D(d.upper+' '+d.sole),squash);
  g.setTransform(squash);
  const [l,t,r,b]=d.bounds;
  // Taban
  g.fillStyle=d.soleColor;g.fill(sole);
  g.save();g.clip(sole);g.fillStyle='#ffffff22';g.fillRect(l,0,r-l,300);
  g.fillStyle='#00000033';for(let x=l;x<r;x+=7)g.fillRect(x,246,3,8);g.restore();
  // Saya: ışık üstten-soldan gelir
  g.save();g.clip(upper);
  const grad=g.createLinearGradient(0,t,0,b);grad.addColorStop(0,d.color[0]);grad.addColorStop(1,d.color[1]);
  g.fillStyle=grad;g.fillRect(l,t,r-l,b-t);
  const hi=g.createRadialGradient(r-60,t+60,4,r-60,t+60,90);hi.addColorStop(0,'#ffffff55');hi.addColorStop(1,'#ffffff00');
  g.fillStyle=hi;g.fillRect(l,t,r-l,b-t);
  g.strokeStyle='#00000040';g.lineWidth=1.4;g.setLineDash([3,3]);
  if(d.kind==='oxford'){
    g.beginPath();g.moveTo(116,144);g.quadraticCurveTo(150,184,116,224);g.stroke();
    g.beginPath();g.moveTo(206,170);g.quadraticCurveTo(196,196,212,222);g.stroke();
    g.setLineDash([]);g.fillStyle='#0a0a0c';g.beginPath();g.ellipse(146,160,30,10,.35,0,7);g.fill();
    g.strokeStyle='#d9d2c4';g.lineWidth=2.2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(128+i*9,152+i*4);g.lineTo(140+i*9,146+i*4);g.stroke();}
  }else if(d.kind==='chelsea'){
    g.setLineDash([]);g.fillStyle='#2a1d16';g.beginPath();g.moveTo(90,70);g.quadraticCurveTo(100,120,92,168);g.lineTo(118,168);g.quadraticCurveTo(124,120,114,68);g.closePath();g.fill();
    g.strokeStyle='#ffffff18';for(let y=78;y<166;y+=6){g.beginPath();g.moveTo(94,y);g.lineTo(118,y);g.stroke();}
    g.setLineDash([3,3]);g.strokeStyle='#00000045';g.beginPath();g.moveTo(140,160);g.quadraticCurveTo(212,176,272,204);g.stroke();
    g.setLineDash([]);g.fillStyle='#3a2416';g.fillRect(52,62,24,14);
  }else if(d.kind==='stiletto'){
    g.setLineDash([]);g.fillStyle='#00000030';g.beginPath();g.moveTo(96,160);g.quadraticCurveTo(140,200,200,206);g.lineTo(200,212);g.quadraticCurveTo(130,206,92,168);g.fill();
    g.fillStyle='#ffffff40';g.beginPath();g.ellipse(232,214,26,3,0,0,7);g.fill();
  }else{
    g.setLineDash([]);g.fillStyle='#2f6fa8';g.beginPath();g.moveTo(140,160);g.lineTo(196,170);g.lineTo(150,214);g.lineTo(122,212);g.closePath();g.fill();
    g.fillStyle='#e4e6df';g.beginPath();g.ellipse(100,140,26,9,.2,0,7);g.fill();
    g.strokeStyle='#8d9088';g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(122+i*10,140+i*3);g.lineTo(132+i*10,134+i*3);g.stroke();}
    g.setLineDash([3,3]);g.strokeStyle='#00000030';g.beginPath();g.moveTo(52,206);g.lineTo(276,206);g.stroke();
  }
  g.restore();
  g.strokeStyle='#00000066';g.lineWidth=1.6;g.stroke(upper);g.stroke(sole);
  return {img:c,name:d.name,bounds:[l,252-(252-t)/1.5,r,252-(252-b)/1.5],angle:0,outline};
}

function drawTool(g,stage,phase){
  const x=110+500*Math.sin(Math.PI*phase);
  g.save();g.translate(x,239+24*Math.cos(phase*Math.PI*2));g.rotate(-.24+.42*phase);
  g.shadowColor='#20100566';g.shadowBlur=14;g.shadowOffsetY=10;
  function rect(x,y,w,h,r,color){
    g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  }
  if(stage===0||stage===4){
    rect(-71,0,142,38,5,stage?'#5b3b2c':'#31271f');
    g.shadowColor='transparent';
    for(let i=-68;i<70;i+=4)rect(i,1,1.5,36-i%3,1,i%3?'#bf996a':'#967044');
    rect(-79,-28,158,37,14,'#7b4020');rect(-76,-30,152,28,13,'#bf8044');
    rect(-57,-19,114,3,1,'#e7b577');
  }else if(stage===3){
    rect(-14,-90,28,76,13,'#9e6637');rect(-30,-31,60,34,5,'#ba8e55');
    rect(-38,0,76,36,8,'#31271f');
  }else{
    rect(-68,-39,136,80,14,stage===1?'#85b8c6':'#e3cfac');
    g.shadowColor='transparent';
    for(let i=-26;i<38;i+=8)rect(-61,i,121,2,1,'#ffffff42');
    rect(-62,22,124,6,2,stage===1?'#42697b':'#a67e60');
  }
  g.restore();
}

// Şehir çiziminden bağımsız, sabit ölçekli tezgâh görünümü.
export function paintShoe(canvas,shoe,hits,stroke,age,reducedMotion,special=false){
  const g=canvas.getContext('2d');
  g.setTransform(canvas.width/720,0,0,canvas.height/370,0,0);
  g.clearRect(0,0,720,370);
  const [l,t,r,b]=shoe.bounds,w=r-l,h=b-t;
  const scale=shoe.angle?1.76:Math.min(602/w,320/(1.5*h));
  const y=182+(shoe.angle?102:.75*scale*h);
  g.save();g.translate(360,y+4);g.scale(shoe.angle?222:w*scale*.6,16);
  const shade=g.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'#3825145c');shade.addColorStop(1,'#38251400');
  g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
  g.save();g.translate(360,182);g.rotate(shoe.angle);g.scale(scale,scale*1.5);g.translate(-(l+r)/2,-(t+b)/2);
  g.clip(shoe.outline,'evenodd');
  g.drawImage(shoe.img,0,0,300,300);
  const progress=hits-(stroke>=0?Math.max(0,1-age/390):0);
  const dust=Math.max(0,1-progress/3),mud=Math.max(0,1-progress/6);
  const wet=Math.max(0,1-Math.abs(progress-6)/3);
  g.globalAlpha=mud*.25;g.fillStyle='#94673f';g.fillRect(l,t,w,h);
  let seed=89;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<570;i++){
    const a=l+rand()*w,v=b-h*rand()**2,size=rand()*w*.014;
    g.globalAlpha=(i%5===0?mud:dust)*(.25+rand()*.49);
    g.fillStyle=i%5?'#ddc6a2':'#866443';
    g.beginPath();g.ellipse(a,v,size,size*.55,0,0,2*Math.PI);g.fill();
    if(wet&&i%9===0){
      g.globalAlpha=wet*.63;g.fillStyle='#b4e6fc';
      g.beginPath();g.arc(a,v,size*.65,0,Math.PI);g.fill();
    }
  }
  g.globalAlpha=.18*Math.max(0,Math.min(1,(progress-9)/3));
  g.globalCompositeOperation='multiply';g.fillStyle='#4b3630';g.fillRect(l,t,w,h);
  g.globalCompositeOperation='screen';
  g.globalAlpha=wet*.19+Math.max(0,progress-12)*.14;
  const mid=progress>12?(progress-12)/3*.75+.07:.4;
  const shine=g.createLinearGradient(l+w*(mid-.3),t,l+w*(mid+.3),b-h*.65);
  shine.addColorStop(0,'#000');shine.addColorStop(.45,'#fff9df');shine.addColorStop(.66,'#767977');shine.addColorStop(1,'#000');
  g.fillStyle=shine;g.fillRect(l,t,w,h);g.restore();
  if(stroke>=0&&age<390&&!reducedMotion){
    if(special){
      g.font='76px "Segoe UI Emoji",sans-serif';
      g.fillText('👅',85+450*Math.sin(Math.PI*age/390),262);
    }else drawTool(g,stroke,age/390);
  }
}
