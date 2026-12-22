// OSM relations -> one clean, named, timed path per trail -> data/all/index.json
import fs from 'fs';
const L=f=>JSON.parse(fs.readFileSync('data/all/'+f)),R=L('routes.json').elements,M=L('dem.json'),bf=fs.readFileSync('data/all/dem.f32'),dem=new Float32Array(bf.buffer.slice(bf.byteOffset,bf.byteOffset+bf.length));
const elev=(la,lo)=>{const X=lo*3600-M.W0,Y=M.N0-la*3600,a=Math.floor(X),b=Math.floor(Y),u=X-a,v=Y-b;if(a<0||b<0||a+1>=M.w||b+1>=M.h)return NaN;const k=b*M.w+a;return(dem[k]*(1-u)+dem[k+1]*u)*(1-v)+(dem[k+M.w]*(1-u)+dem[k+M.w+1]*u)*v};
const KX=111.32*Math.cos(46.1*Math.PI/180),KY=111.2,d=(a,b)=>Math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX),len=p=>{let s=0;for(let i=1;i<p.length;i++)s+=d(p[i-1],p[i]);return s},same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const why={};const drop=k=>{why[k]=(why[k]||0)+1;return null};
function chain(ways){ // members already in walking order?
 const w=ways.map(x=>x.slice());if(w.length===1)return w[0];let p=null;
 for(const first of[w[0],w[0].slice().reverse()]){p=first.slice();let ok=true;for(let i=1;i<w.length;i++){const e=p.at(-1),a=w[i];if(d(e,a[0])<.03)p.push(...a);else if(d(e,a.at(-1))<.03)p.push(...a.slice().reverse());else{ok=false;break}}if(ok)return p}return null}
function longest(ways){const N=new Map(),k=p=>p[0]+','+p[1],get=p=>{const q=k(p);let v=N.get(q);if(!v)N.set(q,v={p,e:new Map()});return v},link=(a,b)=>{if(a!==b){const m=d(a.p,b.p);a.e.set(b,m);b.e.set(a,m)}};
 for(const w of ways)for(let i=1;i<w.length;i++)link(get(w[i-1]),get(w[i]));
 const comps=()=>{const s=new Set(),o=[];for(const n of N.values()){if(s.has(n))continue;const c=[n];s.add(n);for(let i=0;i<c.length;i++)for(const m of c[i].e.keys())if(!s.has(m)){s.add(m);c.push(m)}o.push(c)}return o.sort((a,b)=>b.length-a.length)};
 let C=comps();for(let g=0;g<40&&C.length>1;g++){let best=[.25];for(const c of C.slice(1)){const E=c.filter(n=>n.e.size<2);for(const a of E.length?E:c)for(const b of C[0]){const m=d(a.p,b.p);if(m<best[0])best=[m,a,b]}}if(!best[1])break;link(best[1],best[2]);C=comps()}
 const c=C[0],dij=(s,used)=>{const D=new Map([[s,0]]),P=new Map(),H=[[0,s]];while(H.length){let q=0;const r=H[0],l=H.pop();if(H.length){H[0]=l;for(;;){let i=2*q+1;if(i>=H.length)break;if(i+1<H.length&&H[i+1][0]<H[i][0])i++;if(H[q][0]<=H[i][0])break;[H[i],H[q]]=[H[q],H[i]];q=i}}
   const[g,n]=r;if(g>D.get(n))continue;for(const[m,w]of n.e){const z=g+w*(used?.has(k(n.p)+k(m.p))?12:1);if(z<(D.get(m)??1e9)){D.set(m,z);P.set(m,n);H.push([z,m]);let i=H.length-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}}}}return[D,P]},walk=(P,s,t)=>{const o=[t];while(o.at(-1)!==s)o.push(P.get(o.at(-1)));return o.reverse()};
 let ends=c.filter(n=>n.e.size===1);if(ends.length>1){let b=[-1];for(const s of ends.slice(0,14)){const[D,P]=dij(s);for(const t of ends)if(D.get(t)>b[0])b=[D.get(t),s,t,P]}return walk(b[3],b[1],b[2]).map(n=>n.p)}
 const s=ends[0]||c[0],[D,P]=dij(s);let t=s;for(const n of c)if(D.get(n)>D.get(t))t=n;const go=walk(P,s,t),used=new Set();for(let i=1;i<go.length;i++){used.add(k(go[i-1].p)+k(go[i].p));used.add(k(go[i].p)+k(go[i-1].p))}
 if(ends[0])return go.map(n=>n.p);const[,P2]=dij(t,used);return[...go,...walk(P2,t,s).slice(1)].map(n=>n.p)}
