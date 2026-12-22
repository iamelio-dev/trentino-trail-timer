// The region as one continuous relief: a light overview everywhere, full detail near where you look
import * as T from 'three';
import {CH} from './geo.js';
import {D,M,KX,clamp,mix,block,unzip,colX,rowZ,col,row,lakes,lines,flatten} from './data.js';
export const small=Math.min(innerWidth,innerHeight)<600||innerWidth<800,S=new T.Scene();S.background=new T.Color(0);S.fog=new T.Fog(0,100,400);
const w1=Math.ceil(M.w/4),h1=Math.ceil(M.h/4),NX=Math.ceil(M.w/CH),NY=Math.ceil(M.h/CH),have=new Set(D.have);
// overview heights, one sample every ~100 m
const g1=new Float32Array(w1*h1);
{const jobs=[];for(let y=0;y*CH<h1;y++)for(let x=0;x*CH<w1;x++)jobs.push(block(`1_${x}_${y}`).then(b=>{for(let j=0;j<CH&&y*CH+j<h1;j++)for(let i=0;i<CH&&x*CH+i<w1;i++)g1[(y*CH+j)*w1+x*CH+i]=b[j*CH+i]/1000}));await Promise.all(jobs)}
const blur=r=>{const t=new Float32Array(w1*h1),o=new Float32Array(w1*h1);for(let j=0;j<h1;j++){let s=0;const a=i=>g1[j*w1+clamp(i,0,w1-1)];for(let i=-r;i<=r;i++)s+=a(i);for(let i=0;i<w1;i++){t[j*w1+i]=s/(2*r+1);s+=a(i+r+1)-a(i-r)}}
 for(let i=0;i<w1;i++){let s=0;const a=j=>t[clamp(j,0,h1-1)*w1+i];for(let j=-r;j<=r;j++)s+=a(j);for(let j=0;j<h1;j++){o[j*w1+i]=s/(2*r+1);s+=a(j+r+1)-a(j-r)}}return o};
const b1=blur(2),b2=blur(7);flatten(g1,w1,h1,0,0,4,.02);
const bil=(g,c,r)=>{c=clamp(c/4,0,w1-1.001);r=clamp(r/4,0,h1-1.001);const i=c|0,j=r|0,u=c-i,v=r-j,k=j*w1+i;return mix(mix(g[k],g[k+1],u),mix(g[k+w1],g[k+w1+1],u),v)};

// materials: matte black, fine printed layers up close, dissolving into black away from the view and outside the province
const mb=await unzip(D.mask.d),mask=new T.DataTexture(mb,D.mask.w,D.mask.h,T.RedFormat);mask.magFilter=mask.minFilter=T.LinearFilter;mask.unpackAlignment=1;mask.needsUpdate=true;
export const uni={uC:{value:new T.Vector2()},uF:{value:new T.Vector2(80,130)},uM:{value:1},uDark:{value:1},uMask:{value:mask},uA:{value:new T.Vector2(colX(-8),rowZ(-8))},uB:{value:new T.Vector2(D.mask.w*16/3600*KX,rowZ(D.mask.h*16)-rowZ(0))}};
const HEAD='varying vec2 vP;uniform vec2 uC,uF,uA,uB;uniform float uM;uniform sampler2D uMask;float seen(){return(1.-smoothstep(uF.x,uF.y,length(vP-uC)))*mix(1.,texture2D(uMask,(vP-uA)/uB).r,uM);}\n';
const FADE='outgoingLight*=seen();\n#include <opaque_fragment>';
// overview shading (slope and hollows) baked at ~100 m, so the overview mesh itself can stay light
const bake=new Uint8Array(w1*h1*4);{const cx=(colX(4)-colX(0))*2,cz=(rowZ(4)-rowZ(0))*2;for(let j=0;j<h1;j++)for(let i=0;i<w1;i++){const k=j*w1+i,h=g1[k],dx=(g1[j*w1+Math.min(i+1,w1-1)]-g1[j*w1+Math.max(i-1,0)])/cx,dz=(g1[Math.min(j+1,h1-1)*w1+i]-g1[Math.max(j-1,0)*w1+i])/cz,l=Math.hypot(dx,1,dz);
 bake[k*4]=(-dx/l*.5+.5)*255;bake[k*4+1]=(-dz/l*.5+.5)*255;bake[k*4+2]=clamp(1-(b1[k]-h)*2.2-(b2[k]-h)*.9,.35,1.4)/1.4*255;bake[k*4+3]=255}}
