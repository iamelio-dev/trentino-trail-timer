import * as T from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {D,path,xy,clamp,mix,lines} from './data.js';
import {S,small,uni,web,net,detail,onDetail,showEdges,ground,redrape,near,inside,thread,sample,pen} from './world.js';
import {makeHiker} from './hiker.js';
const $=s=>document.getElementById(s),calm=matchMedia('(prefers-reduced-motion: reduce)'),UP=new T.Vector3(0,1,0);
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,stencil:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const cam=new T.PerspectiveCamera(30,1,.05,900),pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.2;
const sun=new T.DirectionalLight(0xfffaf4,5.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?2048:4096);sun.shadow.bias=-.0004;sun.shadow.radius=3;S.add(sun,sun.target);
const fill=new T.DirectionalLight(0xdfe6ff,.7);fill.position.set(50,30,45);S.add(fill);
const man=makeHiker(),bead=new T.Mesh(new T.SphereGeometry(1,32,24),new T.MeshStandardMaterial({color:0xf4f0e6,roughness:.5,emissive:0xf4f0e6,emissiveIntensity:.18}));bead.visible=false;bead.renderOrder=2;S.add(bead);
const along=(A,t,o=new T.Vector3())=>{const x=clamp(t,0,1)*(A.length-1),i=Math.min(x|0,A.length-2);return o.lerpVectors(A[i],A[i+1],x-i)};

// camera
const ctl=new MapControls(cam,$('c'));Object.assign(ctl,{enableDamping:!calm.matches,dampingFactor:.09,zoomToCursor:true,maxPolarAngle:1.42,minDistance:.18,screenSpacePanning:false});ctl.listenToKeyEvents($('c'));ctl.keyPanSpeed=30;
const view={w:1,h:1,l:0,b:0},aim={l:0,b:0},probe=new T.PerspectiveCamera();
let sel=-1,A=null,U=null,hiking=false,t=0,pace=1,hd=1.1,zq=0,yaw=0,pitch=0,dirty=true,tween=null,loose=false,homeD=200,az=0,lit=null,hover=null,H=0,glow=1,grow=1;const dying=[];// H: 0 on the map, 1 on a hike
let close=false,cd=.0065;// close: standing right behind the hiker, at true scale; cd is the distance in km
let lift=0;// how far above the ground the view is aimed while looking around
let free=false;// on a hike: true while looking around, false while the camera stays with the hiker
// nearest camera along dir from which all points fit beside the panel
function fit(q,dir,pts,max,pad=.95){probe.copy(cam);probe.clearViewOffset();probe.near=.1;probe.far=2000;probe.aspect=(view.w-aim.l)/(view.h-aim.b);probe.fov=2*Math.atan(Math.tan(Math.PI/12)*(view.h-aim.b)/view.h)*180/Math.PI;probe.updateProjectionMatrix();
 const v=new T.Vector3();let d=2;for(;d<max;d*=1.04){probe.position.copy(dir).multiplyScalar(d).add(q);probe.lookAt(q);probe.updateMatrixWorld();if(pts.every(p=>{v.copy(p).project(probe);return Math.abs(v.x)<pad&&Math.abs(v.y)<pad&&v.z<1}))break}return{p:dir.clone().multiplyScalar(d).add(q),q}}
const edge=D.edge.map(p=>{const[x,z]=xy(...p);return new T.Vector3(x,1,z)}),mid=new T.Box3().setFromPoints(edge).getCenter(new T.Vector3());
const homePose=()=>{const g=fit(new T.Vector3(mid.x,.8,mid.z),new T.Vector3(0,Math.sin(.95),Math.cos(.95)),edge,900,.9);homeD=g.p.distanceTo(g.q);ctl.maxDistance=homeD*1.25;return g};
// look at the mountain from the side the trail starts on
const trailPose=()=>{const Q=U.Q,box=new T.Box3().setFromPoints(Q),q=box.getCenter(new T.Vector3()),far=A.l||Q[0].distanceTo(Q.at(-1))<A.ext*.2?q:Q.at(-1),dir=Q[0].clone().sub(far);dir.y=0;if(dir.length()<.01)dir.set(0,0,1);dir.normalize().multiplyScalar(Math.cos(.68));dir.y=Math.sin(.68);q.y=mix(box.min.y,box.max.y,.45);
 const ring=clamp(A.ext*1.1,1.4,3.6*A.sc),pts=Q.filter((_,i)=>i%12===0);for(let a=0;a<12;a++)pts.push(new T.Vector3(q.x+Math.cos(a/6*Math.PI)*ring,q.y,q.z+Math.sin(a/6*Math.PI)*ring));return fit(q,dir,pts,homeD*1.2)};
const LENS=[.35,.03],lens=d=>{const k=clamp(Math.log(LENS[0]/d)/Math.log(LENS[0]/LENS[1]),0,1);return mix(mix(30,42,H),50,k*k*(3-2*k))};
// low behind the hiker and aimed slightly upwards, so the mountains stand above the path
let rise=-.13;const closePose=()=>{const e=.012/A.k,at=along(U.Q,t),a=along(U.Q,t-e),b=along(U.Q,t+e),dir=b.sub(a);dir.y=0;if(dir.length()<1e-7)dir.set(0,0,-1);dir.normalize().applyAxisAngle(UP,yaw);const d=cd,fy=ground(at.x,at.z);at.y=fy+mix(.00095,.0019,clamp((d-.0032)/.0033,0,1));
 // the higher the skyline ahead, the lower the camera crouches and the further up it looks
 let sky=0;for(let h=.04;h<7;h*=1.22)sky=Math.max(sky,Math.atan2(ground(at.x+dir.x*h,at.z+dir.z*h)-at.y,h));
 const to=clamp(.33-sky,-.42,-.13);if(Math.abs(to-rise)>.001){rise=mix(rise,to,.05);dirty=true}else rise=to;let el=clamp(rise+pitch,-.44,1.4);
 for(let i=1;i<=10;i++){const h=d*i/10;el=Math.max(el,Math.atan2(ground(at.x-dir.x*h,at.z-dir.z*h)+.0005-at.y,h));}
 // a small rise in between should not hide his legs: go up a little, and aim higher too so the mountains stay in view
 {const y0=at.y+Math.sin(el)*d;let y=y0;for(let h=.0006;h<d;h+=.0004)y=Math.max(y,fy+.0002+(ground(at.x-dir.x*h,at.z-dir.z*h)-fy-.0001)/h*d);const more=Math.min(y-y0,d*.17);if(more>0){at.y+=more*.6;el=Math.asin(clamp((y0+more-at.y)/d,-1,1))}}
 const p=at.clone().addScaledVector(dir,-Math.cos(el)*d);p.y=at.y+Math.sin(el)*d;p.y=Math.max(p.y,ground(p.x,p.z)+.0005);return{p,q:at}};
