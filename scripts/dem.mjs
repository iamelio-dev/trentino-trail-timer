// Copernicus GLO-30 (open data on AWS): reads only the window each mountain needs -> data/tn/<id>.dem
import fs from 'fs';import {fromUrl} from 'geotiff';import {AREAS} from './areas.mjs';
const p=(n,w)=>String(n).padStart(w,'0');
await Promise.all(AREAS.map(async([id,la,lo])=>{const W0=Math.floor((lo-.16)*3600),W1=Math.ceil((lo+.16)*3600),N0=Math.ceil((la+.115)*3600),N1=Math.floor((la-.115)*3600),w=W1-W0,h=N0-N1,o=new Float32Array(w*h).fill(NaN);
 for(let a=Math.floor(N1/3600);a<=Math.floor((N0-1)/3600);a++)for(let b=Math.floor(W0/3600);b<=Math.floor((W1-1)/3600);b++){const t=`Copernicus_DSM_COG_10_N${p(a,2)}_00_E${p(b,3)}_00_DEM`,im=await(await fromUrl(`https://copernicus-dem-30m.s3.amazonaws.com/${t}/${t}.tif`)).getImage();
  if(im.getWidth()!==3600||im.getHeight()!==3600)throw Error('unexpected size '+t);
  // pixel (0,0) is centred on the tile's north-west corner
  const x0=Math.max(0,W0-b*3600),x1=Math.min(3600,W1-b*3600),y0=Math.max(0,(a+1)*3600-N0),y1=Math.min(3600,(a+1)*3600-N1),[d]=await im.readRasters({window:[x0,y0,x1,y1]});
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)o[(N0-(a+1)*3600+y)*w+(b*3600+x-W0)]=d[(y-y0)*(x1-x0)+x-x0]}
 const bad=o.reduce((s,v)=>s+(v>0&&v<4500?0:1),0);fs.writeFileSync(`data/tn/${id}.dem`,Buffer.from(o.buffer));fs.writeFileSync(`data/tn/${id}.dem.json`,JSON.stringify({W0,N0,w,h}));console.log(id,w,h,'bad',bad,'max',o.reduce((m,v)=>v>m?v:m,0)|0)}));
