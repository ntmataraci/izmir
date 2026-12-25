import assert from 'node:assert/strict';
import {FISH,PRICE,offshoreCatch,saleValue} from '../balik.js';
import {boatyard} from '../kayik.js';
import * as T from '../vendor/three.module.min.js';

for(const [chance,kind,min,max] of [[0,'sinarit',42,72],[.15,'cipura',40,65],[.649,'cipura',40,65],[.65,'levrek',61,90]]){
  let last=0;
  for(const n of [0,.5,.999]){
    const values=[chance,n];
    const fish=offshoreCatch(()=>values.shift());
    assert.equal(fish.kind,kind);
    assert(fish.len>=min&&fish.len<=max);
    fish.kg=FISH[kind].kg(fish.len);
    const price=saleValue(fish);
    assert(price>PRICE[kind]&&price>last);
    last=price;
    assert.equal(saleValue({...fish,deep:false}),PRICE[kind]);
  }
}

const scene=new T.Scene();
const yard=boatyard(scene,(name,x,y,z)=>{const sign=new T.Group();sign.position.set(x,y,z);scene.add(sign);return sign});
for(const length of [4.5,6,7.5])yard.launch(-2000,300,.42,length,0x176385,-2003,299);
for(const boat of yard.finish()){
  assert.equal(boat.sign.parent,boat.model);
  boat.model.geometry.computeBoundingSphere();
  assert(boat.model.geometry.boundingSphere.radius<boat.len);
  assert(boat.model.geometry.attributes.position.array.every(Number.isFinite));
}
console.log('Üç kayık modeli, açık su avı, ağırlık primi ve kıyı fiyatları doğrulandı.');

