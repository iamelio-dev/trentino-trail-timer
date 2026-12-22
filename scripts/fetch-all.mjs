// Every hiking route relation in the province of Trento, plus huts/peaks/places (for names) and lakes
import fs from 'fs';
const A='area["ISO3166-2"="IT-TN"]->.t;',Q={
 routes:`[out:json][timeout:180];${A}relation["route"~"^(hiking|foot)$"](area.t);out geom;`,
 places:`[out:json][timeout:120];${A}(nwr["tourism"~"^(alpine_hut|wilderness_hut)$"]["name"](area.t);node["natural"~"^(peak|saddle)$"]["name"](area.t);node["mountain_pass"="yes"]["name"](area.t);node["place"~"^(town|village|hamlet|suburb|locality|isolated_dwelling)$"]["name"](area.t););out tags center;`,
 lakes:`[out:json][timeout:120];(way["natural"="water"]["name"](if:length()>450)(45.65,10.4,46.56,12.02);relation["natural"="water"]["name"](45.65,10.4,46.56,12.02););out geom;`};
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
for(const[k,q]of Object.entries(Q)){const f=`data/all/${k}.json`;if(fs.existsSync(f))continue;let d=15;for(let i=0;;i++){const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'terrain-prototype/0.1','Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)}).catch(e=>({status:e.message}));
 if(r.ok){const t=await r.text(),j=JSON.parse(t);if(j.remark)throw Error(j.remark);fs.writeFileSync(f,t);console.log(k,j.elements.length,(t.length/1e6).toFixed(1)+'MB');break}console.log(k,r.status);if(i>4)throw Error('gave up');await wait(d);d*=2}await wait(3)}
