import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {specialCustomer,newJob,steps,stand,atStand} from '../boyaci.js';
import {shoes} from '../ayakkabi.js';

assert.equal(atStand(stand.x,stand.z),true);
assert.equal(atStand(30,42),false);
assert.equal(shoes.length,10);
for(const [file] of shoes)assert(existsSync(new URL('../models/assets/ayakkabi/'+file,import.meta.url)),file);

for(let die=1;die<=6;die++){
  const roll=()=>(die-.5)/6;
  const job=newJob(roll);
  assert.equal(job.press(job.key,.379),false);
  assert.equal(job.press(job.key,.661),false);
  for(let stage=0;stage<5;stage++){
    assert.equal(job.stage,stage);
    assert(steps[stage].slice(2).includes(job.pattern));
    assert.equal([...job.pattern].sort().join(''),'ADS');
    for(const phase of [.38,.52,.66]){
      assert.equal(job.result,null);
      assert(job.press(job.key,phase));
    }
  }
  assert.equal(job.hits,15);
  assert.deepEqual(job.result,{die,amount:die*10});
  assert.equal(job.finish(),undefined);
  assert.equal(job.press('A',.5),undefined);
  const loss=newJob(roll);
  assert.equal(loss.press(null,.8),false);
  assert.equal(loss.press(loss.key==='D'?'A':'D',.5),false);
  assert.equal(loss.result,null);
  assert.equal(loss.press(null,.8),false);
  assert.deepEqual(loss.result,{die,amount:-50*die});
  assert.equal(loss.finish(),undefined);
  assert.deepEqual(newJob(roll).finish(),{die,amount:-50*die});
}
console.log('10 ayakkabı, 5 aşama, zamanlama sınırları, 6 zar değeri ve tek seferlik sonuç doğrulandı.');

assert.equal(specialCustomer(1,()=>0),false);
assert.equal(specialCustomer(0,()=>.29999),true);
assert.equal(specialCustomer(-1,()=>.3),false);
assert.equal(specialCustomer(-200,()=>0),true);

const special=newJob(()=>0,true);
for(let i=0;i<15;i++){
  assert.equal(special.stage,Math.floor(i/3));
  assert.equal(special.key,steps[special.stage][2][i%3]);
  assert(special.press(special.key,.38));
  assert.equal(special.key,'X');
  assert.equal(special.hits,i);
  assert.equal(special.result,null);
  if(i===0){
    assert.equal(special.press('A',.52),false);
    assert.equal(special.key,'A');
    assert(special.press('A',.38));
    assert.equal(special.press('X',.38+351/special.period),false);
    assert.equal(special.key,'A');
    assert(special.press('A',.38));
    special.restartBeat();
    assert.equal(special.key,'A');
    assert(special.press('A',.38));
  }
  assert(special.press('X',.38+80/special.period));
}
assert.deepEqual(special.result,{special:true,win:true});
assert.equal(special.finish(),undefined);
const edge=newJob(()=>0,true);
assert(edge.press('A',.66));
assert(edge.press('X',.66+350/edge.period));
assert.equal(edge.key,'S');
const failed=newJob(()=>.8,true);
for(let i=0;i<3;i++)assert.equal(failed.press('X',.52),false);
assert.deepEqual(failed.result,{special:true,win:false});
assert.deepEqual(newJob(()=>.2,true).finish(),{special:true,win:false});
console.log('Özel müşterinin Ün ve olasılık sınırları, 30 tuş, hata, bırakma ve başarı doğrulandı.');