const bt=new T.DataTexture(bake,w1,h1);bt.magFilter=T.LinearFilter;bt.minFilter=T.LinearMipmapLinearFilter;bt.generateMipmaps=true;bt.anisotropy=4;bt.needsUpdate=true;
const bu={uBake:{value:bt},uE:{value:new T.Vector2(colX(-2),rowZ(-2))},uG:{value:new T.Vector2(colX(w1*4)-colX(0),rowZ(h1*4)-rowZ(0))}};
const makeRock=(far,mixer)=>{const rock=new T.MeshStandardMaterial({color:0x2e2d2e,roughness:.88,side:T.DoubleSide});rock.customProgramCacheKey=()=>'rock'+far;
rock.onBeforeCompile=s=>{Object.assign(s.uniforms,uni,bu,{uMix:mixer||{value:1}});s.vertexShader='attribute float ao;'+(far?'':'attribute float y0;uniform float uMix;')+'varying float vAo;varying float vH;varying vec2 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(far?'':'transformed.y=mix(y0,position.y,uMix);')+'vAo=ao;vH=transformed.y;vP=(modelMatrix*vec4(position,1.)).xz;');
 s.fragmentShader=HEAD+'varying float vAo;varying float vH;\n'+s.fragmentShader.replace('#include <opaque_fragment>',FADE).replace('#include <color_fragment>',`#include <color_fragment>
  float ly=vH/.02;float fw=fwidth(ly);float f=abs(fract(ly)-.5)*2.;float near=1.-smoothstep(.08,.4,fw);
  float edge=smoothstep(1.-max(min(.16,fw*5.),fw*1.6),1.,f)*near;
  float l2=vH/.004;float w2=fwidth(l2);float n2=1.-smoothstep(.05,.2,w2);
  float e2=smoothstep(1.-max(min(.16,w2*4.),w2*1.6),1.,abs(fract(l2)-.5)*2.)*n2;
  diffuseColor.rgb*=(1.-.4*e2)*(1.+.12*(fract(l2)-.5)*n2);
  diffuseColor.rgb*=uDark;
  float l3=vH/.0005;float w3=fwidth(l3);float n3=1.-smoothstep(.04,.16,w3);
  diffuseColor.rgb*=(1.-.3*smoothstep(1.-max(min(.14,w3*4.),w3*1.6),1.,abs(fract(l3)-.5)*2.)*n3)*(1.+.1*(fract(l3)-.5)*n3);
  diffuseColor.rgb*=${far?'bk.b*1.4':'mix(bk.b*1.4,vAo,uMix)'}*(1.-.62*edge)*(1.+.35*fract(ly)*near);`);
 s.fragmentShader=s.fragmentShader.replace('void main() {',(far?'':'uniform float uMix;')+'uniform float uDark;uniform sampler2D uBake;uniform vec2 uE,uG;\nvoid main() {\nvec4 bk=texture2D(uBake,(vP-uE)/uG);').replace('#include <normal_fragment_maps>','vec2 nx=bk.rg*2.-1.;vec3 bn=normalize((viewMatrix*vec4(nx.x,sqrt(max(.01,1.-dot(nx,nx))),nx.y,0.)).xyz);normal='+(far?'bn;':'normalize(mix(bn,normal,uMix));'))};return rock},farRock=makeRock(1);
const water=new T.MeshStandardMaterial({color:0x9a9fa1,roughness:.7});
water.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader='varying vec2 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xz;');s.fragmentShader=HEAD+s.fragmentShader.replace('#include <opaque_fragment>',FADE)};

