// Copernicus DEM + OSM + routes -> data/scene.json: one packed relief, its lakes and one timed hike per mountain
import fs from 'fs';import zlib from 'zlib';
const SIZE=16,G=640,R=JSON.parse(fs.readFileSync('data/tn/routes-out.json'));
const out=[];
for(const r of R){const las=r.pts.map(p=>p[0]),los=r.pts.map(p=>p[1]),mid=a=>(Math.min(...a)+Math.max(...a))/2,LAT=mid(las),LON=mid(los),KX=111.32*Math.cos(LAT*Math.PI/180),KY=111.2;
 const xy=p=>[((p.lon??p[1])-LON)*KX,-((p.lat??p[0])-LAT)*KY];
 const M0=JSON.parse(fs.readFileSync(`data/tn/${r.id}.dem.json`)),bf=fs.readFileSync(`data/tn/${r.id}.dem`),dem=new Float32Array(bf.buffer.slice(bf.byteOffset,bf.byteOffset+bf.length));
 const elev=(x,z)=>{const X=(x/KX+LON)*3600-M0.W0,Y=M0.N0-(LAT-z/KY)*3600,a=Math.floor(X),b=Math.floor(Y),u=X-a,v=Y-b;if(a<0||b<0||a+1>=M0.w||b+1>=M0.h)return NaN;const k=b*M0.w+a;return(dem[k]*(1-u)+dem[k+1]*u)*(1-v)+(dem[k+M0.w]*(1-u)+dem[k+M0.w+1]*u)*v};
 const at=i=>(i/(G-1)-.5)*SIZE,H=new Float32Array(G*G);for(let j=0;j<G;j++)for(let i=0;i<G;i++)H[j*G+i]=elev(at(i),at(j));
 // lakes
 const E=JSON.parse(fs.readFileSync(`data/tn/${r.id}.json`)).elements,lakes=[],eq=(a,b)=>a.lat===b.lat&&a.lon===b.lon;
 const rings=ws=>{const L=ws.filter(w=>w.geometry).map(w=>w.geometry.slice()),o=[];while(L.length){const q=L.pop();while(!eq(q[0],q.at(-1))){const e=q.at(-1),k=L.findIndex(w=>eq(w[0],e)||eq(w.at(-1),e));if(k<0)break;const w=L.splice(k,1)[0];if(!eq(w[0],e))w.reverse();q.push(...w.slice(1))}if(eq(q[0],q.at(-1)))o.push(q)}return o};
 const area=a=>Math.abs(a.reduce((s,p,i)=>{const q=a[(i+1)%a.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
 const thin=g=>{const a=g.map(xy),o=[a[0]];for(const p of a)if(Math.hypot(p[0]-o.at(-1)[0],p[1]-o.at(-1)[1])>.008)o.push(p);return o.map(p=>p.map(v=>+v.toFixed(3)))};
 for(const e of E){const t=e.tags||{};if(t.natural!=='water'||/^Alveo|^Fraglia/.test(t.name||'')||/river|stream|canal|wastewater/.test(t.water||''))continue;
  const O=(e.type==='way'?[e.geometry]:rings(e.members.filter(m=>m.role==='outer'))).map(thin),I=e.type==='way'?[]:rings(e.members.filter(m=>m.role==='inner')).map(thin).filter(a=>a.length>4&&area(a)>.0005);
  for(const o of O){if(o.length<5||area(o)<(t.name?.004:.02))continue;const near=o.filter(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))<7.8);if(!near.length)continue;
   const lv=near.map(p=>elev(...p)).sort((a,b)=>a-b);if(lv[lv.length*.9|0]-lv[lv.length*.1|0]>45&&area(o)<1){console.log('  skip sloping water',t.name);continue}
   const level=lv[lv.length*.3|0],holes=O.length===1?I:[];
   for(let j=0;j<G;j++){const z=at(j),xs=[];for(const g of[o,...holes])for(let i=0;i<g.length;i++){const a=g[i],b=g[(i+1)%g.length];if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(z-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((a,b)=>a-b);
    for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((xs[k]/SIZE+.5)*(G-1)));i<=Math.min(G-1,(xs[k+1]/SIZE+.5)*(G-1));i++)H[j*G+i]=level-6}
   lakes.push({name:t.name||'',level:Math.round(level),outer:o,holes})}}
 // trail, resampled every 15 m
 const pts=r.pts.map(xy),cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const km=cum.at(-1),M=Math.round(km/.015),P=[];let q=1;for(let i=0;i<=M;i++){const s=km*i/M;while(q<cum.length-1&&cum[q]<s)q++;const t=(s-cum[q-1])/((cum[q]-cum[q-1])||1);P.push([0,1].map(a=>pts[q-1][a]+(pts[q][a]-pts[q-1][a])*t))}
 // average altitude over ~200 m of path so data noise doesn't count as climbing
 const raw=P.map(p=>elev(...p)),w=r.id==='garda'?25:7,el=raw.map((_,i)=>{let s=0,c=0;for(let j=Math.max(0,i-w);j<=Math.min(M,i+w);j++){s+=raw[j];c++}return s/c});
 let up=0,down=0,ref=el[0];const U=[0],D=[0];for(let i=1;i<=M;i++){const d=el[i]-ref;if(Math.abs(d)>=8){d>0?up+=d:down-=d;ref=el[i]}U.push(up);D.push(down)}
 // 4 km/h flat, 300 m/h up, 500 m/h down; the larger plus half the smaller (DIN 33466)
 const h=km/4,v=up/300+down/500,min=(Math.max(h,v)+Math.min(h,v)/2)*60,wh=h>v?1:.5,wv=h>v?.5:1;let acc=0;const T=[0];for(let i=1;i<=M;i++){acc+=km/M/4*wh+((U[i]-U[i-1])/300+(D[i]-D[i-1])/500)*wv;T.push(acc)}
 let lo=1e9,hi=0;for(const x of H){if(!(x>0))throw Error('hole in elevation '+r.id);lo=Math.min(lo,x);hi=Math.max(hi,x)}
 const b=Buffer.alloc(G*G*2);for(let j=0;j<G;j++){let p=0;for(let i=0;i<G;i++){const v=Math.round((H[j*G+i]-lo)*2),d=(v-p)&65535;p=v;b[j*G+i]=d&255;b[G*G+j*G+i]=d>>8}}
 const z=zlib.deflateSync(b,{level:9});
 console.log(`${r.id.padEnd(11)}${km.toFixed(1)}km +${up|0} -${down|0} ${min|0}min alt ${Math.min(...el)|0}-${Math.max(...el)|0} | relief ${lo|0}-${hi|0} ${(z.length/1e6).toFixed(2)}MB | lakes ${lakes.map(l=>(l.name||'?')+'@'+l.level).join(', ')}`);
 out.push({id:r.id,area:r.area,name:r.name,about:r.about,loop:r.loop,km:+km.toFixed(2),up:Math.round(up),down:Math.round(down),min:Math.round(min),p:P.map(p=>p.map(v=>+v.toFixed(4))),e:el.map(Math.round),t:T.map(m=>+(m/acc).toFixed(5)),lo,hi,lakes,h:z.toString('base64')})}
fs.writeFileSync('data/scene.json',JSON.stringify({size:SIZE,grid:G,trails:out}));console.log((fs.statSync('data/scene.json').size/1e6).toFixed(1)+' MB');
