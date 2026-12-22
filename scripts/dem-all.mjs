// Copernicus GLO-30 for the whole province in one grid (1 arc-second) -> data/all/dem.f32
import fs from 'fs';import {fromUrl} from 'geotiff';
const W0=Math.round(10.33*3600),W1=Math.round(12.09*3600),N0=Math.round(46.62*3600),N1=Math.round(45.59*3600),w=W1-W0,h=N0-N1,o=new Float32Array(w*h).fill(NaN),p=(n,k)=>String(n).padStart(k,'0');
const J=[];for(const a of[45,46])for(const b of[10,11,12])J.push([a,b]);
await Promise.all(J.map(async([a,b])=>{const t=`Copernicus_DSM_COG_10_N${p(a,2)}_00_E${p(b,3)}_00_DEM`,im=await(await fromUrl(`https://copernicus-dem-30m.s3.amazonaws.com/${t}/${t}.tif`)).getImage();if(im.getWidth()!==3600)throw Error('size');
 const x0=Math.max(0,W0-b*3600),x1=Math.min(3600,W1-b*3600),y0=Math.max(0,(a+1)*3600-N0),y1=Math.min(3600,(a+1)*3600-N1),[d]=await im.readRasters({window:[x0,y0,x1,y1]});
 for(let y=y0;y<y1;y++)o.set(d.subarray((y-y0)*(x1-x0),(y-y0+1)*(x1-x0)),(N0-(a+1)*3600+y)*w+b*3600+x0-W0)}));
let bad=0,lo=1e9,hi=0;for(const v of o){if(!(v>-10&&v<4500))bad++;else{if(v<lo)lo=v;if(v>hi)hi=v}}
fs.writeFileSync('data/all/dem.f32',Buffer.from(o.buffer));fs.writeFileSync('data/all/dem.json',JSON.stringify({W0,N0,w,h}));console.log('dem',w,h,'bad',bad,lo,hi);