// terrain patches: a grid plus a skirt that hides the joint between detail levels
const topo={};const topology=n=>topo[n]??=(()=>{const m=n+1,I=[],q=(a,b,c,d)=>I.push(a,b,c,c,b,d);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*m+i;q(a,a+m,a+1,a+m+1)}
 const s=m*m;for(let i=0;i<n;i++){q(s+i,i,s+i+1,i+1);q(n*m+i,s+m+i,n*m+i+1,s+m+i+1);q(s+2*m+i,s+2*m+i+1,i*m,(i+1)*m);q(i*m+n,(i+1)*m+n,s+3*m+i,s+3*m+i+1)}return new T.BufferAttribute(new Uint32Array(I),1)})();
function*mesh(bx,by,n,at,base){const m=n+1,V=m*m+4*m,P=new Float32Array(V*3),N=new Float32Array(V*3),A=new Float32Array(V),Y=base&&new Float32Array(V),bp=base?.geometry.attributes.position.array,st=CH/n,skirt=.12;
 const cx=(colX(st)-colX(0))*2,cz=(rowZ(st)-rowZ(0))*2,ox=colX(bx*CH),oz=rowZ(by*CH);
 for(let j=0;j<m;j++){if(base&&j%8===7)yield;for(let i=0;i<m;i++){const k=j*m+i,h=at(i,j),c=Math.min(bx*CH+i*st,M.w-1),r=Math.min(by*CH+j*st,M.h-1),dx=(at(i+1,j)-at(i-1,j))/cx,dz=(at(i,j+1)-at(i,j-1))/cz,l=Math.hypot(dx,1,dz);
  P[k*3]=colX(c)-ox;P[k*3+1]=h;P[k*3+2]=rowZ(r)-oz;N[k*3]=-dx/l;N[k*3+1]=1/l;N[k*3+2]=-dz/l;A[k]=clamp(1-(bil(b1,c,r)-h)*2.2-(bil(b2,c,r)-h)*.9,.35,1.4);
  if(Y){const u=i/8,v=j/8,a=Math.min(u|0,31),b=Math.min(v|0,31),q=(b*33+a)*3+1,x=u-a,y=v-b;Y[k]=mix(mix(bp[q],bp[q+3],x),mix(bp[q+99],bp[q+102],x),y)}}}
 const copy=(f,t)=>{for(let a=0;a<3;a++){P[t*3+a]=P[f*3+a];N[t*3+a]=N[f*3+a]}P[t*3+1]-=skirt;A[t]=A[f];if(Y)Y[t]=Y[f]-skirt};for(let i=0;i<m;i++){copy(i,m*m+i);copy(n*m+i,m*m+m+i);copy(i*m,m*m+2*m+i);copy(i*m+n,m*m+3*m+i)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('ao',new T.BufferAttribute(A,1));if(Y)g.setAttribute('y0',new T.BufferAttribute(Y,1));g.setIndex(topology(n));g.computeBoundingSphere();
 const o=new T.Mesh(g,base?makeRock(0,o_mix()):farRock);o.position.set(ox,0,oz);o.castShadow=o.receiveShadow=true;if(base)o.mix=lastMix;return o}
let lastMix;const o_mix=()=>lastMix={value:0};
const drain=g=>{let r;do r=g.next();while(!r.done);S.add(r.value);return r.value};
const patches=[],nb=32;
for(let by=0;by<NY;by++)for(let bx=0;bx<NX;bx++){const q=64/nb,base=drain(mesh(bx,by,nb,(i,j)=>g1[clamp(by*64+j*q,0,h1-1)*w1+clamp(bx*64+i*q,0,w1-1)]));let lit=false;for(let j=by*16;j<=by*16+16&&!lit;j++)for(let i=bx*16;i<=bx*16+16;i++)if(mb[Math.min(j,D.mask.h-1)*D.mask.w+Math.min(i,D.mask.w-1)]>0){lit=true;break}
 patches.push({bx,by,base,lit,fine:null,h:null,busy:false,x0:colX(bx*CH),x1:colX(bx*CH+CH),z0:rowZ(by*CH),z1:rowZ(by*CH+CH)})}
const F=CH+3; // fine heights with a one-cell margin
async function refine(p){p.busy=true;const B={},L=[];for(let y=p.by-1;y<=p.by+1;y++)for(let x=p.bx-1;x<=p.bx+1;x++)if(have.has(x+'_'+y))L.push(block(`0_${x}_${y}`).then(b=>B[x+'_'+y]=b));
 try{await Promise.all(L)}catch(e){console.warn('detail not loaded',e.message);p.busy=false;p.retry=performance.now()+8000;return null}
 return function*(){const h=new Float32Array(F*F),c0=p.bx*CH-1,r0=p.by*CH-1;for(let j=0;j<F;j++){if(j%32===31)yield;for(let i=0;i<F;i++){const c=clamp(c0+i,0,M.w-1),r=clamp(r0+j,0,M.h-1),b=B[(c>>8)+'_'+(r>>8)];h[j*F+i]=b?b[(r&255)*CH+(c&255)]/1000:bil(g1,c,r)}}yield;
  flatten(h,F,F,c0,r0,1,.006);yield;const o=yield*mesh(p.bx,p.by,CH,(i,j)=>h[(clamp(j,-1,CH+1)+1)*F+clamp(i,-1,CH+1)+1],p.base);yield;p.h=h;p.fine=o;S.add(o);p.base.visible=false;p.busy=false}}
const ready=[];
// keeps full detail around a point; returns true when the visible ground changed
export function detail(x,z,dist,reach,flying){const now=performance.now(),far=p=>Math.hypot(Math.max(p.x0-x,0,x-p.x1),Math.max(p.z0-z,0,z-p.z1)),cap=small?9:20;let changed=false;
 const want=dist>46?[]:patches.filter(p=>have.has(p.bx+'_'+p.by)&&far(p)<Math.min(reach,small?8:12)).sort((a,b)=>far(a)-far(b)).slice(0,cap),W=new Set(want);
 for(const p of want)if(!p.fine&&!p.busy&&!(p.retry>now))refine(p).then(f=>{if(f)ready.push([p,f()]);wakeup()});
 // a few milliseconds of building per frame, so loading never interrupts the movement
 if(ready.length){const end=now+4,[p,f]=ready[0];do if(f.next().done){ready.shift();changed=[p];break}while(performance.now()<end);setTimeout(wakeup)}
 for(const p of patches)if(p.fine&&p.fine.mix.value<1){p.fine.mix.value=Math.min(1,p.fine.mix.value+.035);setTimeout(wakeup)}
 const fine=patches.filter(p=>p.fine&&!W.has(p));if(dist>60||!flying&&fine.length+want.length>cap*1.6)for(const p of fine.slice(0,2)){if(fine.length>2)setTimeout(wakeup);S.remove(p.fine);p.fine.geometry.dispose();p.fine.material.dispose();p.fine=p.h=null;p.base.visible=true;changed=changed||[];changed.push(p)}
 return changed}
// a stand-in piece of fine ground, so its shader is ready before the first dive
export const sample=()=>{const o=drain(mesh(0,0,32,()=>0,patches[0].base));return()=>{S.remove(o);o.geometry.dispose()}};
let wakeup=()=>{};export const onDetail=f=>wakeup=f;
export const showEdges=on=>{for(const p of patches)if(!p.lit)p.base.visible=on&&!p.fine};
export function ground(x,z){const c=clamp(col(x),0,M.w-1.01),r=clamp(row(z),0,M.h-1.01),p=patches[(r>>8)*NX+(c>>8)];if(!p.h){const y=p.base.geometry.attributes.position.array,a=(c-p.bx*CH)/8,b=(r-p.by*CH)/8,i=Math.min(a|0,31),j=Math.min(b|0,31),u=a-i,v=b-j,k=(j*33+i)*3+1;return u+v<1?y[k]+(y[k+3]-y[k])*u+(y[k+99]-y[k])*v:y[k+102]+(y[k+99]-y[k+102])*(1-u)+(y[k+3]-y[k+102])*(1-v)}const a=c-p.bx*CH+1,b=r-p.by*CH+1,i=a|0,j=b|0,u=a-i,v=b-j,k=j*F+i,h=p.h;return u+v<1?h[k]+(h[k+1]-h[k])*u+(h[k+F]-h[k])*v:h[k+F+1]+(h[k+F]-h[k+F+1])*(1-u)+(h[k+1]-h[k+F+1])*(1-v)}

// lakes, one mesh for all of them
{const P=[],I=[];for(const l of lakes){const R=l.rings.map(r=>r.map(p=>new T.Vector2(p[0],-p[1])));if(T.ShapeUtils.isClockWise(R[0]))R[0].reverse();const n=P.length/3,F=T.ShapeUtils.triangulateShape(R[0],R.slice(1));for(const r of R)for(const p of r)P.push(p.x,l.level+.001,-p.y);for(const f of F)I.push(n+f[0],n+f[1],n+f[2])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(I);water.side=T.DoubleSide;const m=new T.Mesh(g,water);m.receiveShadow=true;S.add(m)}

// every trail as a hairline, plus a 1 km lookup grid for pointing at them
const LP=[],LX=[],cells=new Map(),byPatch=new Map();lines.forEach((p,t)=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.12));for(let k=0;k<n;k++){const s=LX.length;LX.push(t);for(const f of[k/n,(k+1)/n]){const x=mix(a[0],b[0],f),z=mix(a[1],b[1],f),v=LP.length/3;LP.push(x,ground(x,z),z);const q=(clamp(row(z),0,M.h-1.01)>>8)*NX+(clamp(col(x),0,M.w-1.01)>>8);(byPatch.get(q)??byPatch.set(q,[]).get(q)).push(v)}
  const c=Math.floor(LP[s*6])+'_'+Math.floor(LP[s*6+2]);(cells.get(c)??cells.set(c,[]).get(c)).push(s)}}});