const hikePose=()=>{if(close)return closePose();const u=U,L=u.look,seg=L*.5/A.k,a=along(u.C,t-seg),b=along(u.C,t+seg),dir=b.sub(a);dir.y=0;if(dir.length()<1e-6)dir.set(0,0,-1);dir.normalize().applyAxisAngle(UP,yaw);
 const at=along(u.Q,t),d=hd;let el=clamp(.3+pitch,.04,1.4);
 // rise just enough to keep the walker in sight over the ground in between
 for(let i=1;i<=14;i++){const h=d*i/14,g=ground(at.x-dir.x*h,at.z-dir.z*h);el=Math.max(el,Math.min(1.45,Math.atan2(g-at.y+Math.min(.03,d*.03),h)+.05))}
 const p=at.clone().addScaledVector(dir,-Math.cos(el)*d);p.y=at.y+Math.sin(el)*d;p.y=Math.max(p.y,ground(p.x,p.z)+Math.min(.12,d*.08));at.addScaledVector(dir,d*.06);
 // aimed above the walker, so the skyline shows; where the ground keeps the camera from going lower, it looks up instead
 {const held=pitch<0?clamp(Math.asin(clamp((p.y-at.y)/d,-1,1))-.3-pitch,0,-pitch):0;at.y+=d*Math.tan(Math.min(.23,.15*clamp(1-pitch/.5,0,1)+Math.max(0,-pitch)*.2+held))}return{p,q:at}};
const placePose=(x,z,d)=>{const q=new T.Vector3(x,ground(x,z),z),dir=cam.position.clone().sub(ctl.target);dir.y=0;if(dir.length()<.01)dir.set(0,0,1);dir.normalize().multiplyScalar(Math.cos(.75));dir.y=Math.sin(.75);return{p:dir.multiplyScalar(d).add(q),q}};
// flights turn, tilt and zoom as one move; panels, light and framing follow the same curve
const sunFor=(p,q)=>Math.atan2(p.x-q.x,p.z-q.z)-1.85,turn=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a)),orbit=(p,q)=>{const o=p.clone().sub(q),d=o.length();return{d,a:Math.atan2(o.x,o.z),e:Math.asin(clamp(o.y/d,-1,1))}};
function fly(goal,ms){const g=typeof goal==='function'?goal():goal;loose=false;const far=ctl.target.distanceTo(g.q)/Math.max(reach(),g.p.distanceTo(g.q)),up=Math.log(Math.max(1,far*1.3));if(up)ms=Math.min(ms*(1+up*.5),4200);
 // a flight begun during another one curves out of it, rather than stopping first
 const from={q:ctl.target.clone(),...orbit(cam.position,ctl.target),az,l:view.l,b:view.b,H},l=goal===hikePose?trailPose():goal===trailPose||goal===homePose?g:null;
 tween={goal,up,g,from,prev:calm.matches?null:tween,s:performance.now(),ms:calm.matches?0:ms,az2:l?sunFor(l.p,l.q):null,l:aim.l,b:aim.b,H:hiking?1:0};dirty=true}
function where(w,now){const o=w.prev?where(w.prev,now):w.from;if(w.prev&&now-w.prev.s>=w.prev.ms){w.from=o;w.prev=null}if(w.goal===hikePose&&hiking)w.g=hikePose();
 const n=orbit(w.g.p,w.g.q),k=w.ms?clamp((now-w.s)/w.ms,0,1):1,e=k*k*k*(k*(6*k-15)+10),z=clamp(Math.log(o.d/n.d)/1.5,-1,1),m=z>0?mix(e,1-Math.pow(1-e,2),z):mix(e,e*e,-z);
 // keep turning the same way round for the whole flight
 w.ta=w.ta===undefined?turn(o.a,n.a):turn(w.ta,n.a);if(w.az2!==null)w.tz=turn(w.tz??o.az,w.az2);
 return{q:o.q.clone().lerp(w.g.q,m),a:mix(o.a,w.ta,e),e:mix(o.e,n.e,e),d:Math.exp(mix(Math.log(o.d),Math.log(n.d),e)+w.up*Math.pow(4*e*(1-e),1.5)),az:w.az2===null?o.az:mix(o.az,w.tz,e),l:mix(o.l,w.l,e),b:mix(o.b,w.b,e),H:mix(o.H,w.H,e),done:k>=1}}
function step(now){const v=where(tween,now),q=ctl.target.copy(v.q);
 cam.position.set(q.x+Math.sin(v.a)*Math.cos(v.e)*v.d,q.y+Math.sin(v.e)*v.d,q.z+Math.cos(v.a)*Math.cos(v.e)*v.d);cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+Math.min(.12,v.d*.075));
 az=v.az;H=v.H;view.l=v.l;view.b=v.b;frameUp();if(v.done){tween=null;dirty=true}}
const frameUp=()=>{cam.setViewOffset(view.w,view.h,-view.l/2,view.b/2,view.w,view.h)};
// everything not tied to a flight settles on its own
function settle(dt){const f=calm.matches?1:1-Math.exp(-dt/110),to=(v,a)=>Math.abs(a-v)<.002?a:(dirty=true,mix(v,a,f));glow=to(glow,sel<0?1:.5);grow=to(grow,1);
 if(!tween){H=to(H,hiking?1:0);if(view.l!==aim.l||view.b!==aim.b){view.l=to(view.l,aim.l);view.b=to(view.b,aim.b);frameUp()}}
 for(let i=dying.length-1;i>=0;i--){const d=dying[i];d.k=to(d.k,0);if(d.k<=.02){d.U.free();dying.splice(i,1);dirty=true}}}

