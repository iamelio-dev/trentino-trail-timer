// Trail index and terrain blocks: read from the page itself in the single-file build, otherwise fetched piece by piece
import {CH,KY,boxOf} from './geo.js';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const emb=document.getElementById('data'),E=emb&&JSON.parse(emb.textContent);emb?.remove();
const bytes=b=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(b);const s=atob(b),o=new Uint8Array(s.length);for(let i=0;i<o.length;i++)o[i]=s.charCodeAt(i);return o};
export const unzip=async b=>new Uint8Array(await new Response(new Blob([typeof b==='string'?bytes(b):b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r},store=new Map();
export const D=E?E.index:await(await get('data/index.json')).json();
// unpacked one at a time with a breath in between, so a burst of blocks never holds up a frame
let line=Promise.resolve();const turnFor=f=>line=line.then(()=>new Promise(r=>setTimeout(r))).then(f,f);
export const block=k=>{if(!store.has(k)){const q=(async()=>{const raw=E?E.blocks[k]:await(await get(`data/t/${k}.bin`)).arrayBuffer(),b=k[0]==='1'?await unzip(raw):await turnFor(()=>unzip(raw)),o=new Float32Array(CH*CH);
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const n=j*CH+i,z=b[n]|b[CH*CH+n]<<8,d=z&1?-(z+1)/2:z/2,l=i?o[n-1]:0,u=j?o[n-CH]:0;o[n]=d+(i&&j?l+u-o[n-CH-1]:l+u)}return o})();store.set(k,q);q.catch(()=>store.delete(k))}return store.get(k)};
const nums=b=>{const a=bytes(b),o=[];let v=0,m=1,p=0;for(const c of a){v+=(c&127)*m;if(c&128)m*=128;else{p+=v&1?-(v+1)/2:v/2;o.push(p);v=0;m=1}}return o};
// one flat coordinate system for the whole region: 1 unit = 1 km, x east, z south
export const M=D.M,LA=M.N0/3600-M.h/7200,LO=M.W0/3600+M.w/7200,KX=111.32*Math.cos(LA*Math.PI/180);
export const xy=(la,lo)=>[(lo-LO)*KX,-(la-LA)*KY],colX=c=>((M.W0+c)/3600-LO)*KX,rowZ=r=>-((M.N0-r)/3600-LA)*KY,col=x=>(x/KX+LO)*3600-M.W0,row=z=>M.N0-(LA-z/KY)*3600;
const ring=(y,x)=>{const X=nums(x);return nums(y).map((v,i)=>xy(v/1e5,X[i]/1e5))};
export const lines=D.trails.map(t=>ring(t.y,t.z));
export const lakes=D.lakes.map(([level,...R])=>{const r=R.map(q=>ring(...q)),b=[1e9,-1e9,1e9,-1e9];for(const[x,z]of r[0]){b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x);b[2]=Math.min(b[2],z);b[3]=Math.max(b[3],z)}return{level:level/1000,rings:r,b}});
// presses lakes into a height grid whose cell (i,j) sits at column c0+i*s, row r0+j*s
export function flatten(o,w,h,c0,r0,s,drop){const x0=colX(c0),x1=colX(c0+w*s),z0=rowZ(r0),z1=rowZ(r0+h*s);for(const l of lakes){const b=l.b;if(b[1]<x0||b[0]>x1||b[3]<z0||b[2]>z1)continue;
 for(let j=Math.max(0,Math.floor((row(b[2])-r0)/s));j<=Math.min(h-1,(row(b[3])-r0)/s+1);j++){const z=rowZ(r0+j*s),xs=[];for(const g of l.rings)for(let i=0;i<g.length;i++){const a=g[i],c=g[(i+1)%g.length];if((a[1]>z)!==(c[1]>z))xs.push(a[0]+(z-a[1])/(c[1]-a[1])*(c[0]-a[0]))}xs.sort((a,b)=>a-b);
  for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((col(xs[k])-c0)/s));i<=Math.min(w-1,(col(xs[k+1])-c0)/s);i++)o[j*w+i]=l.level-drop}}}
// a trail as an evenly spaced path, with altitude and share of walking time at every step
export function path(i){const t=D.trails[i],p=lines[i],c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 const km=c.at(-1),n=Math.max(8,Math.round(km/Math.max(.015,km/3000))),e=nums(t.e),B=boxOf(p.map(([x,z])=>[LA-z/KY,x/KX+LO])),R={...t,p:[],e:[],t:[0],ext:B.ext,sc:B.size/16};let g=1;
 for(let i=0;i<=n;i++){const d=km*i/n;while(g<c.length-1&&c[g]<d)g++;const f=clamp((d-c[g-1])/((c[g]-c[g-1])||1),0,1);R.p.push([mix(p[g-1][0],p[g][0],f),mix(p[g-1][1],p[g][1],f)]);const x=i/n*(e.length-1),a=Math.min(x|0,e.length-2);R.e.push(mix(e[a],e[a+1],x-a))}
 let acc=0;for(let i=1;i<=n;i++){const h=R.e[i]-R.e[i-1];acc+=t.k/n/4+(h>0?h/300:-h/500)*.7;R.t.push(acc)}R.t=R.t.map(v=>v/acc);return R}
