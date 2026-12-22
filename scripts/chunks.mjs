// Cuts the province DEM into compressed 256x256 blocks: level 0 = 1", level 1 = 4" for very long trails
import fs from 'fs';import zlib from 'zlib';import {boxOf,blocks} from '../src/geo.js';
const M=JSON.parse(fs.readFileSync('data/all/dem.json')),bf=fs.readFileSync('data/all/dem.f32'),dem=new Float32Array(bf.buffer.slice(bf.byteOffset,bf.byteOffset+bf.length)),C=256;
const CL=JSON.parse(fs.readFileSync('data/all/clean.json')),need=new Set([...CL.picks,...CL.trails].flatMap(t=>blocks(boxOf(t.p),M)));
const out={},pack=(g,w,h,L)=>{let n=0;for(let cy=0;cy*C<h;cy++)for(let cx=0;cx*C<w;cx++){if(!L&&!need.has(`${L}_${cx}_${cy}`))continue;const b=Buffer.alloc(C*C*2),v=new Int32Array(C*C);for(let j=0;j<C;j++)for(let i=0;i<C;i++){v[j*C+i]=Math.round(g[Math.min(h-1,cy*C+j)*w+Math.min(w-1,cx*C+i)]);const l=i?v[j*C+i-1]:0,u=j?v[j*C+i-C]:0,q=i&&j?v[j*C+i-C-1]:0,d=v[j*C+i]-(i&&j?l+u-q:l+u),z=d<0?-2*d-1:2*d;b[j*C+i]=z&255;b[C*C+j*C+i]=z>>8}
  const z=zlib.deflateSync(b,{level:9});out[`${L}_${cx}_${cy}`]=z.toString('base64');n+=z.length}console.log('level',L,w,h,(n/1e6).toFixed(1)+'MB')};
pack(dem,M.w,M.h,0);const w=Math.ceil(M.w/4),h=Math.ceil(M.h/4),s=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)s[j*w+i]=dem[Math.min(M.h-1,j*4)*M.w+Math.min(M.w-1,i*4)];pack(s,w,h,1);
fs.writeFileSync('data/all/chunks.json',JSON.stringify(out));
