import {fromLatLon} from './googlemap.js';

// Google Maps panoramasının kamerası ve pusula açısı. Bina konumundan bağımsız.
export const cameras = Object.fromEntries([
  ['yali',38.4552936,27.1198552,341.08],
  ['giris',38.4554101,27.1195483,322.89],
  ['pergola',38.4555504,27.119384,304.11],
  ['no37',38.4558617,27.1189195,306],
  ['no64',38.4562497,27.1183002,306],
  ['no95',38.4566403,27.1176609,306],
  ['no116',38.4567526,27.1174663,295],
  ['doner1',38.4560062,27.1187745,32.01],
  ['doner2',38.4560882,27.1188299,27.97],
  ['doner3',38.4561689,27.1188767,200.94],
  ['efes',38.4560213,27.1186624,202.52],
  ['kuyumcular',38.4558911,27.1185627,219.34],
  ['cami',38.4558237,27.1184816,214.88],
  ['pan',38.4566966,27.1184245,246.98]
].map(([id,lat,lon,heading])=>{
  const p=fromLatLon(lat,lon), angle=heading*Math.PI/180;
  return [id,{p,look:[p[0]+10*Math.sin(angle),p[1]-10*Math.cos(angle)],pano:lat+','+lon,heading}];
}));

// Tiyatro Sokak 17/A, girişin bulunduğu OSM duvarı. u sağa, v sokağa doğru.
export const panTables=[[-.35,1.12],[1.52,1.42],[-5.23,1.44]];
export const panYaw=Math.atan2(14.2,2.3);
export function panPoint(u,v){
  const c=Math.cos(panYaw),s=Math.sin(panYaw);
  return [-154.95+c*(u+1.45)+s*v,-157.2-s*(u+1.45)+c*v];
}
export function cameraStop({p:[x,z],look:[a,b],pano,heading},pitch=.09){
  return {position:[x,1.7,z],target:[a,1.7,b],pitch,pano,heading};
}
