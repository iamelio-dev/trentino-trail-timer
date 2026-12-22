import fs from 'fs';import {AREAS} from './areas.mjs';
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
for(const[id,la,lo]of AREAS){const f=`data/tn/${id}.json`;if(fs.existsSync(f))continue;
 const b=(a,o)=>`${la-a},${lo-o},${la+a},${lo+o}`,q=`[out:json][timeout:60];(way["highway"~"^(path|footway|track|steps|via_ferrata|unclassified|service|residential|pedestrian|living_street|tertiary)$"](${b(.055,.08)}););out geom;(nwr["tourism"~"alpine_hut|wilderness_hut"](${b(.055,.08)});nwr["amenity"="parking"]["name"](${b(.055,.08)});node["natural"="peak"]["name"](${b(.055,.08)});node["place"]["name"](${b(.055,.08)}););out center;(way["natural"="water"](if:length()>500)(${b(.11,.16)});relation["natural"="water"](${b(.11,.16)}););out geom;`;
 let d=15;for(let i=0;;i++){const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'terrain-prototype/0.1','Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)}).catch(e=>({ok:false,status:e.message}));
  if(r.ok){const t=await r.text();const j=JSON.parse(t);if(j.remark)throw Error(j.remark);fs.writeFileSync(f,t);console.log(id,(t.length/1e6).toFixed(1)+'MB');break}
  console.log(id,r.status);if(i>3)throw Error('gave up on '+id);await wait(d);d*=2}
 await wait(4)}