const lg=new T.BufferGeometry(),la=new T.Float32BufferAttribute(LP,3);lg.setAttribute('position',la);
export const web={uO:{value:.5},uK:{value:.3}};
const wm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...uni,...web},vertexShader:'varying vec2 vP;uniform float uK;void main(){vP=position.xz;vec4 m=modelViewMatrix*vec4(position,1.);m.xyz*=1.-min(.3,uK/length(m.xyz));gl_Position=projectionMatrix*m;}',fragmentShader:HEAD+'uniform float uO;void main(){gl_FragColor=vec4(vec3(.91,.89,.84),uO*seen());}'});
export const net=new T.LineSegments(lg,wm);net.frustumCulled=false;S.add(net);
export const redrape=ps=>{const a=la.array;for(const p of ps){let s=-1,e=-1;for(const v of byPatch.get(p.by*NX+p.bx)||[]){a[v*3+1]=ground(a[v*3],a[v*3+2]);if(s<0)s=v;else if(v-e>400){la.addUpdateRange(s*3,(e-s+1)*3);s=v}e=v}if(s>=0)la.addUpdateRange(s*3,(e-s+1)*3)}la.needsUpdate=true};
export function near(x,z,tol){const o=new Map(),a=la.array,r=Math.ceil(tol);for(let i=Math.floor(x)-r;i<=Math.floor(x)+r;i++)for(let j=Math.floor(z)-r;j<=Math.floor(z)+r;j++)for(const s of cells.get(i+'_'+j)||[]){const k=s*6,ax=a[k],az=a[k+2],dx=a[k+3]-ax,dz=a[k+5]-az,f=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-ax-dx*f,z-az-dz*f);if(d<tol&&d<(o.get(LX[s])??9))o.set(LX[s],d)}return[...o].sort((a,b)=>a[1]-b[1])}

