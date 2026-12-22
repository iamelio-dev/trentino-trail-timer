// AWS Terrain Tiles (terrarium), zoom 13: ~13 m/px in Trentino
import fs from 'fs';import {AREAS} from './areas.mjs';
const Z=13,n=2**Z,X=l=>Math.floor((l+180)/360*n),Y=l=>{const r=l*Math.PI/180;return Math.floor((1-Math.asinh(Math.tan(r))/Math.PI)/2*n)};
fs.mkdirSync('data/tiles13',{recursive:true});const L=new Set();
for(const[,la,lo]of AREAS)for(let x=X(lo-.17);x<=X(lo+.17);x++)for(let y=Y(la+.12);y<=Y(la-.12);y++)L.add(x+'_'+y);
const q=[...L].filter(k=>!fs.existsSync(`data/tiles13/${k}.png`));
await Promise.all(Array.from({length:8},async()=>{while(q.length){const k=q.pop(),[x,y]=k.split('_');const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);if(!r.ok)throw Error(k+' '+r.status);fs.writeFileSync(`data/tiles13/${k}.png`,Buffer.from(await r.arrayBuffer()))}}));console.log('tiles',L.size);