const mins=s=>{const m=/^(\d+):(\d\d)(?::\d\d)?$/.exec(s||'');return m?m[1]*60+ +m[2]:0};
function profile(p,w=6){const km=len(p),n=Math.max(2,Math.round(km/.02)),e=[];let i=1,c=0,g=d(p[0],p[1]);for(let q=0;q<=n;q++){const s=km*q/n;while(c+g<s&&i<p.length-1){c+=g;i++;g=d(p[i-1],p[i])}const t=g?Math.min(1,(s-c)/g):0;e.push(elev(p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t))}
 const o=e.map((_,i)=>{let s=0,c=0;for(let j=Math.max(0,i-w);j<=Math.min(n,i+w);j++){s+=e[j];c++}return s/c});let up=0,dn=0,r=o[0];for(const h of o)if(Math.abs(h-r)>=8){h>r?up+=h-r:dn+=r-h;r=h}return{km,e:o,up,dn}}
const din=(km,up,dn)=>{const h=km/4,v=up/300+dn/500;return(Math.max(h,v)+Math.min(h,v)/2)*60};
// names worth searching: what the trail passes
const G={},cell=(a,b)=>Math.floor(a*50)+'_'+Math.floor(b*50),towns=[];
for(const e of L('places.json').elements){const t=e.tags,c=e.center??e;if(!c.lat)continue;const kind=t.tourism?'hut':t.place?(/town|village|hamlet|suburb/.test(t.place)?'place':null):t.natural==='peak'?'peak':'pass';if(!kind)continue;const o={n:t.name,p:[c.lat,c.lon],r:{hut:.15,peak:.12,pass:.1,place:.35}[kind]};if(/town|village/.test(t.place||''))towns.push(o);(G[cell(...o.p)]??=[]).push(o)}
const lakesRaw=L('lakes.json').elements;for(const e of lakesRaw){if(/river|stream|canal/.test(e.tags.water||''))continue;const g=e.type==='way'?e.geometry:e.members.filter(m=>m.role==='outer'&&m.geometry).flatMap(m=>m.geometry);for(let i=0;i<g.length;i+=4)(G[cell(g[i].lat,g[i].lon)]??=[]).push({n:e.tags.name,p:[g[i].lat,g[i].lon],r:.12})}
const out=[],cmp=[];
for(const r of R){const t=r.tags;if(/duplicat/i.test(t.fixme||''))drop('marked duplicate');else{
 let ms=r.members.filter(m=>m.type==='way'&&m.geometry?.length>1);const main=ms.filter(m=>!/alternative|excursion|approach|connection|alt_name/.test(m.role));if(main.length)ms=main;if(!ms.length){drop('no path mapped');continue}
 const ways=ms.map(m=>m.geometry.map(g=>[g.lat,g.lon]));const tot=ways.reduce((s,w)=>s+len(w),0);let p=chain(ways)||longest(ways);p=p.filter((q,i)=>!i||!same(q,p[i-1]));if(p.length<2||len(p)<.15){drop('shorter than 150 m');continue}
 if(p.some(q=>isNaN(elev(...q)))){drop('leaves the Trentino map');continue}
 if(!t.name&&!t.ref&&!(t.from&&t.to)){drop('no name or number');continue}
 let P=profile(p);const loop=d(p[0],p.at(-1))<.06&&P.km>.5,asc=parseFloat(t.ascent),des=parseFloat(t.descent)||0;
 const flip=loop?false:!isNaN(asc)&&Math.abs(asc-des)>30?(asc-des>0)!==(P.up-P.dn>0):!t.from&&P.dn>P.up;if(flip){p.reverse();P=profile(p)}
 const D=parseFloat((t.distance||'').replace(',','.')),off=mins(t['duration:forward']||(!t['duration:backward']&&t.duration)),est=din(P.km,P.up,P.dn),fits=D?Math.abs(P.km-D)/D<.2:len(p)/tot>.9;
 const good=off>4&&fits&&off/est>.45&&off/est<2.2;if(good)cmp.push(off/est);
 const pass=new Map();for(let i=0;i<p.length;i++){const[a,b]=p[i];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(const o of G[cell(a+x*.02,b+y*.02)]||[])if(!pass.has(o.n)&&d(o.p,p[i])<o.r)pass.set(o.n,i)}
 const mid=p[p.length>>1],near=towns.reduce((o,w)=>{const m=d(w.p,mid);return m<o.m?{n:w.n,m}:o},{m:99}).n;
 out.push({id:r.id,t,p,P,loop,off:good?off:0,est,near,pass:[...pass.keys()],cover:len(p)/tot})}}
