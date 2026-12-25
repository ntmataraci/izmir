import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {buildAlsancak,quay,MARKET} from '../alsancak.js';
import {IZGU} from '../izgu.js';
import {STOPS} from '../route.js';

const noop=()=>{};
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop:noop}),fillRect:noop})})};
class Builder{mesh(){} flat(){} wall(...args){assert.ok(args.slice(0,10).every(Number.isFinite))}}
for(const lowPower of [true,false]){
  const signs=[];
  const city=buildAlsancak({
    scene:new T.Scene(),box:(color,...args)=>assert.ok(args.slice(0,6).every(Number.isFinite)),
    cyl:noop,put:noop,textSign:name=>signs.push(name),bench:noop,lamp:noop,palm:noop,tree:noop,
    Builder,colorOf:x=>x,facadeMats:[],displayMats:[],lowPower
  });
  const [x,,z]=STOPS.find(s=>s.id==='kibris-sehitleri').position;
  assert.ok(city.canWalk(x,z));
  for(let u=-394;u<37;u+=.25)for(const v of [-2,0,2])
    assert.ok(city.canWalk(...quay(u,MARKET+v)),String(u));
  for(let d=0;d<14;d+=.25)assert.ok(city.canWalk(...quay(IZGU,MARKET+d)));
  assert.ok(signs.includes('MENÜ'));
  assert.ok(signs.includes('KİTAP'));
}
console.log('Alsancak çarşı durağı, yaya yolu ve İzgü girişi iki grafik ayarında da açık.');
