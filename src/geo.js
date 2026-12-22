// Shared by the data build and the page, so both agree on which terrain a trail needs
export const CH=256,KY=111.2;
export function boxOf(pts){let a=99,b=-99,c=99,d=-99;for(const[y,x]of pts){a=Math.min(a,y);b=Math.max(b,y);c=Math.min(c,x);d=Math.max(d,x)}
 const la=(a+b)/2,lo=(c+d)/2,kx=111.32*Math.cos(la*Math.PI/180),ext=Math.max((b-a)*KY,(d-c)*kx),size=Math.max(16,ext*1.3+7);return{la,lo,kx,ext,size,level:size>40?1:0}}
export function blocks(B,M){const q=B.level?4:1,w=Math.ceil(M.w/q),h=Math.ceil(M.h/q),c=(v,m)=>Math.floor(Math.min(m-1,Math.max(0,v))/CH),dx=B.size/2/B.kx,dy=B.size/2/KY,x0=c(((B.lo-dx)*3600-M.W0)/q-1,w),x1=c(((B.lo+dx)*3600-M.W0)/q+2,w),y0=c((M.N0-(B.la+dy)*3600)/q-1,h),y1=c((M.N0-(B.la-dy)*3600)/q+2,h),o=[];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)o.push(`${B.level}_${x}_${y}`);return o}