cmp.sort((a,b)=>a-b);const K=cmp[cmp.length>>1];
// drop copies of the same path
const seen=new Map(),kept=[];for(const o of out.sort((a,b)=>(b.off>0)-(a.off>0)||!!b.t.name-!!a.t.name)){const e=[o.p[0],o.p.at(-1)].map(q=>q.map(v=>v.toFixed(3)).join()).sort().join('|')+'|'+o.P.km.toFixed(1)+'|'+(o.t.ref||'');if(seen.has(e)){drop('same path twice');continue}seen.set(e,1);kept.push(o)}
const passing=p=>{const s=new Map();for(const[a,b]of p)for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(const o of G[cell(a+x*.02,b+y*.02)]||[])if(!s.has(o.n)&&d(o.p,[a,b])<o.r)s.set(o.n,1);return[...s.keys()]};
const picks=JSON.parse(fs.readFileSync('data/tn/routes-out.json')).map(o=>{const P=profile(o.pts,o.id==='garda'?19:6);return{id:o.id,pick:[o.area,o.name,o.about],tags:{},p:o.pts,km:P.km,up:P.up,dn:P.dn,e:P.e,loop:o.loop,off:0,min:din(P.km,P.up,P.dn)*K,near:'',pass:passing(o.pts)}});
fs.writeFileSync('data/all/clean.json',JSON.stringify({K,picks,trails:kept.map(o=>({id:o.id,tags:{name:o.t.name,ref:o.t.ref,from:o.t.from,to:o.t.to,via:o.t.via,cai:o.t.cai_scale,op:o.t.operator},p:o.p,km:o.P.km,up:o.P.up,dn:o.P.dn,e:o.P.e,loop:o.loop,off:o.off,min:o.off||o.est*K,near:o.near,pass:o.pass}))}));
const q=(a,f)=>a[Math.floor(a.length*f)].toFixed(2);console.log('kept',kept.length,'of',R.length,why);console.log('official times used',kept.filter(o=>o.off).length,'| official/estimate p10 p50 p90',q(cmp,.1),q(cmp,.5),q(cmp,.9));
const cov=kept.map(o=>o.cover).sort((a,b)=>a-b);console.log('path covers mapped length p5 p10 p50',q(cov,.05),q(cov,.1),q(cov,.5));const km=kept.map(o=>o.P.km).sort((a,b)=>a-b);console.log('km p5 p50 p95 max',q(km,.05),q(km,.5),q(km,.95),km.at(-1).toFixed(0));
const Dd=kept.filter(o=>parseFloat(o.t.distance)).map(o=>o.P.km/parseFloat(o.t.distance)).sort((a,b)=>a-b);console.log('my km / tagged km p5 p50 p95',q(Dd,.05),q(Dd,.5),q(Dd,.95));const c={};for(const o of kept)c[o.t.cai_scale||'-']=(c[o.t.cai_scale||'-']||0)+1;console.log(c);
for(const n of['318','701','584','O318','E318'])for(const o of kept.filter(o=>o.t.ref===n))console.log(n,o.t.name||'',o.t.from,'>',o.t.to,o.P.km.toFixed(1),'+'+(o.P.up|0),o.off,o.est|0,o.near,o.pass.slice(0,6).join(', '));
