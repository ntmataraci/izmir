import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {createCanoe} from '../kano.js';
import {createSailing} from '../kayik-seyir.js';
import {facingBoat} from '../kayik-satis.js';
import map from '../data/karsiyaka_osm.js';

// Sahil durağının önündeki düz kıyı parçası.
const i=map.coast.indexOf(-122.3);
const [ax,az,bx,bz]=map.coast.slice(i,i+4);
const normal=new T.Vector3(az-bz,0,bx-ax).normalize();
const distance=(x,z)=>(x-ax)*normal.x+(z-az)*normal.z;
const world={scene:new T.Scene(),focus(){},boats:[],isWater:(x,z)=>distance(x,z)>0,
  shore(x,z){const d=distance(x,z);return {x:x-normal.x*d,z:z-normal.z*d,d:Math.abs(d)}}};
const player=new T.Vector3(-94.6,1.7,141.9),home=player.clone();
const canoe=createCanoe(world,home.toArray());
world.boats.push(canoe);
assert.equal(facingBoat(world.boats,player,0),canoe);
const status={},buttons=[{},{}];
globalThis.document={createElement:()=>({querySelector:()=>status,querySelectorAll:()=>buttons}),
  body:{append(){},classList:{add(){},remove(){}}}};
globalThis.window={addEventListener(){}};
const fishing={state:'none',stow(){this.state='none'}};
const camera=new T.PerspectiveCamera();
const sailing=createSailing({world,player,camera,getFishing:()=>fishing,
  release(){},restore(){},toast(){}});
sailing.board(canoe,0,0);
assert.equal(sailing.sound,null);
assert.equal(sailing.tackle.deep,false);
for(let n=0;n<800;n++)sailing.update(1/60,1,0);
assert.equal(sailing.tackle.deep,true);
sailing.view();
const direction=()=>camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
const forward=direction(),seat=camera.position.clone(),tackle=sailing.tackle;
const vertical=()=>camera.getWorldDirection(new T.Vector3()).y;
const initialY=vertical();
for(const dy of [-200,200,-2000,2000]){
  sailing.lookAround(0,dy);
  sailing.view();
  assert.equal(Math.sign(vertical()-initialY),-Math.sign(dy));
  assert.ok(direction().distanceTo(forward)<1e-6);
  assert.ok(Math.abs(vertical())<1);
  assert.deepEqual(sailing.tackle,tackle);
  sailing.centerLook();
  sailing.view();
  assert.ok(Math.abs(vertical()-initialY)<1e-6);
}
for(const dx of [350,-350]){
  sailing.lookAround(dx);
  sailing.view();
  assert.ok(Math.abs(forward.dot(direction()))<.01);
  assert.equal(Math.sign(forward.clone().cross(direction()).y),-Math.sign(dx));
  assert.ok(camera.position.equals(seat));
  assert.deepEqual(sailing.tackle,tackle);
  sailing.centerLook();
  sailing.view();
  assert.ok(direction().distanceTo(forward)<1e-6);
}
const spot=player.clone();
fishing.state='wait';
sailing.update(.05,1,1);
assert.ok(player.equals(spot));
for(let n=0;n<3;n++)sailing.recordCatch();
sailing.update(.05,0,0);
assert.match(status.textContent,/Hedef tamam/);
sailing.dock();
assert.equal(sailing.lookAround(100),false);
assert.ok(player.equals(home));
assert.equal(sailing.active,false);
assert.equal(fishing.state,'none');
console.log('Kano seçimi, açık su, demirleme, av sayacı ve dönüş doğrulandı.');
