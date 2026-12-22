// The hiker: a chunky pictogram person made of separate rounded pieces, with a floppy hat, a backpack and a stick.
// Built in metres and shown at true size in the map
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp,mix} from './data.js';
const LEG=.33,R1=.088,HIP=.745,ARM=.205,R2=.074,STICK=1.14,GRIP=.97,REACH=.3;
export function makeHiker(){
 const S=new T.Scene(),sun=new T.DirectionalLight(0xfffaf4,2),sky=new T.HemisphereLight(0xffffff,0x8f8d88,1.7),front=new T.DirectionalLight(0xffffff,.7);S.add(sun,sky,front);S.matrixAutoUpdate=false;
 const body=new T.MeshStandardMaterial({color:0xefeadd,roughness:1}),cloth=new T.MeshStandardMaterial({color:0xcdc8ba,roughness:1}),eye=new T.MeshStandardMaterial({color:0x3a2412,roughness:.5});
 const shade=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-40,side:T.DoubleSide,stencilWrite:true,stencilRef:0,stencilFunc:T.EqualStencilFunc,stencilFuncMask:1,stencilWriteMask:1,stencilZPass:T.IncrementStencilOp});
 const joint=(p,x=0,y=0,z=0)=>{const o=new T.Object3D();o.position.set(x,y,z);p.add(o);return o},put=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.frustumCulled=false;p.add(o);return o};
 const bone=(p,len,r)=>put(p,new T.CapsuleGeometry(r,len,12,28),body,0,-len/2);
 // faces +z, y up, feet at 0
 const root=joint(S);root.rotation.order='YXZ';const hips=joint(root,0,HIP),chest=joint(hips,0,.105);
 // torso: round shoulders, flat hem
 const pro=[[0,0]];for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;pro.push([.125+.03*Math.sin(a),.03-.03*Math.cos(a)])}for(let i=0;i<=14;i++){const a=i/14*Math.PI/2;pro.push([.02+.128*Math.cos(a),.33+.13*Math.sin(a)])}pro.push([0,.46]);
 put(chest,new T.LatheGeometry(pro.map(p=>new T.Vector2(...p)),40),body).scale.z=.82;
 const pack=put(chest,new RoundedBoxGeometry(.27,.35,.14,6,.062),cloth,0,.215,-.222);pack.rotation.x=.04;
 const head=joint(chest,0,.695);put(head,new T.SphereGeometry(.186,44,32),body);
 for(const s of[-1,1])put(head,new T.SphereGeometry(.019,16,12),eye,s*.066,.012,.17);
 // hat: a soft uneven crown on a wavy brim
 const soft=(r,h,f)=>{const s=new T.SphereGeometry(1,56,28);s.deleteAttribute('uv');s.deleteAttribute('normal');const g=mergeVertices(s,1e-4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=Math.hypot(x,z),a=Math.atan2(z,x),[k,up]=f(a,q);p.setXYZ(i,x*r*k,y*h+up,z*r*k)}g.computeVertexNormals();return g};
 const hat=joint(head,0,.118,-.004);hat.rotation.set(-.07,.5,.07);
 put(hat,soft(.236,.03,(a,q)=>[1+.05*Math.sin(3*a+.6),q*q*(.02*Math.sin(3*a)+.012*Math.sin(2*a+1)-.012)]),body);
 put(hat,soft(.142,.088,(a,q)=>[1+.07*Math.sin(3*a+1.8),.036+q*(1-q)*.05*Math.cos(a)]),body);
 const legs=[-1,1].map(s=>{const hip=joint(hips,s*.105),knee=joint(hip,0,-LEG);bone(hip,LEG,R1);bone(knee,LEG,R1);return{hip,knee}});
 const arms=[-1,1].map(s=>{const sh=joint(chest,s*.248,.335),el=joint(sh,0,-ARM);bone(sh,ARM,R2);bone(el,ARM,R2);return{s,sh,el}});
 const stick=joint(root);put(stick,new T.CapsuleGeometry(.026,STICK-.052,8,16),body,0,STICK/2);
 let phase=.1,gait=0,lean=0,face=null,lit=1;
 // where the end of a leg (or the stick) is during the step: planted, then lifted forward
 const swing=(p,g,slope,len,high)=>{const stride=len*g;let z,lift=0;if(p<.6)z=stride*(.5-p/.6);else{const u=(p-.6)/.4,e=u*u*(3-2*u);z=stride*(-.5+e);lift=Math.sin(Math.PI*u)*(high+Math.max(0,slope)*.12)*g}return[z,lift]};
 const step=(L,p,g,slope,hy,len)=>{const[z,lift]=swing(p,g,slope,len,.07),dy=z*slope+R1+lift-hy,d=Math.min(Math.hypot(dy,z),LEG*2-.002),a=Math.acos(clamp(d/(2*LEG),0,1)),t=Math.atan2(-z,-dy);L.hip.rotation.x=t-a;L.knee.rotation.x=2*a};
 const M=new T.Matrix4(),B=new T.Matrix4(),L=new T.Vector3(),n=new T.Vector3(),C=new T.Matrix4(),v=new T.Vector3(),tip=new T.Vector3(),hand=new T.Vector3(),DOWN=new T.Vector3(0,-1,0),UP=new T.Vector3(0,1,0),bend=new T.Quaternion(),X=new T.Vector3(1,0,0);
 return{get resting(){return gait<.004},forget(){face=null},
  // dt s; pace m/s over the ground, 0 when resting; slope rise/run; heading; normal of the ground
  move({dt,pace,slope,heading}){const on=pace>0;gait=mix(gait,on?1:0,1-Math.exp(-dt/.22));if(!on&&gait<.004)gait=0;slope=clamp(slope,-.6,.6);lean=mix(lean,slope,1-Math.exp(-dt/.5));
   // steps get shorter and slower together, and always cover the ground actually walked, so the feet do not slide
   const beat=clamp(.5+.55*pace,.5,1.4),len=on?this.len=clamp(pace*.6/beat,.14,.5):this.len||.35;phase=(phase+dt*(on?pace*.6/len:0))%1;
   face=face===null?heading:face+Math.atan2(Math.sin(heading-face),Math.cos(heading-face))*(1-Math.exp(-dt/.45));
   const w=phase*Math.PI*2,g=gait,k=clamp(len/.4,.5,1),hy=HIP-.022*g*k+.014*g*k*Math.cos(2*w+.9)-Math.abs(lean)*.13*g;
   root.rotation.y=face;hips.position.set(.014*g*Math.sin(w),hy,0);hips.rotation.y=.1*g*k*Math.sin(w);
   chest.rotation.set(.05*g+.02+clamp(lean,-.25,.6)*.45*(.4+.6*g),-.18*g*k*Math.sin(w),.025*g*Math.sin(w));head.rotation.set(-chest.rotation.x*.7,.1*g*k*Math.sin(w),-.03*g*Math.sin(w));
   legs.forEach((l,i)=>step(l,(phase+i*.5)%1,g,lean,hy,len));
   {const s=Math.sin(w+Math.PI+.6),a=arms[0];a.sh.rotation.set(.02+.6*g*k*s,0,-.06);a.el.rotation.x=-.12-.3*g*(.5-.5*s)}
   // the stick is planted with the opposite foot and the arm reaches for it
   const[tz,tl]=swing((phase+.04)%1,g,lean,len,.09),A=arms[1];tip.set(.3,(REACH+tz)*lean+tl,REACH+tz);hand.set(.285,tip.y*.5+GRIP-.03*g,REACH+tz*.45);v.subVectors(hand,tip).normalize();stick.position.copy(tip);stick.quaternion.setFromUnitVectors(UP,v);hand.copy(tip).addScaledVector(v,GRIP);
   hips.updateMatrix();chest.updateMatrix();C.multiplyMatrices(hips.matrix,chest.matrix).invert();hand.applyMatrix4(C).sub(A.sh.position);const d=Math.min(hand.length(),ARM*2-.002),b=Math.acos(d/(2*ARM));A.sh.quaternion.setFromUnitVectors(DOWN,hand.normalize()).multiply(bend.setFromAxisAngle(X,b));A.el.rotation.x=-2*b},
  // foot: where the feet stand, in km; sunny 0..1
  draw(R,cam,foot,sunDir,normal,sunny,cast){lit=mix(lit,sunny,.06);sun.intensity=.2+1.8*lit;sun.position.copy(sunDir).multiplyScalar(10);front.position.copy(cam.position).sub(foot).normalize().multiplyScalar(10);
   B.makeScale(.001,.001,.001).setPosition(foot);n.copy(normal);L.copy(sunDir);const q=Math.max(.3,n.dot(L));
   // cast shadow: the same figure pressed flat along the light onto the slope it stands on
   M.set(1-L.x*n.x/q,-L.x*n.y/q,-L.x*n.z/q,n.x*.02,-L.y*n.x/q,1-L.y*n.y/q,-L.y*n.z/q,n.y*.02,-L.z*n.x/q,-L.z*n.y/q,1-L.z*n.z/q,n.z*.02,0,0,0,1);
   const auto=R.autoClear;R.autoClear=false;shade.opacity=(.12+.43*lit)*cast;S.matrix.multiplyMatrices(B,M);S.matrixWorldNeedsUpdate=true;S.overrideMaterial=shade;R.render(S,cam);S.matrix.copy(B);S.matrixWorldNeedsUpdate=true;S.overrideMaterial=null;R.render(S,cam);R.autoClear=auto}}}
