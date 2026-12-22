// Routes each hike through its huts on the OSM path network -> data/tn/routes-out.json
import fs from 'fs';
const HIKES=[
['brenta','Dolomiti di Brenta','Tuckett and Brentei loop','From Vallesinella to the two huts under the great walls, and back.',[[46.2065,10.8515,'Vallesinella'],[46.1998,10.8581,'Casinei'],[46.1920,10.8821,'Tuckett'],[46.1752,10.8760,'Brentei'],[46.1998,10.8581,'Casinei'],[46.2065,10.8515,'Vallesinella']]],
['catinaccio','Catinaccio','Lago di Antermoia','From Gardeccia past the Vajolet towers and over Passo Principe to the lake.',[[46.4472,11.6401,'Gardeccia'],[46.4586,11.6327,'Vajolet'],[46.4740,11.6388,'Passo Principe'],[46.4786,11.6610,'Antermoia lake']]],
['pale','Pale di San Martino','Rifugio Rosetta','From San Martino di Castrozza up to the edge of the stone plateau.',[[46.2623,11.8028,'San Martino'],[46.2674,11.8390,'Rosetta']]],
['asta','Lagorai',"Cima d'Asta hut",'From Malga Sorgazza to Rifugio Brentari and its lake.',[[46.1337,11.5989,'Sorgazza'],[46.1703,11.6044,'Brentari']]],
['garda','Alto Garda','Sentiero del Ponale','From Riva del Garda along the cliffs to Pregasina.',[[45.8815,10.8385,'Riva south'],[45.8517,10.8247,'Pregasina']]],
['adamello','Adamello','Rifugio Mandrone','From the end of Val Genova up to the hut facing the glaciers.',[[46.1976,10.5967,'Bedole'],[46.2026,10.5712,'Mandrone']]]];
const out=[];
for(const[id,area,name,about,via]of HIKES){const la0=via[0][0],K=111.32*Math.cos(la0*Math.PI/180),d=(a,b)=>Math.hypot((a.lat-b.lat)*111.2,(a.lon-b.lon)*K);
 const N=new Map(),key=p=>p.lat.toFixed(7)+','+p.lon.toFixed(7),get=p=>{const k=key(p);let v=N.get(k);if(!v)N.set(k,v={p,e:[]});return v};
 for(const w of JSON.parse(fs.readFileSync(`data/tn/${id}.json`)).elements){const t=w.tags||{};if(w.type!=='way'||!t.highway||!w.geometry)continue;
  if(t.highway==='via_ferrata'||t.via_ferrata_scale||/demanding_alpine|difficult_alpine/.test(t.sac_scale||'')||t.foot==='no'||(/^(no|private)$/.test(t.access||'')&&!/yes|designated|permissive/.test(t.foot||'')))continue;
  const c=/path|footway|steps|pedestrian/.test(t.highway)?(t.ref||t.sac_scale?1:1.15):t.highway==='track'?1.25:t.highway==='tertiary'?3:1.9;
  for(let i=1;i<w.geometry.length;i++){const a=get(w.geometry[i-1]),b=get(w.geometry[i]),m=d(a.p,b.p);a.e.push([b,m*c,t]);b.e.push([a,m*c,t])}}
 // use the connected network that passes closest to all the stops
 const seen=new Set();let best=[],score=1e9;for(const n of N.values()){if(seen.has(n))continue;const c=[n];seen.add(n);for(let i=0;i<c.length;i++)for(const[m]of c[i].e)if(!seen.has(m)){seen.add(m);c.push(m)}if(c.length<200)continue;const q=via.reduce((t,v)=>{let m=9;for(const n of c)m=Math.min(m,d(n.p,{lat:v[0],lon:v[1]}));return t+m},0);if(q<score){score=q;best=c}}
 const snap=v=>best.reduce((o,n)=>{const m=d(n.p,{lat:v[0],lon:v[1]});return m<o.m?{n,m}:o},{m:9});
 const S=via.map(snap);console.log('\n'+id,'snap m',S.map((s,i)=>via[i][2]+' '+(s.m*1000|0)).join(', '));
 let pts=[S[0].n.p];const use={};
 for(let i=1;i<S.length;i++){const D=new Map([[S[i-1].n,0]]),P=new Map(),H=[[0,S[i-1].n]];
  const push=x=>{H.push(x);let k=H.length-1;while(k){const p=k-1>>1;if(H[p][0]<=H[k][0])break;[H[p],H[k]]=[H[k],H[p]];k=p}},pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[k][0]<=H[c][0])break;[H[c],H[k]]=[H[k],H[c]];k=c}}return r};
  while(H.length){const[g,n]=pop();if(n===S[i].n)break;if(g>D.get(n))continue;for(const[m,w,t]of n.e){const q=g+w;if(q<(D.get(m)??1e9)){D.set(m,q);P.set(m,[n,t]);push([q,m])}}}
  const seg=[];for(let n=S[i].n;n!==S[i-1].n;){const[p,t]=P.get(n);const k=`${t.highway}/${t.ref||t.name||'-'}/${t.sac_scale||'-'}`;use[k]=(use[k]||0)+d(p.p,n.p);seg.unshift(n.p);n=p}pts.push(...seg)}
 let km=0;for(let i=1;i<pts.length;i++)km+=d(pts[i-1],pts[i]);console.log(km.toFixed(1)+' km',Object.entries(use).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>k+' '+v.toFixed(1)).join(' | '));
 out.push({id,area,name,about,loop:id==='brenta',stops:via.map(v=>v[2]),pts:pts.map(p=>[p.lat,p.lon])})}
fs.writeFileSync('data/tn/routes-out.json',JSON.stringify(out));