// the chosen trail: a flat line of even width on screen, lying on the ground
export const pen={uV:{value:new T.Vector2(1,1)},uK:{value:.02},uFog:{value:new T.Vector2(1,2)},uMe:{value:new T.Vector3()},uGap:{value:0}};
// walked: solid; ahead: see-through, easing from one to the other in front of the hiker
const INK='uniform float uT,uDim,uEase;uniform vec3 uInk;varying float vA;float ink(){float a=1.-clamp((vA-uT)/uEase,0.,1.);return mix(1.,mix(.1,1.,a*a),uDim);}\n';
// each pixel of a line is painted once, so bends and crossings do not add up to brighter spots
// they leave no depth behind, so the hiker's shadow falls on top of them
const ONCE={transparent:true,depthWrite:false,stencilWrite:true,stencilRef:2,stencilFunc:T.NotEqualStencilFunc,stencilFuncMask:2,stencilWriteMask:2,stencilZPass:T.ReplaceStencilOp};
export function thread(A,color=0xe9e4d8){const n=A.p.length;let Q=A.p.map(([x,z])=>new T.Vector3(x,0,z));
 for(let r=0;r<2;r++)Q=Q.map((q,i)=>i&&i<n-1?q.clone().multiplyScalar(2).add(Q[i-1]).add(Q[i+1]).multiplyScalar(.25):q);
 const lay=()=>{const y=Q.map(q=>ground(q.x,q.z));Q.forEach((q,i)=>q.y=Math.max(y[i],((y[i-1]??y[i])+y[i]+(y[i+1]??y[i]))/3)+.0012)};lay();
 // the drawn line touches the ground every few metres, so it cannot cut through a rise
 const cut=Math.max(1,Math.min(Math.round(A.k/(n-1)/.005),Math.ceil(24000/n))),V=(n-1)*cut+1,Z=Array.from({length:V},(_,i)=>{const a=Math.min(i/cut|0,n-2);return Q[a].clone().lerp(Q[a+1],i/cut-a)}),rest=()=>{for(const q of Z)q.y=ground(q.x,q.z)+.0012};rest();
 const P=[],N=[],E=[],Fr=[],I=[],d=new T.Vector3();
 Z.forEach((q,i)=>{d.subVectors(Z[Math.min(i+cut,V-1)],Z[Math.max(i-cut,0)]).normalize();for(const e of[-1,1]){P.push(q.x,q.y,q.z);N.push(d.x,d.y,d.z);E.push(e);Fr.push(i/(V-1))}if(i<V-1){const x=i*2;I.push(x,x+2,x+1,x+1,x+2,x+3)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('dir',new T.Float32BufferAttribute(N,3));g.setAttribute('side',new T.Float32BufferAttribute(E,1));g.setAttribute('along',new T.Float32BufferAttribute(Fr,1));g.setIndex(I);
 const un={uR:{value:2},uT:{value:1},uDim:{value:0},uEase:{value:.01},uInk:{value:new T.Color(color)},uAlpha:{value:1}};
 const line=(alpha,more)=>new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{...un,...pen,uAlpha:{value:alpha}},vertexShader:`attribute vec3 dir;attribute float side,along;uniform float uR,uK;uniform vec2 uV;varying float vA,vL;varying vec3 vW;
  void main(){vA=along;vW=position;vec4 m=modelViewMatrix*vec4(position,1.);vL=length(m.xyz);m.xyz*=1.-min(.3,uK/vL);vec4 a=projectionMatrix*m,b=projectionMatrix*(m+modelViewMatrix*vec4(dir*vL*.01,0.));vec2 s=(b.xy/b.w-a.xy/a.w)*uV;s/=max(length(s),1e-5);a.xy+=vec2(-s.y,s.x)*side*uR*2./uV*a.w;gl_Position=a;}`,
  fragmentShader:INK+`uniform float uAlpha,uGap;uniform vec2 uFog;uniform vec3 uMe;varying float vL;varying vec3 vW;void main(){if(distance(vW,uMe)<uGap)discard;gl_FragColor=vec4(uInk*(1.-smoothstep(uFog.x,uFog.y,vL)),uAlpha*ink());\n#include <colorspace_fragment>\n}`,...more});
 const mat=line(1,ONCE),gm=line(.06,{depthFunc:T.GreaterDepth,depthWrite:false}),m=new T.Mesh(g,mat),gh=new T.Mesh(g,gm);m.frustumCulled=gh.frustumCulled=false;m.renderOrder=1;m.add(gh);S.add(m);
 // close to the hiker the line becomes a half-metre strip on the ground itself, laid metre by metre
 const SPAN=600,W=.00017,cm=new T.ShaderMaterial({...ONCE,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-20,uniforms:un,vertexShader:'attribute float along;varying float vA;void main(){vA=along;vec4 m=modelViewMatrix*vec4(position,1.);m.xyz*=1.-.012*smoothstep(.007,.02,length(m.xyz));gl_Position=projectionMatrix*m;}',fragmentShader:INK+'void main(){gl_FragColor=vec4(uInk,ink());\n#include <colorspace_fragment>\n}'});
 let strip=null,at0=-9;const pt=(f,o)=>{const x=clamp(f,0,1)*(n-1),i=Math.min(x|0,n-2);return o.lerpVectors(Q[i],Q[i+1],x-i)};
 const near=t=>{if(t===null){if(strip)strip.visible=false;return}if(strip&&Math.abs(t-at0)*A.k<.02){strip.visible=true;return}at0=t;const p=[],f=[],ix=[],o=pt(t,new T.Vector3()),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),st=.00025/A.k;let v=0;
  for(let i=-SPAN;i<=SPAN;i++){const u=t+i*st;if(u<-st||u>1+st)continue;pt(u,c);pt(u-st*6,a);pt(u+st*6,b);const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;for(const e of[-1,0,1]){const x=c.x-dz/l*W*e,z=c.z+dx/l*W*e;p.push(x-o.x,ground(x,z)+.00003-o.y,z-o.z);f.push(clamp(u,0,1))}if(v)for(const e of[0,1])ix.push(v-3+e,v+e,v-2+e,v-2+e,v+e,v+1+e);v+=3}
  if(strip){S.remove(strip);strip.geometry.dispose()}const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setAttribute('along',new T.Float32BufferAttribute(f,1));h.setIndex(ix);strip=new T.Mesh(h,cm);strip.position.copy(o);strip.frustumCulled=false;strip.renderOrder=1;S.add(strip)};
 const look=clamp(A.k*.3,1.1,2.4)*Math.min(A.sc,2.5),w=Math.max(2,Math.round(look*.45/(A.k/(n-1))));let C=Q.map(q=>q.clone());for(let r=0;r<3;r++){const pre=[new T.Vector3()];for(const c of C)pre.push(pre.at(-1).clone().add(c));C=C.map((_,i)=>{const a=Math.max(0,i-w),b=Math.min(n-1,i+w);return pre[b+1].clone().sub(pre[a]).divideScalar(b-a+1)})}
 // follow the ground when it sharpens, without rebuilding the line
 const drape=()=>{lay();rest();const a=g.attributes.position;Z.forEach((q,i)=>{a.array[i*6+1]=a.array[i*6+4]=q.y});a.needsUpdate=true;at0=-9};
 return{m,uni:un,Q,Z,C,look,drape,near,free(){S.remove(m);if(strip){S.remove(strip);strip.geometry.dispose()}g.dispose();mat.dispose();gm.dispose();cm.dispose()}}}

// is this point inside the province (or right at its edge)?
export const inside=(x,z)=>{const c=Math.round(col(x)/16),r=Math.round(row(z)/16);return c>=0&&r>=0&&c<D.mask.w&&r<D.mask.h&&mb[r*D.mask.w+c]>90};
