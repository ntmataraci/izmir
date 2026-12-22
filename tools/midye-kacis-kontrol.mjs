import assert from 'node:assert/strict';
import {mafiaGame,mafiaRoll} from '../midye-kacis.js';

assert(mafiaRoll(()=>.09999));
assert(!mafiaRoll(()=>.10));
assert(!mafiaRoll(()=>.999));

function run(steer){
  // Sabit zarla geçitler alt, üst, orta sırasında gelir.
  const game=mafiaGame({},()=>0);
  let lane=1,gate=0,distance=0;
  for(let i=0;i<1500;i++){
    const hit=new Set(),mouse={click:false};
    if(steer){
      const target=(gate+2)%3;
      if(gate%2){
        mouse.click=true;mouse.y=287+target*99;lane=target;
      }else if(lane!==target){
        hit.add(lane<target?'KeyS':'KeyW');
        lane+=Math.sign(target-lane);
      }
    }
    const result=game.update(.02,{hit,mouse});
    if(result)return result.win;
    if(i>=140){
      distance+=.02*(310+gate*12);
      if(distance>=514+gate*620)gate++;
    }
  }
  assert.fail('Kovalamaca bitmedi');
}
assert.equal(run(false),false);
assert.equal(run(true),true);
console.log('Midye mafyası için %10 sınırı, yakalanma ve 10 geçitli kaçış doğrulandı.');
