import fs from 'fs';
export const load=f=>JSON.parse(fs.readFileSync('data/'+f)).elements;
export const key=p=>p.lat.toFixed(6)+','+p.lon.toFixed(6);
export const dist=(a,b)=>Math.hypot((a.lat-b.lat)*111200,(a.lon-b.lon)*111320*Math.cos(39.027*Math.PI/180));
export function graph(ways){const N=new Map();const add=p=>{const k=key(p);if(!N.has(k))N.set(k,{p,e:new Map()});return k};
 for(const w of ways)for(let i=1;i<w.geometry.length;i++){const a=add(w.geometry[i-1]),b=add(w.geometry[i]);if(a===b)continue;const d=dist(w.geometry[i-1],w.geometry[i]);N.get(a).e.set(b,d);N.get(b).e.set(a,d)}return N}
export function comps(N){const s=new Set(),o=[];for(const k of N.keys()){if(s.has(k))continue;const c=[],q=[k];s.add(k);while(q.length){const x=q.pop();c.push(x);for(const y of N.get(x).e.keys())if(!s.has(y)){s.add(y);q.push(y)}}o.push(c)}return o.sort((a,b)=>b.length-a.length)}
