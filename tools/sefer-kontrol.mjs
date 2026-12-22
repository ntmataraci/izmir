import assert from 'node:assert/strict';
import {FARE,crossing,docks,LANES} from '../korfez.js';
import {terminal} from '../sefer.js';
import {alsRoute} from '../alsancak.js';
import {IZGU,END,onIzgu,rockLevel} from '../izgu.js';
import {existsSync} from 'node:fs';

assert.equal(FARE,100);
assert.equal(terminal(30,42),'vapur');
assert.equal(terminal(72,-569.5),'metro');
assert.equal(terminal(...alsRoute[0]),'donus');
assert.equal(terminal(...alsRoute.at(-1)),null);
for(const back of [true,false]){
  const passenger=crossing(back,false);
  assert.deepEqual(passenger.point(0),docks[+back]);
  assert.deepEqual(passenger.point(1),docks[+!back]);
  assert.equal(passenger.gates.length,0);
  for(let seed=0;seed<256;seed++){
    let i=0;
    const route=crossing(back,true,()=>((seed>>i++)&1)*.8);
    assert.equal(route.gates.length,8);
    let last=0;
    for(const {p,lanes} of route.gates){
      assert(p>last+.1&&p<.9);
      assert(LANES.some(n=>!lanes.includes(n)));
      assert(lanes.length>=1&&lanes.every(n=>LANES.includes(n)));
      last=p;
    }
  }
}
console.log('İki iskele, İZBAN girişi, bilet fiyatı, yolcu rotaları ve 512 dümen rotası doğrulandı.');

for(const file of ['izgu-rock.mp3','izgu-barlar.jpg']){
  assert(existsSync(new URL('../models/assets/'+file,import.meta.url)));
}
assert.equal(rockLevel(IZGU,0),0);
assert.equal(rockLevel(IZGU+9,32),0);
assert(rockLevel(IZGU,8)>0&&rockLevel(IZGU,8)<rockLevel(IZGU,32));
assert.equal(rockLevel(IZGU,32),1);
for(let d=7.25;d<END-1;d+=.25)assert(onIzgu(IZGU,d));
assert(!onIzgu(IZGU,END+1));
console.log('Muzaffer İzgü yaya yolu, müzik sınırları ve yerel dosyaları doğrulandı.');
