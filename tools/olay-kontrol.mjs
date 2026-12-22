import assert from 'node:assert/strict';
import {izmirEvents} from '../izmir-olaylari.js';

const events=izmirEvents({});
const frame=(game,key='',mouse={})=>game.update(.02,{hit:new Set([key]),mouse});
function wait(game,seconds){
  for(let i=0;i<seconds*50;i++){
    const result=frame(game);
    if(result)return result;
  }
}
const click=(game,x,y)=>frame(game,'',{x,y,click:true});
const random=Math.random;
try{
  Math.random=()=>0;
  const music=events.ezgi.make();
  for(let length=3;length<=5;length++){
    wait(music,1+length*.7);
    for(let i=0;i<length;i++){
      const result=i%2?frame(music,'KeyA'):click(music,170,420);
      assert.equal(result?.win,i===4?true:undefined);
    }
  }
  assert.equal(wait(events.ezgi.make(),45).win,false);

  const scale=events.terazi.make();
  frame(scale,'Digit5');frame(scale,'Digit5');
  click(scale,90,440);frame(scale,'Digit2');wait(scale,1);
  frame(scale,'Digit2');frame(scale,'Digit3');wait(scale,1);
  frame(scale,'Digit1');assert.equal(frame(scale,'Digit4').win,true);
  assert.equal(wait(events.terazi.make(),37).win,false);

  const camera=events.kadraj.make();
  click(camera,480,250);wait(camera,1.84);
  frame(camera,'Space');wait(camera,1.64);
  assert.equal(frame(camera,'Space').win,true);
  assert.equal(wait(events.kadraj.make(),27).win,false);
  const missed=events.kadraj.make();
  wait(missed,1);frame(missed,'Space');wait(missed,.62);
  frame(missed,'Space');wait(missed,.62);
  assert.equal(frame(missed,'Space').win,false);
  for(const [id,points,money] of [['ezgi',60,150],['terazi',45,200],['kadraj',35,125]]){
    assert.deepEqual(events[id].reward(true),[{fame:points},{money}]);
    assert.deepEqual(events[id].reward(false),id==='terazi'?[{fame:-10}]:[]);
  }
}finally{Math.random=random}
console.log('Ezgi, terazi ve kadraj için başarı, hata, süre ve ödül kontrolleri geçti.');