// light follows the view: shadows are redrawn only when it has moved enough to matter
let beat=0;function light(dist,out){const h=clamp(out*(tween?1.15:1.05),8,80),q=ctl.target;if(tween&&beat++%3)return;if(!tween&&lit&&!lit.force&&Math.abs(h/lit.h-1)<.18&&Math.hypot(q.x-lit.x,q.z-lit.z)<h*.12&&Math.abs(az-lit.az)<.02)return;lit={h,x:q.x,z:q.z,az};
 sun.target.position.copy(q);sun.position.set(q.x+Math.sin(az)*h*1.8,q.y+h*1.25,q.z+Math.cos(az)*h*1.8);Object.assign(sun.shadow.camera,{left:-h,right:h,top:h,bottom:-h,near:.1,far:h*5});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.0018*h;R.shadowMap.needsUpdate=true}

// names on the map: mountain groups and towns, then huts as you come closer
const tags=D.labels.map(([n,k,la,lo])=>{const[x,z]=xy(la,lo);return{n,k,x,z,b:null,w:0,on:false}}),goTo=g=>{pin=g;hint();fly(placePose(g.x,g.z,[26,20,9,14,9][g.k]),1800)};let pin=null;
const SHOWN=[1e9,1e9,30,95,24],rank=[0,1,3,2,4],order=[...tags].sort((a,b)=>rank[a.k]-rank[b.k]);
const make=g=>{const b=g.b=document.createElement('button');b.textContent=g.n;b.className='tag k'+g.k;if(g.k>1)b.tabIndex=-1;b.onclick=()=>goTo(g);$('tags').append(b)};
// names of towns, villages and hamlets are off until asked for; mountains, huts and a place picked in the search stay
const TOWN=new Set([1,3,4]),NAMES='trentino-names';let towns=false;try{towns=localStorage.getItem(NAMES)==='on'}catch{}
const showTowns=on=>{towns=on;const b=$('names');b.setAttribute('aria-pressed',on);b.title=on?'Hide city names':'Show city names';dirty=true};
$('names').onclick=()=>{showTowns(!towns);try{towns?localStorage.setItem(NAMES,'on'):localStorage.removeItem(NAMES)}catch{}};
const v3=new T.Vector3();function labels(dist){const used=wide&&!hiking&&view.w>=800?[[0,0,240,100]]:[];$('tags').classList.toggle('rest',!!tween&&tween.ms>500&&!tween.opening||hiking&&!free);for(const g of pin?[pin,...order.filter(o=>o!==pin)]:order){let on=(!hiking||free)&&(g===pin&&dist<120||(towns||!TOWN.has(g.k))&&dist<SHOWN[g.k]&&(g.k||dist>9));if(on){v3.set(g.x,ground(g.x,g.z)+(g.k?0:.15),g.z);if(Math.hypot(g.x-ctl.target.x,g.z-ctl.target.z)>uni.uF.value.x*1.1)on=false;else{v3.project(cam);const x=(v3.x+1)/2*view.w,y=(1-v3.y)/2*view.h;if(g.on)g.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;if(!g.w)g.w=g.n.length*(g.k===0?8.2:7.2)+14;const r=[x-g.w/2,y-13,x+g.w/2,y+13];
  if(v3.z>1||r[0]<view.l+8||r[2]>view.w-8||r[1]<8||r[3]>view.h-view.b-(small?60:70)||used.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]))on=false;else{used.push(r);if(!g.b)make(g);g.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`}}}
 if(on!==g.on){g.on=on;g.b.classList.toggle('on',on)}}}

// interface
const nf=new Intl.NumberFormat('en'),mins=i=>Math.round(D.trails[i].m*pace),
 // up to 60 minutes: minutes; up to 24 hours: hours and minutes; beyond: days, hours and minutes. Empty units are left out
 parts=m=>m<=60?[[m,'min']]:(m<=1440?[[m/60|0,'h'],[m%60,'min']]:[[m/1440|0,'d'],[(m%1440)/60|0,'h'],[m%60,'min']]).filter(p=>p[0]),long=m=>parts(m).map(p=>p.join('\u00a0')).join(' '),esc=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// the first icon also says whether the trail returns to its start
const ICON={way:'<circle cx="4" cy="15" r="2"/><circle cx="16" cy="5" r="2"/><path d="M6 15h5.5a2.5 2.5 0 0 0 0-5h-3a2.5 2.5 0 0 1 0-5H14"/>',loop:'<path d="M16.5 10a6.5 6.5 0 1 1-2-4.7M16.5 2.5v4h-4"/>',up:'<path d="M3 16 15 5M8.5 4.5H15.5V11.5"/>',down:'<path d="M3 4 15 15M8.5 15.5H15.5V8.5"/>'};
const fact=(k,name,v)=>`<li title="${name}"><svg viewBox="0 0 20 20" aria-hidden="true">${ICON[k]}</svg><span class="sr">${name}: </span>${v}</li>`;
const grade=c=>/^EEA/.test(c)?'Via ferrata: climbing gear and experience needed.':c==='EE'?'For experienced hikers.':c==='E'?'Mountain hiking trail.':c==='T'?'Easy path.':'Difficulty not mapped.';
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const idx=D.trails.map(t=>({n:plain(t.n+' '+(typeof t.i==='string'?t.s:'')),r:plain(t.r),x:t.x.map(plain),all:' '+plain([t.n,t.s,t.r,t.g,t.c.startsWith('EEA')?'via ferrata':'',...t.x].join(' '))}));
let hits=[],max=40,spots=[];
const KIND=['Mountains','Town','Hut','Village','Hamlet'],names=tags.map(g=>' '+plain(g.n));
// trails that pass within 2 km of a place
const around=g=>{const o=[];lines.forEach((p,i)=>{let d=2;for(const[x,z]of p)d=Math.min(d,Math.hypot(x-g.x,z-g.z));if(d<2)o.push([i,d])});return o.sort((a,b)=>a[1]-b[1])};
function search(){const q=plain($('q').value),w=q.replace(/^(sat|path|sentiero) (?=\d)/,'').split(' ').filter(Boolean);max=40;spots=[];
 if(!w.length){hits=D.trails.slice(0,D.picks).map((_,i)=>({i}));$('count').textContent=`${nf.format(D.trails.length)} trails. Try a village, hut or path number.`;return}
 const f=w.join(' ');hits=[];idx.forEach((t,i)=>{if(!w.every(k=>t.all.includes(' '+k)))return;const via=t.n.includes(w[0])||t.r===f?-1:t.x.findIndex(x=>w.some(k=>(' '+x).includes(' '+k)));
  hits.push({i,via:via<0?'':D.trails[i].x[via],s:(t.r===f?0:t.n.startsWith(f)?1:(' '+t.n).includes(' '+f)?2:t.x.some(x=>(' '+x).includes(' '+f))?3:4)+(i<D.picks?-.5:0)})});
 hits.sort((a,b)=>a.s-b.s||D.trails[b.i].o-D.trails[a.i].o||D.trails[a.i].m-D.trails[b.i].m);
 if(f.length>1){spots=tags.map((g,j)=>({g,j,s:names[j]===' '+f?0:names[j].startsWith(' '+f)?1:names[j].includes(' '+f)?2:9})).filter(p=>p.s<9).sort((a,b)=>a.s-b.s||rank[a.g.k]-rank[b.g.k]).slice(0,3);
  const p=spots[0];if(p&&p.s<2&&p.g.k&&p.g.k!==2){const had=new Set(hits.map(h=>h.i));for(const[i]of around(p.g))if(!had.has(i))hits.push({i,near:p.g.n})}}
 $('count').textContent=hits.length?`${nf.format(hits.length)} ${hits.length===1?'trail':'trails'}`:spots.length?'No trails within 2 km':'Nothing matches. Try a hut, peak, village or path number.'}
function list(){$('list').innerHTML=spots.map(({g,j})=>`<li><button class="trail" data-p="${j}"><span>${esc(g.n)}<i>${KIND[g.k]}</i></span><b>Show on map</b></button></li>`).join('')+hits.slice(0,max).map(({i,via,near})=>{const r=D.trails[i],on=i===sel,by=near&&!r.s.includes(near)?near:'',sub=[by&&r.s.includes('near ')?`${r.s} and ${by}`:r.s,via&&!r.s.includes(via)&&!r.n.includes(via)?`via ${via}`:'',by&&!r.s.includes('near ')?`near ${by}`:''].filter(Boolean).join(', ');
 return`<li><button class="trail" data-i="${i}" aria-expanded="${on}"><span>${esc(r.n)}<i>${esc(sub)}</i></span>${on?'':`<b>${long(mins(i))}</b>`}</button>${on?`<div class="more"><p class="big">${parts(mins(i)).map(([n,u])=>`<span>${n}<small>${u}</small></span>`).join(' ')}</p><ul class="facts">${fact(r.l?'loop':'way',r.l?'Loop':'One way',r.k.toFixed(1)+' km')}${fact('up','Climb',nf.format(r.u)+' m')}${fact('down','Descent',nf.format(r.d)+' m')}</ul><p>${r.a?esc(r.a)+' ':''}${typeof r.i==='string'?'':grade(r.c)}</p><button class="go" style="margin-top:16px">Start hike</button></div>`:''}</li>`}).join('')+(hits.length>max?'<li><button class="next">Show more trails</button></li>':'')}
$('q').oninput=()=>{search();list();$('picker').scrollTop=0};
$('q').onkeydown=e=>{if(e.key==='Enter'&&(spots.length||hits.length)){e.preventDefault();spots.length?goTo(spots[0].g):select(hits[0].i)}};

// the side bar can be put away on wide screens: the title stays, the button moves to the corner, the map takes the whole width. Choosing a trail brings it back
let wide=false,rested=0,slid=0;
function dress(){const a=$('app'),p=$('picker'),b=$('side');if(a.classList.contains('wide')===wide)return;a.classList.add('sliding');clearTimeout(slid);slid=setTimeout(()=>a.classList.remove('sliding'),780);
 if(wide){rested=p.scrollTop;p.scrollTop=0}a.classList.toggle('wide',wide);if(!wide)p.scrollTop=rested;b.setAttribute('aria-expanded',!wide);b.title=wide?'Show sidebar':'Hide sidebar'}
$('side').title='Hide sidebar';$('side').onclick=()=>{wide=!wide;size(1);if(!loose&&!pin)fly(sel<0?homePose:trailPose,900);else{const l=loose;fly({p:cam.position.clone(),q:ctl.target.clone()},900);loose=l}dress()};
function drop(){if(U){dying.push({U,k:grow});U=null}A=null;grow=calm.matches?1:0}
function select(i,ms=2200){const same=sel===i&&U;sel=i;if(!same){drop();A=path(i);U=thread(A)}hint();wide=false;$('app').classList.add('open');list();size(1);fly(trailPose,ms);dress()}
// lets go of the trail without moving the camera
function clear(){sel=-1;drop();$('app').classList.remove('open');if(!$('q').value)search();list();size(1);loose=true;dirty=true}
function home(ms=1800){sel=-1;drop();$('app').classList.remove('open');if(!$('q').value){search()}list();size(1);fly(homePose,ms)}
// timer: real minutes, kept as timestamps so locking the phone or reloading loses nothing
let run=null;const at=id=>D.trails.find(t=>t.i===id);const KEY='trentino-timer-2';
const save=()=>{try{run?localStorage.setItem(KEY,JSON.stringify(run)):localStorage.removeItem(KEY)}catch{}};
const total=()=>at(run.id).m*run.pace*60000,elapsed=()=>Math.min(total(),run.done+(run.since?Math.max(0,Date.now()-run.since):0));
let wake=null;const awake=async on=>{try{if(on){if(!wake||wake.released)wake=await navigator.wakeLock.request('screen')}else{await wake?.release();wake=null}}catch{}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&run?.since)awake(true);shown=-1});
let shown=-1;
function spot(ms){const r=A,f=ms/total();let a=0,b=r.t.length-1;while(b-a>1){const m=a+b>>1;r.t[m]<=f?a=m:b=m}const k=clamp((f-r.t[a])/((r.t[b]-r.t[a])||1),0,1);return{a,b,k,t:(a+k)/(r.t.length-1)}}
let drawn=0;function walk(){if(!run.since)return;const n=spot(elapsed()).t;if(Math.abs(n-drawn)*A.k*view.h/(.54*reach())>.2||close&&n!==drawn){t=drawn=n;dirty=true}}
function hud(force){const ms=elapsed(),sec=ms/1000|0;if(sec===shown&&!force)return;shown=sec;const r=A,over=ms>=total();
 if(over&&run.since){run.done=ms;run.since=0;save();awake(false);force=true}
 const{a,b,k,t:n}=spot(ms);if(force){t=drawn=n;dirty=true}
 $('clock').textContent=`${nf.format(sec/60|0)}:${String(sec%60).padStart(2,'0')}`;$('of').textContent=over?'You should be there':`of ${long(Math.round(total()/60000))}`;
 $('hkm').textContent=`${(n*r.k).toFixed(2)} of ${r.k.toFixed(1)} km`;$('halt').textContent=`${nf.format(Math.round(mix(r.e[a],r.e[b],k)))} m`;$('crect').setAttribute('width',n*1000);
 if(force){$('play').hidden=over;$('play').textContent=run.since?'Pause':'Resume';$('end').hidden=!!run.since}}
function enter(ms){const i=D.trails.indexOf(at(run.id));if(sel!==i||!U){sel=i;drop();A=path(i);U=thread(A)}const r=A,lo=Math.min(...r.e),hi=Math.max(...r.e);hiking=true;close=false;man.forget();roam(false);yaw=pitch=zq=0;hd=Math.min(.95,U.look*2);ctl.enabled=false;point(null);$('picker').inert=true;$('hike').inert=false;$('app').classList.add('hiking');$('hname').textContent=typeof r.i==='string'?`${r.n}, ${r.s}`:r.n;
 const pts=[];for(let i=0;i<500;i++){const k=Math.round(i/499*(r.e.length-1));pts.push(`${(k/(r.e.length-1)*1000).toFixed(1)},${(92-(r.e[k]-lo)/Math.max(hi-lo,60)*84).toFixed(1)}`)}
 const d=`M0,100L${pts.join('L')}L1000,100Z`;$('pbg').setAttribute('d',d);$('pfg').setAttribute('d',d);
 hud(true);size(1);fly(hikePose,ms);$('play').focus({preventScroll:true})}
function start(){if(sel<0||!U)return;run={id:D.trails[sel].i,pace,done:0,since:Date.now()};save();awake(true);enter(2400)}
function stop(){run=null;save();awake(false);hiking=close=false;roam(false);$('picker').inert=false;$('hike').inert=true;$('app').classList.remove('hiking');if(!hits.some(h=>h.i===sel))hits.unshift({i:sel});select(sel,1800);document.querySelector('.go')?.focus({preventScroll:true})}
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.className==='go')start();else if(b.className==='next'){const k=max;max+=40;list();document.querySelectorAll('.trail')[k]?.focus({preventScroll:true})}else if(b.dataset.p)goTo(tags[+b.dataset.p]);else{select(+b.dataset.i);const o=document.querySelector(`[data-i="${sel}"]`);o.focus({preventScroll:true});if(view.w>=800)o.parentNode.scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'})}};
$('q').onfocus=()=>{if(!$('app').classList.contains('open')){$('app').classList.add('open');size(1)}};
$('pace').onchange=e=>{pace=+e.target.value;list()};
$('play').onclick=()=>{if(run.since){run.done=elapsed();run.since=0;awake(false)}else{run.since=Date.now();awake(true)}save();hud(true)};$('end').onclick=stop;
$('home').onclick=()=>{$('q').value='';search();home()};
const nudge=f=>{const o=cam.position.clone().sub(ctl.target),d=clamp(o.length()*f,ctl.minDistance,ctl.maxDistance);fly({p:o.setLength(d).add(ctl.target),q:ctl.target.clone()},350);loose=true;hint()};$('zin').onclick=()=>nudge(.6);$('zout').onclick=()=>nudge(1/.6);const mid2=z=>{if(free){tween=null;loose=true}mouse[0]=view.w/2;mouse[1]=(view.h-view.b)/2;zq+=z;dirty=true};$('hin').onclick=()=>mid2(-.5);$('hout').onclick=()=>mid2(.5);
let hinted=false;function hint(){if(!hinted){hinted=true;$('hint').hidden=true}}

// pointing at trails: walk along the view ray until it meets the ground
const ray=new T.Raycaster();function hit(x,y){ray.setFromCamera(new T.Vector2(x/view.w*2-1,1-y/view.h*2),cam);const o=ray.ray.origin,d=ray.ray.direction,p=o.clone();if(o.y>4.2){if(d.y>=0)return null;p.addScaledVector(d,(4.2-o.y)/d.y)}
 for(let i=0;i<500;i++){const h=p.y-ground(p.x,p.z);if(h<.004)return p;p.addScaledVector(d,Math.max(.01,h*.45));if(Math.hypot(p.x-ctl.target.x,p.z-ctl.target.z)>uni.uF.value.y)return null}return null}
const reach=()=>cam.position.distanceTo(ctl.target),CLOSE=60,under=(x,y,type)=>{const p=hit(x,y),r=type==='mouse'&&sel>=0?.006:.012;/* tighter with a trail selected, so bare ground is easy to hit */return p&&{p,l:near(p.x,p.z,clamp(reach()*r,r*3.3,.8))}};
function point(i,x,y){if(i!==(hover?.i??null)){hover?.U.free();hover=null;if(i!==null&&i!==sel)hover={i,U:thread(path(i))};else if(i!==null)i=null;dirty=true}const n=$('name');n.hidden=!hover;if(hover){const r=D.trails[hover.i];n.innerHTML=`${esc(r.n)}<i>${long(mins(hover.i))}</i>`;n.style.transform=`translate(${clamp(x,view.l+20,view.w-270)}px,${y+18}px)`}}
const cv=$('c');let drag=null,down=null,moved=0;
cv.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY,performance.now()]:null;if(hiking){if(tween&&free)tween=null;if(!ctl.enabled){fingers.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}}else{if(tween)tween=null;point(null)}});
const roam=on=>{if(on&&!free)lift=Math.max(0,ctl.target.y-ground(ctl.target.x,ctl.target.z));if(!on)lift=0;free=on;loose=on;if(on)tween=null;const f=$('follow'),say=close?'Back to the mountain view':'Back to the hiker';f.classList.toggle('on',on||close);f.classList.toggle('near',close);f.inert=!(on||close);f.title=say;f.setAttribute('aria-label',say);if(!on)ctl.enabled=!hiking;dirty=true};
// clicking the sphere goes down to the hiker; the same button as always leads back
const approach=()=>{if(!hiking||close)return;close=true;yaw=pitch=zq=0;cd=.0065;roam(false);fly(hikePose,3000);$('follow').focus({preventScroll:true})};
const spotAt=[0,0,false],onBead=(x,y,r=26)=>hiking&&!close&&spotAt[2]&&Math.hypot(x-spotAt[0],y-spotAt[1])<r;$('meet').onclick=approach;
const back=ms=>{close=false;yaw=pitch=zq=0;hd=Math.min(.95,U.look*2);roam(false);fly(hikePose,ms)};
$('follow').onclick=()=>{back(close?2600:1400);$('play').focus({preventScroll:true})};
// left alone for 30 s with the trail out of sight, the view returns to the hiker; with any of it in sight, the chosen view stays
let touched=0,looked=0;for(const n of['pointerdown','pointerup','wheel','keydown','gesturechange'])addEventListener(n,()=>touched=performance.now(),{capture:true,passive:true});
// browsers also send moves for a pointer that is lying still, so only real distance counts
let px=0,py=0;addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-px,e.clientY-py)<4)return;px=e.clientX;py=e.clientY;touched=performance.now()},{capture:true,passive:true});
const inSight=()=>{const Q=U.Q,p=new T.Vector3(),floor=view.h-view.b-84,deep=S.fog.near+(S.fog.far-S.fog.near)*.85;cam.updateMatrixWorld();for(let i=1;i<Q.length;i++)for(let k=0;k<4;k++){p.lerpVectors(Q[i-1],Q[i],k/4);if(p.distanceTo(cam.position)>deep)continue;p.project(cam);if(p.z<1&&Math.abs(p.x)<1&&p.y<1&&(1-p.y)/2*view.h<floor)return true}return false};
const idle=()=>{const n=performance.now();if(!free||tween||fingers.size||n-touched<30000||n-looked<1000)return;looked=n;if(!inSight())back(2200)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&close)back(2600)});
cv.addEventListener('keydown',e=>{if(close&&e.key.startsWith('Arrow')){e.preventDefault();orbitBy(e.key==='ArrowLeft'?-40:e.key==='ArrowRight'?40:0,e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0);return}if(hiking&&!free&&e.key.startsWith('Arrow')){e.preventDefault();roam(true);ctl.enabled=true}});
const fingers=new Map(),span=()=>{const[a,b]=[...fingers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
cv.addEventListener('pointermove',e=>{if(fingers.size>1&&fingers.has(e.pointerId)){const o=span();fingers.set(e.pointerId,[e.clientX,e.clientY]);if(o>10)zq-=Math.log(Math.max(10,span())/o);drag=null;dirty=true;return}if(drag){fingers.set(e.pointerId,[e.clientX,e.clientY]);const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(close||e.buttons&2||e.ctrlKey||e.altKey)orbitBy(-dx*1.25,dy*1.3);else{if(!free){if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)return;roam(true)}panBy(-dx,-dy)}drag=[e.clientX,e.clientY];dirty=true;return}
 if(hiking&&!e.buttons){const on=onBead(e.clientX,e.clientY);cv.style.cursor=on?'pointer':'';$('meet').classList.toggle('hot',on)}
 if(hiking||e.buttons||e.pointerType!=='mouse'||tween)return;const n=performance.now();if(n-moved<40)return;moved=n;const u=reach()<CLOSE?under(e.clientX,e.clientY,e.pointerType):null;cv.style.cursor=u?.l.length?'pointer':'';point(u?.l.length?u.l[0][0]:null,e.clientX,e.clientY)});
cv.addEventListener('pointerleave',()=>point(null));
cv.addEventListener('pointerup',e=>{drag=null;fingers.delete(e.pointerId);if(free&&!fingers.size)ctl.enabled=true;if(down&&!e.button&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<=6&&performance.now()-down[2]<600&&onBead(e.clientX,e.clientY,e.pointerType==='mouse'?26:36)){down=null;approach();return}if(hiking||!down||e.button||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6||performance.now()-down[2]>600)return;const u=under(e.clientX,e.clientY,e.pointerType);point(null);if(!u)return;hint();
 if(sel>=0&&(reach()>=CLOSE?!u.l.some(([i])=>i===sel):!u.l.length)){clear();return}
 if(reach()>=CLOSE){if(inside(u.p.x,u.p.z))fly(placePose(u.p.x,u.p.z,30),1600);return}if(!u.l.length)return;
 spots=[];hits=u.l.slice(0,12).map(([i])=>({i}));max=40;$('q').value='';$('count').textContent=hits.length>1?`${hits.length} trails at this spot`:'1 trail at this spot';select(hits[0].i);$('picker').scrollTop=0});
cv.addEventListener('pointercancel',()=>{drag=down=null;fingers.clear();if(free)ctl.enabled=true});
// trackpad: two fingers move, pinch zooms, Option (Alt) or Shift with two fingers turns and tilts. A mouse wheel zooms.
const mouse=[0,0];let kind='',kindAt=0;
const orbitBy=(dx,dy)=>{if(hiking&&!free){yaw+=dx*.004;pitch=close?clamp(pitch+dy*.003,-.11,1.45):clamp(pitch+dy*.003,-.38,.98)}else{const o=orbit(cam.position,ctl.target),a=o.a+dx*.004,e=clamp(o.e+dy*.003,.15,1.5);cam.position.set(ctl.target.x+Math.sin(a)*Math.cos(e)*o.d,ctl.target.y+Math.sin(e)*o.d,ctl.target.z+Math.cos(a)*Math.cos(e)*o.d)}dirty=true};
const panBy=(dx,dy)=>{const o=orbit(cam.position,ctl.target),s=2*Math.tan(cam.fov*Math.PI/360)*o.d/view.h,f=dy*s/Math.max(.35,Math.sin(o.e)),x=Math.cos(o.a)*dx*s+Math.sin(o.a)*f,z=-Math.sin(o.a)*dx*s+Math.cos(o.a)*f;for(const v of[cam.position,ctl.target]){v.x+=x;v.z+=z}dirty=true};
const touchMap=()=>{if(!hiking){tween=null;point(null);hint();loose=true}else if(free){tween=null;loose=true}};
$('stage').addEventListener('wheel',e=>{if(e.target.closest('#nav'))return;e.preventDefault();e.stopPropagation();touchMap();mouse[0]=e.clientX;mouse[1]=e.clientY;const now=performance.now(),line=e.deltaMode===1?16:1;
 // trackpads report exact pixels; a wheel reports notches. One gesture keeps one meaning
 if(now-kindAt>250)kind=e.deltaMode===0&&(e.deltaX!==0||e.wheelDeltaY===undefined||Math.abs(e.wheelDeltaY+3*e.deltaY)<1)?'pad':'wheel';kindAt=now;
 if(e.ctrlKey||e.metaKey)zq+=clamp(e.deltaY*line,-40,40)*.01;else if(kind==='wheel')zq+=clamp(e.deltaY*line,-120,120)*.0022;
 else if(close||e.altKey||e.shiftKey)orbitBy(e.deltaX,e.deltaY);else{if(hiking&&!free){roam(true);ctl.enabled=true}panBy(e.deltaX,e.deltaY)}dirty=true},{passive:false,capture:true});
// Safari reports pinch and twist on their own
if(!navigator.maxTouchPoints){let g=1,rot=0;$('stage').addEventListener('gesturestart',e=>{e.preventDefault();g=1;rot=0;mouse[0]=e.clientX;mouse[1]=e.clientY;touchMap()});$('stage').addEventListener('gesturechange',e=>{e.preventDefault();zq-=Math.log(e.scale/g);g=e.scale;orbitBy((e.rotation-rot)*4,0);rot=e.rotation});$('stage').addEventListener('gestureend',e=>e.preventDefault())}
// zoom glides, and on the map it heads for the pointer
function glide(dt){if(!zq)return;const s=Math.abs(zq)<.002?zq:zq*(calm.matches?1:1-Math.exp(-dt/55));zq-=s;dirty=true;
 if(close){const v=cd*Math.exp(s);if(v>.05&&s>0&&!tween){back(2200);return}cd=clamp(v,.0032,.05);return}
 if(hiking&&!free){hd=clamp(hd*Math.exp(s),.18,Math.max(4,U.look*7));return}
 const d=reach(),f=clamp(d*Math.exp(s),ctl.minDistance,ctl.maxDistance)/d,p=hit(mouse[0],mouse[1])||ctl.target.clone();lift*=f;for(const v of[cam.position,ctl.target])v.sub(p).multiplyScalar(f).add(p)}
ctl.addEventListener('start',()=>{loose=true});ctl.addEventListener('change',()=>{dirty=true;if(down&&loose)hint()});onDetail(()=>dirty=true);

// the canvas fills the window; the picture is shifted clear of the text
function size(smooth){const w=innerWidth,h=innerHeight,sm=w<800,sheet=$('app').classList.contains('open')?h*.56:206;
 aim.l=!sm&&!hiking&&!wide?$('picker').offsetWidth:0;aim.b=hiking?$('hike').offsetHeight-44:sm?sheet-20:0;if(!hiking)$('app').style.setProperty('--b',(sm?aim.b:0)+'px');
 if(w!==view.w||h!==view.h){view.w=w;view.h=h;R.setSize(w,h,false);cam.aspect=w/h}if(smooth!==1)Object.assign(view,aim);frameUp();cam.updateProjectionMatrix();dirty=true}
addEventListener('resize',()=>{size();if(tween){tween.l=aim.l;tween.b=aim.b}if(!hiking&&!tween&&!loose)fly(sel<0?homePose:trailPose,0)});
// if movement keeps stuttering on this device, draw fewer pixels; switched only while the view is at rest
const FULL=Math.min(devicePixelRatio,2),LOW=Math.min(FULL,1.4);let last=0,settled=0,streak=0,slow=16,ratio=FULL,seen=0;
// the hiker stands where the clock says, facing along the path and stepping at the speed actually walked
let ticked=0,sunny=1,sunAt=0;const foot=new T.Vector3(),proj=new T.Vector3(),sunDir=new T.Vector3(),nor=new T.Vector3();
function person(now){const dist=reach();if(!U||!hiking||dist>.15)return;/* the sphere view never comes closer than .18 */const dt=Math.min((now-ticked)/1000,.1);ticked=now;
 along(U.Q,t,foot);foot.y=ground(foot.x,foot.z);const e=.0015/A.k,a=along(U.Q,t-e),b=along(U.Q,t+e),l=Math.hypot(b.x-a.x,b.z-a.z)||1,s=.001;
 const i=clamp(Math.floor(t*(A.t.length-1)),0,A.t.length-2),pace=run?.since&&t<1?A.k*1e6/(A.t.length-1)/((A.t[i+1]-A.t[i])*total()):0;
 sunDir.copy(sun.position).sub(sun.target.position).normalize();nor.set(ground(foot.x-s,foot.z)-ground(foot.x+s,foot.z),2*s,ground(foot.x,foot.z-s)-ground(foot.x,foot.z+s)).normalize();
 // is the spot in the shade of a mountain?
 if(now-sunAt>700){sunAt=now;sunny=1;for(let d=.03;d<9;d*=1.18){const y=foot.y+sunDir.y*d;if(y>4)break;if(y+.004<ground(foot.x+sunDir.x*d,foot.z+sunDir.z*d)){sunny=0;break}}}
 man.move({dt,pace,slope:(ground(b.x,b.z)-ground(a.x,a.z))/l,heading:Math.atan2(b.x-a.x,b.z-a.z)});man.draw(R,cam,foot,sunDir,nor,sunny,clamp((.12-dist)/.08,0,1));if(!man.resting)dirty=true}
// from afar a sphere marks the hiker; coming close it shrinks away into the figure
function mark(dist){bead.visible=!!U&&H>.02;const m=$('meet');let on=false;if(bead.visible){along(U.Q,t,bead.position);bead.position.y=ground(bead.position.x,bead.position.z)+.0012;const d=bead.position.distanceTo(cam.position),px=2*Math.tan(cam.fov*Math.PI/360)*d/view.h,k=clamp((dist-.02)/.16,0,1);
  proj.copy(bead.position).project(cam);const x=(proj.x+1)/2*view.w,y=(1-proj.y)/2*view.h;on=hiking&&!close&&!tween&&proj.z<1&&x>0&&x<view.w&&y>0&&y<view.h-view.b-10;spotAt[0]=x;spotAt[1]=y;
  const r=px*10*H*k;bead.visible=r>1e-7;bead.scale.setScalar(Math.max(r,1e-7));toward.copy(cam.position).sub(bead.position).normalize();bead.position.addScaledVector(toward,Math.min(d*.3,pen.uK.value+r));if(on)m.style.transform=`translate(${(x-24).toFixed(1)}px,${(y-24).toFixed(1)}px)`}
 spotAt[2]=on;m.classList.toggle('on',on)}
const toward=new T.Vector3();
function frame(now){requestAnimationFrame(frame);if(ratio>LOW&&seen>90&&slow>27&&now-last>400){ratio=LOW;R.setPixelRatio(LOW);dirty=true}
 if(run&&hiking){hud();walk();idle()}
 if((!hiking||free)&&!tween){ctl.update();
  if(loose){const q=ctl.target,x=clamp(q.x,-62,62)-q.x,z=clamp(q.z,-52,52)-q.z,y=(ground(q.x,q.z)+lift-q.y)*.12;if(Math.abs(x)+Math.abs(z)>0||Math.abs(y)>.0008){q.x+=x;q.z+=z;q.y+=y;cam.position.x+=x;cam.position.z+=z;cam.position.y+=y;dirty=true}
   const f=ground(cam.position.x,cam.position.z)+Math.min(.12,reach()*.1);if(cam.position.y<f){cam.position.y=f;dirty=true}}}
 const dt=now-(settled||now);settle(Math.min(dt,50));settled=now;
 glide(Math.min(dt,50));
 if(!dirty&&!tween){streak=0;return}dirty=false;if(streak++>2){seen++;slow+=(Math.min(now-last,50)-slow)*.03}last=now;dirty=false;
 if(tween)step(now);else if(hiking&&!free){const g=hikePose();cam.position.copy(g.p);ctl.target.copy(g.q)}
 cam.lookAt(ctl.target);const q=ctl.target,dist=reach(),out=7.8*mix(1,U?clamp(A.sc,1,2):1,H)+.5*Math.max(0,dist-14);
 // sharpen the ground where we are, or where we are flying to
 const g=tween?.g,G=g&&g.p.distanceTo(g.q)<46?g:null,ch=G?detail(G.q.x,G.q.z,G.p.distanceTo(G.q),9,true):detail(q.x,q.z,dist,out,!!tween);
 if(ch){redrape(ch);if(U)U.drape();lit&&(lit.force=true)}
 uni.uC.value.set(q.x,q.z);uni.uF.value.set(out*.59,out);uni.uM.value=clamp((dist-22)/30,0,1);showEdges(uni.uM.value<1);
 const air=hiking||H>.01?Math.max(dist,1.1):dist,deep=clamp(1-(dist-.01)/.6,0,1);cam.fov=lens(dist);{const k=clamp((.3-dist)/.27,0,1);uni.uDark.value=mix(1,.34,k);sun.intensity=mix(5.2,3.4,k)}S.fog.near=mix(air*1.3,2.2,deep);S.fog.far=mix(air*mix(6,5.5,H),8.5,deep);cam.near=dist<.1?Math.max(.0004,dist*.05):clamp(dist*.02,.002,4);cam.far=dist*5+60;cam.updateProjectionMatrix();light(dist,out);
 net.visible=H<.99;web.uO.value=(1-H)*glow*mix(.62,.42,clamp((dist-20)/100,0,1));web.uK.value=.05+dist*.006;
 const r=clamp(view.h*.0024,1.5,2.4),me=clamp((.12-dist)/.08,0,1);pen.uV.value.set(view.w,view.h);pen.uK.value=mix(.012,.003,me)+dist*.008;pen.uFog.value.set(S.fog.near,S.fog.far);pen.uGap.value=me>0?.14:0;if(U){along(U.Q,t,pen.uMe.value);U.near(hiking&&me>0?t:null);U.m.visible=grow>.02;U.uni.uR.value=r*grow;U.uni.uT.value=t;U.uni.uDim.value=H;U.uni.uEase.value=mix(dist*.014,.012,me)/A.k}for(const d of dying)d.U.uni.uR.value=r*d.k;if(hover)hover.U.uni.uR.value=r*.7;
 cam.updateMatrixWorld();labels(dist);mark(dist);$('nav').inert=$('side').inert=hiking;$('home').hidden=sel<0&&dist>homeD*.8;
 R.render(S,cam);person(now)}
if(/Mac/.test(navigator.platform))document.querySelector('#hint .m').textContent='Swipe to move, pinch to zoom, Option-swipe to tilt';
search();list();size();showTowns(towns);{const g=homePose();cam.position.copy(g.p);ctl.target.copy(g.q);az=sunFor(g.p,g.q)}
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&at(o.id)&&o.pace>0&&o.done>=0){run=o;enter(0);if(o.since)awake(true)}}catch(e){console.warn(e)}
// draw everything once, unseen, so nothing has to be prepared in the middle of a flight
{const f=sample(),o=thread(path(0));cam.lookAt(ctl.target);R.shadowMap.needsUpdate=true;R.render(S,cam);f();o.free()}
// opening: the map fades in while the camera comes closer, then the side bar follows. A hike in progress opens directly
const open=()=>{const a=$('app').classList;a.add('arriving');a.remove('intro');setTimeout(()=>a.remove('arriving'),1300)};
if(hiking||calm.matches){open();$('app').classList.add('ready');requestAnimationFrame(frame)}
else{const o=orbit(cam.position,ctl.target),d=o.d*1.7,e=Math.min(1.35,o.e+.22);cam.position.set(ctl.target.x+Math.sin(o.a)*Math.cos(e)*d,ctl.target.y+Math.sin(e)*d,ctl.target.z+Math.cos(o.a)*Math.cos(e)*d);
 // one frame at rest first, so the movement starts smoothly
 requestAnimationFrame(n=>{frame(n);requestAnimationFrame(()=>{$('app').classList.add('ready');fly(homePose,2800);if(tween)tween.opening=true;ctl.maxDistance=homeD*1.75;setTimeout(open,1900);setTimeout(()=>{if(reach()<homeD*1.25)ctl.maxDistance=homeD*1.25},3200)})})}


