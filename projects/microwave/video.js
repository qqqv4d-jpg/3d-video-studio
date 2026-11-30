import * as T from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import {
  V, lerp, clamp, smooth, rng, mat, glow, group, mesh, box, ell, cyl, rod,
  path, ring, edgeBox, texture, stainless, graphite, ceramic, pizza,
  pizzaSection, microwave, detailCavity, magnetron
} from './models.js';

const W=1080,H=1920,FPS=30;
const timeline=await fetch('./timeline.json').then(r=>r.json());
const starts=timeline.map(row=>Math.round(row[0]/.90*FPS));
const end=35*FPS;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
renderer.setSize(W,H,false);
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.19;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.BasicShadowMap;
renderer.shadowMap.autoUpdate=false;
const output=document.createElement('canvas');
output.width=W;output.height=H;
document.body.append(output);
const ctx=output.getContext('2d',{alpha:false});
const camera=new T.PerspectiveCamera(40,W/H,.035,100);
const cameraTarget=V(0,0,0);
const sunColor=0xffe6c6;
const blue=0x1283ff, blueWhite=0xbaf5ff, orange=0xff760e;

const lightMap=texture((g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#55697d');grad.addColorStop(.31,'#b1d0ed');
  grad.addColorStop(.49,'#ebd9c8');grad.addColorStop(.57,'#5b6174');grad.addColorStop(1,'#213044');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.fillStyle='#ffead8';g.fillRect(24,60,106,65);
  g.fillStyle='#d3eaff';g.fillRect(341,68,124,27);
  g.fillStyle='#758da5';g.fillRect(187,79,56,40);
},512,256);
lightMap.mapping=T.EquirectangularReflectionMapping;
const pmrem=new T.PMREMGenerator(renderer);
const environment=pmrem.fromEquirectangular(lightMap).texture;
pmrem.dispose();

const shadowDecal=texture((g,w,h)=>{
  const a=g.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
  a.addColorStop(0,'#020913ad');a.addColorStop(.38,'#02091375');a.addColorStop(1,'#02091300');
  g.fillStyle=a;g.fillRect(0,0,w,h);
},128);
const auraMap=texture((g,w,h)=>{
  const a=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  a.addColorStop(0,'#ffffff');a.addColorStop(.16,'#ffffffbb');
  a.addColorStop(.42,'#ffffff36');a.addColorStop(1,'#ffffff00');
  g.fillStyle=a;g.fillRect(0,0,w,h);
},128);
function aura(parent,x,y,z,size,color,opacity=.65){
  const m=new T.SpriteMaterial({map:auraMap,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(size,size,1);parent.add(o);return o;
}
function decal(parent,x,y,z,w,h,m){
  const o=mesh(parent,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=-Math.PI/2;return o;
}
function contact(parent,x,y,z,w,d){
  return decal(parent,x,y,z,w,d,new T.MeshBasicMaterial({map:shadowDecal,transparent:true,depthWrite:false}));
}
const speckle=texture((g,w,h)=>{
  const r=rng(43);g.fillStyle='#c9b9a2';g.fillRect(0,0,w,h);
  for(let i=0;i<4200;i++){
    const a=r();g.fillStyle=a>.44?'rgba(246,239,222,.26)':'rgba(72,59,46,.18)';
    const x=r()*w,y=r()*h;g.beginPath();g.ellipse(x,y,.4+r()*2,.45+r()*1.45,r()*6,0,7);g.fill();
  }
},384);
const wood=texture((g,w,h)=>{
  const r=rng(92);g.fillStyle='#bc8b5a';g.fillRect(0,0,w,h);
  for(let i=0;i<680;i++){
    const y=r()*h,x=r()*w;
    g.strokeStyle=r()>.5?'#5e3b2216':'#f0ceaa27';g.lineWidth=.2+r()*2;
    g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+45,y-12*r(),x+150,y+4*r(),x+260,y+2);g.stroke();
  }
},384,192);
const slate=mat(0x619ac7,.70,.06),gridColor=glow(0x83aacc,.22);
function stage(tech=true,floor=-1.52,shadow=false) {
  const s=new T.Scene();
  s.background=new T.Color(0x7fbfeb);
  s.fog=new T.FogExp2(0x87c3eb,tech?.055:.025);
  s.environment=environment;s.environmentIntensity=tech?.82:.70;
  s.add(new T.HemisphereLight(0xe4f6ff,tech?0x5a7495:0xb8a78a,tech?1.08:1.52));
  const sun=new T.DirectionalLight(sunColor,tech?2.23:2.70);sun.position.set(-5.4,8.5,4.7);s.add(sun);
  const fill=new T.DirectionalLight(tech?0x6bbaff:0xc7e9e9,tech?1.25:.72);fill.position.set(6,3,-4);s.add(fill);
  if(shadow) {
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:1,far:23});
    sun.shadow.normalBias=.023;sun.shadow.bias=-.0002;
    sun.shadow.target=sun.target;
  }
  if(tech){
    box(s,140,.07,140,slate,0,floor-.05,0,0).receiveShadow=true;
    const points=[];
    for(let i=-16;i<=16;i++){points.push(i,floor, -16,i,floor,16,-16,floor,i,16,floor,i);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    s.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:gridColor.color,opacity:.22,transparent:true})));
  }
  return s;
}
function cam(u,from,to,lookFrom=[0,0,0],lookTo=lookFrom){
  camera.position.set(...from).lerp(V(...to),u);
  cameraTarget.set(...lookFrom).lerp(V(...lookTo),u);
  camera.lookAt(cameraTarget);
}

const fieldPale=glow(blueWhite);
const copperGlow=glow(orange);
const dots=new T.SphereGeometry(1,16,12);
function movingDot(parent,x,y,z,r,material=fieldPale){
  const p=mesh(parent,dots,material,x,y,z);p.scale.setScalar(r);return p;
}
// A stream of wave crests; arrows and pulse trails visualize the field at a much slower rate.
function wave(parent,start,finish,{count=6,amplitude=.19,axis='y',speed=1,fadeDepth=false}={}){
  const a=V(...start), b=V(...finish), length=a.distanceTo(b), forward=b.clone().sub(a).normalize();
  const up=V(...(axis==='y'?[0,1,0]:[0,0,1]));
  const sideways=forward.clone().cross(up).normalize();
  const pointCount=40;
  const curve=new Float32Array(pointCount*3);
  for(let i=0;i<pointCount;i++)a.clone().lerp(b,i/(pointCount-1)).toArray(curve,i*3);
  const lineGeo=new LineGeometry().setPositions(curve);
  const lineMaterial=new LineMaterial({color:0x1465da,linewidth:4,transparent:true,opacity:.92});
  lineMaterial.resolution.set(W,H);
  const line=new Line2(lineGeo,lineMaterial);
  line.frustumCulled=false;parent.add(line);
  const particles=Array.from({length:count},()=>({
    core:movingDot(parent,0,0,0,.043),halo:aura(parent,0,0,0,.51,blue,.56)
  }));
  function point(out,p,t){
    return out.copy(a).addScaledVector(forward,p*length)
      .addScaledVector(up,Math.sin(p*length*6.2-t*10.8*speed)*amplitude)
      .addScaledVector(sideways,Math.sin(p*length*3.1-t*6*speed)*amplitude*.20);
  }
  const current=new T.Vector3();
  return (t) => {
    for(let i=0;i<pointCount;i++){
      point(current,i/(pointCount-1),t).toArray(curve,i*3);
    }
    const start=lineGeo.attributes.instanceStart,end=lineGeo.attributes.instanceEnd;
    for(let i=0;i<pointCount-1;i++){
      start.setXYZ(i,curve[i*3],curve[i*3+1],curve[i*3+2]);
      end.setXYZ(i,curve[i*3+3],curve[i*3+4],curve[i*3+5]);
    }
    start.data.needsUpdate=true;
    particles.forEach(({core,halo},i)=>{
      const p=(i/count+t*.61*speed)%1;
      point(core.position,p,t);halo.position.copy(core.position);
      const envelope=Math.sin(p*Math.PI)**.38*(fadeDepth?Math.exp(-p*3):1);
      halo.material.opacity=.55*envelope;core.scale.setScalar(.022+.048*envelope);
    });
  };
}
function arrow(parent,size,color){
  const material=glow(color);
  const g=group(parent);
  cyl(g,.025*size,.025*size,.72*size,material,0,-.045*size,0,12);
  mesh(g,new T.ConeGeometry(.103*size,.28*size,22),material,0,.44*size,0);
  return g;
}

function kitchen(){
  const s=stage(false,-2,true);
  box(s,17,.15,16,mat(0xd0ad7b,.66,0,{map:wood}),0,-1.27,0).receiveShadow=true;
  const tile=mat(0x99cdeb,.35), grout=mat(0xc1e2f0,.79);
  box(s,17,7,.2,grout,0,1.8,-2.61).receiveShadow=true;
  for(let y=0;y<8;y++)for(let x=0;x<17;x++){
    if(x>=3&&x<=7&&y>=3)continue;
    const t=box(s,.78,.40,.061,tile,(x-8)*.80+(y%2)*.40,-.18+y*.42,-2.484,.012);
    t.receiveShadow=true;
  }
  const window=group(s,-3.23,2.91,-2.422);
  box(window,3.98,2.45,.12,mat(0xb2deee,.38));
  const view=texture((g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#71bfe8');sky.addColorStop(1,'#f8f2d5');
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.fillStyle='#e6f4f4';g.beginPath();g.ellipse(w*.5,h*.25,w*.22,h*.075,-.15,0,7);g.fill();
    const r=rng(90);
    for(let i=0;i<64;i++){g.fillStyle=i%2?'#7aa178':'#91b38f';g.beginPath();g.ellipse(r()*w,h*(.78+r()*.29),40+r()*52,18+r()*52,r()*6,0,7);g.fill();}
  },480,260);
  box(window,3.85,2.35,.012,new T.MeshBasicMaterial({map:view}),0,0,.079,0);
  for(const x of [-2,0,2])box(window,.108,2.52,.17,ceramic,x,0,.16,.016);
  for(const y of [-1.25,0,1.25])box(window,4.1,.11,.17,ceramic,0,y,.16,.016);
  box(window,4.24,.10,.36,ceramic,0,-1.29,.22);
  const cabinet=mat(0xe5d6be,.52,0,{map:wood}), cabRim=mat(0xc39c73,.54,0,{map:wood});
  for(let i=0;i<7;i++){
    const x=(i-3)*1.47;
    box(s,1.437,1.49,1.89,cabRim,x,-.57,-1.13);
    box(s,1.36,1.34,.067,cabinet,x,-.57,-.15);
    box(s,1.16,1.13,.027,cabRim,x,-.58,-.105);
    box(s,1.09,1.06,.029,cabinet,x,-.58,-.08);
    box(s,.34,.047,.07,stainless,x,.00,-.034);
  }
  const top=mat(0xf6e6cb,.43,0,{map:speckle,bumpMap:speckle,bumpScale:.011});
  const worktop=box(s,10.48,.18,2.35,top,0,.23,-1.03,.049);worktop.receiveShadow=true;
  const appliance=microwave(s,{shell:true,door:true});
  appliance.g.position.set(.03,.52,-1.03);
  appliance.g.scale.setScalar(.83);
  const slice=pizza(appliance.plate,0,.044,0,.79);
  slice.rotation.y=-.23;
  appliance.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  for(const moving of [appliance.hinge,appliance.plate])moving.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  renderer.shadowMap.needsUpdate=true;
  const plateShadow=contact(s,-.30,.325,.69,2.7,1.45);
  return {s,update(t,u){
    const insert=smooth(u/.62), closing=smooth((u-.62)/.32);
    appliance.plate.position.z=lerp(2.42,0,insert);
    appliance.plate.position.y=.25+.10*(1-insert);
    plateShadow.position.z=lerp(.96,-1.03,insert);
    appliance.hinge.rotation.y=-1.98*(1-closing);
    const focusOnSlice=1-smooth((u-.49)/.45);
    camera.position.set(
      lerp(1.63,1.54,u),
      lerp(3.60,2.48,u)+.52*(1-focusOnSlice),
      lerp(4.10,3.61,u)+5.04*(1-focusOnSlice)
    );
    camera.lookAt(
      lerp(.02,-.29,focusOnSlice),
      lerp(1.30,.65,focusOnSlice),
      lerp(-.22,appliance.plate.position.z*.83-1.03,focusOnSlice)
    );
  }};
}

function source(){
  const s=stage(true,-1.28);
  const appliance=microwave(s,{shell:false,plateOn:true,cut:true});
  appliance.g.position.set(-.42,-.65,0);pizza(appliance.plate,0,.047,0,.73);
  const source=magnetron(s);
  source.g.position.set(1.33,.68,-.58);source.g.scale.setScalar(.53);
  edgeBox(s,4.17,2.12,2.43,0x829cac,-.42,.39,0,.64);
  const wireRed=mat(0xff694e,.43);
  const wireBlack=mat(0x243959,.38);
  path(s,[V(1.20,.12,-.56),V(1.16,-.18,-.56),V(1.38,-.31,-.42),V(1.40,-.44,.45),V(1.19,-.25,.78)],.047,wireRed);
  path(s,[V(1.43,.12,-.56),V(1.56,-.11,-.56),V(1.67,-.29,-.40),V(1.62,-.41,.33),V(1.59,-.26,.78)],.037,wireBlack);
  box(s,.73,.11,.53,stainless,1.25,1.25,-.61);
  const al=aura(s,1.31,.99,-.48,1.76,orange,.54);
  const band=ring(s,.72,.026,copperGlow,1.33,.21,-.57);band.rotation.x=-Math.PI/2;
  contact(s,-.45,-1.27,0,5.3,3.1);
  return {s,update(t,u){
    al.material.opacity=(.28+.19*Math.sin(t*7)**2)*smooth(u*6);
    band.scale.setScalar(.83+.12*Math.sin(t*7)**2);
    cam(u,[4.64,4.35,10.22],[5.16,4.03,7.1],[.44,.50,0],[1.11,.66,-.28]);
  }};
}

function magnetronShot(mode){
  const s=stage(true,-.93);
  const assembly=magnetron(s,{open:true});
  contact(s,0,-.922,0,3.5,3.5);
  const radial=[];
  const particles=Array.from({length:17},()=>movingDot(assembly.g,0,0,0,.04));
  const halos=Array.from({length:6},()=>aura(assembly.g,0,0,0,.29,blue,.50));
  if(mode==='generate'){
    for(let i=0;i<4;i++){
      const o=ring(s,.90,.021,glow(blue,.70),0,.35,0);o.rotation.x=-Math.PI/2;radial.push(o);
    }
  } else {
    const guidePoints=[];
    for(let i=0;i<=52;i++){
      const a=i/52*Math.PI*1.37;
      guidePoints.push(V(.442*Math.cos(a),.18,.442*Math.sin(a)));
    }
    path(s,guidePoints,.014,glow(blue,.55),65);
  }
  return {s,update(t,u){
    particles.forEach((p,i)=>{
      const a=t*3.6+i*Math.PI*2/particles.length;
      const r=.377+.067*Math.sin(i*2.39+t*2.8);
      p.position.set(Math.cos(a)*r,.02+.11*Math.sin(t*7.8+i*2.4),Math.sin(a)*r);
      p.scale.setScalar(.027+.012*Math.sin(i+t*7)**2);
    });
    halos.forEach((o,i)=>o.position.copy(particles[i*2].position));
    assembly.cavities.forEach((o,i)=>{
      const pulse=Math.sin(t*12+(mode==='generate'?i*Math.PI:i*1.1));
      o.material.opacity=.22+.59*pulse*pulse;
      o.scale.setScalar(.91+.15*pulse*pulse);
    });
    radial.forEach((o,i)=>{
      const p=(t*1.48+i/4)%1;
      o.position.y=.38+p*1.12;
      o.scale.setScalar(.49+p*1.24);
      o.material.opacity=(1-p)*.67;
    });
    if(mode==='generate')cam(u,[.9,3.3,6.45],[-1.85,3.38,5.85],[0,.32,0],[0,.38,0]);
    else cam(u,[2.65,4.4,5.8],[-1.85,5.02,4.66],[0,.06,0],[0,.09,0]);
  }};
}

function waveguide(){
  const s=stage(true,-1.35);
  const appliance=microwave(s,{shell:false,cut:true});
  appliance.g.position.set(-.55,-.89,-.21);
  pizza(appliance.plate,0,.047,0,.73);
  const m=magnetron(s);m.g.position.set(1.30,.65,-.69);m.g.scale.setScalar(.49);
  const g=group(s,.43,1.28,-.67);
  box(g,1.77,.066,.60,stainless,0,-.22,0);
  box(g,1.77,.53,.065,stainless,0,.02,-.30);
  box(g,1.77,.062,.64,mat(0x6f96ac,.25,.5,{transparent:true,opacity:.24,depthWrite:false}),0,.28,0);
  box(g,.066,.53,.63,stainless,.91,.02,0);
  edgeBox(g,1.84,.55,.65,0x86b9c9,0,.024,0,.85);
  box(g,.60,.48,.06,stainless,-1.20,-.26,-.30);
  box(g,.055,.47,.60,stainless,-1.47,-.27,0);
  edgeBox(g,.62,.48,.64,0x86b9c9,-1.19,-.25,0,.83);
  const wav=wave(g,[.87,.02,.025],[-1.20,.02,.025],{amplitude:.14});
  const drop=wave(g,[-1.21,.04,.03],[-1.21,-1.03,.05],{axis:'z',amplitude:.09,count:4});
  const entrance=aura(s,-.78,.76,-.60,1.38,blue,.47);
  contact(s,-.52,-1.34,0,5.3,3.3);
  return {s,update(t,u){
    wav(t);drop(t+.19);entrance.material.opacity=.18+.40*Math.sin(t*9)**2;
    cam(u,[-1.78,4.44,10.98],[.36,3.17,8.70],[.08,.32,-.24],[-.40,.56,-.34]);
  }};
}

const vaporPlane=new T.PlaneGeometry(1,1);
const vaporVertex=`
  varying vec2 uvHere;
  void main(){
    uvHere=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const vaporFragment=`
  uniform float age, density, phase;
  varying vec2 uvHere;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float grain(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 p=uvHere*2.-1.;
    vec2 q=vec2(p.x*3.+phase,p.y*3.4-age*2.9);
    float curl=(grain(q*1.14)-.5)*.49+sin(p.y*4.+age*4.+phase)*.22;
    float plume=p.x-curl;
    float n=.62*grain(q)+.26*grain(q*2.16)+.12*grain(q*4.06);
    float side=1.-smoothstep(.07,.89,abs(plume));
    float cap=smoothstep(-1.,-.51,p.y)*(1.-smoothstep(.47,1.,p.y));
    float a=side*cap*smoothstep(.22,.75,n)*density;
    gl_FragColor=vec4(mix(vec3(.77,.84,.91),vec3(1.,.959,.86),n),a);
  }`;
function pizzaSteam(s,food,{count=9,strength=1}={}){
  const r=rng(613);
  const wisps=Array.from({length:count},(_,i)=>{
    const material=new T.ShaderMaterial({
      vertexShader:vaporVertex,fragmentShader:vaporFragment,
      transparent:true,depthWrite:false,
      uniforms:{age:{value:0},density:{value:0},phase:{value:r()*35}}
    });
    const sprite=mesh(s,vaporPlane,material);
    const z=lerp(-.68,.37,r());
    const from=V((r()-.5)*(.62-z*.46),.175,z);
    return {sprite,from,phase:i/count,drift:(r()-.35)*.38};
  });
  const point=V(0,0,0);
  return (t,heat)=>{
    food.updateWorldMatrix(true,false);
    for(const {sprite,from,phase,drift} of wisps){
      const p=(phase+t*.98)%1;
      point.copy(from).applyMatrix4(food.matrixWorld);
      const curl=Math.sin(p*7+phase*13)*.11*p;
      sprite.position.copy(point).add(V(curl+drift*p*p,.035+p*.98,p*.14));
      sprite.quaternion.copy(camera.quaternion);
      sprite.rotateZ(curl*.95+drift*.35);
      sprite.scale.set(.20+p*.56,.22+p*.62,1);
      sprite.material.uniforms.age.value=p;
      sprite.material.uniforms.density.value=strength*heat*smooth(p/.23)*smooth((1-p)/.31);
    }
  };
}

function heatingShot(){
  const s=new T.Scene();
  s.background=new T.Color(0x171f29);
  s.environment=environment;
  s.environmentIntensity=.39;
  s.add(new T.HemisphereLight(0xffead1,0x535f70,.85));
  const appliance=microwave(s,{shell:false});
  detailCavity(appliance.g);
  const food=pizza(appliance.plate,0,.039,-.015,.78,true);
  food.rotation.y=-.31;
  const cheeseMaterial=food.userData.cheese;
  const coolColor=new T.Color(0xe4ddca);
  const hotColor=new T.Color(0xffdfa0);
  const lamp=new T.PointLight(0xffc387,9.2,5,2);
  lamp.position.set(.56,1.57,-.79);
  s.add(lamp);
  const fill=new T.DirectionalLight(0xb7d8ff,1.10);
  fill.position.set(-1.6,2.1,3.3);
  s.add(fill);
  const cheeseLight=new T.PointLight(0xffdca9,3.2,3,2);
  cheeseLight.position.set(-.6,.89,.73);
  s.add(cheeseLight);
  contact(food,0,-.026,0,1.42,1.95);
  const steam=pizzaSteam(s,food,{count:13,strength:.78});
  const condensation=mat(0xc0ccd6,.18,.18,{transparent:true,opacity:0,depthWrite:false});
  const beadRandom=rng(404);
  for(let i=0;i<48;i++){
    const x=-1.05+beadRandom()*1.95,y=.75+beadRandom()*.69;
    const size=.004+beadRandom()*.007;
    ell(s,x,y,-.968,size,size*(.85+beadRandom()*.74),size*.50,condensation);
  }
  const glaze=mat(0xe4a25a,.17,0,{transparent:true,opacity:.65,depthWrite:false});
  const crackle=mat(0xffde9d,.19);
  const r=rng(232);
  const grease=[];
  for(let i=0;i<33;i++){
    const z=-.65+r()*1.20,x=(r()-.5)*(.77-z*.59);
    const drop=ell(food,x,.144,z,.013,.004,.013,glaze);
    grease.push({drop,size:.007+r()*.017,when:.08+r()*.55});
  }
  const bubbles=[
    [-.18,.13,.39],[.085,-.25,.62],[-.20,-.42,.82],[.18,.17,1.07],
  ].map(([x,z,burst])=>({drop:ell(food,x,.145,z,.029,.008,.024,crackle),burst}));
  return {s,update(t,u){
    const heat=smooth(u/.86);
    appliance.plate.rotation.y=lerp(.10,-.58,u);
    cheeseMaterial.roughness=lerp(.59,.31,heat);
    cheeseMaterial.color.copy(coolColor).lerp(hotColor,heat);
    cheeseLight.intensity=lerp(2.4,4.25,heat);
    condensation.opacity=.39*smooth((u-.22)/.6);
    grease.forEach(({drop,size,when})=>{
      const oil=smooth((u-when)/.28);
      drop.visible=oil>.01;
      drop.scale.set(size*(.6+oil),size*.29*oil,size*(.85+oil*.3));
    });
    bubbles.forEach(({drop,burst})=>{
      const p=clamp((t-(burst-.21))/.21);
      const rise=t<burst?Math.sin(p*Math.PI*.5):1-smooth((t-burst)/.064);
      drop.visible=rise>.02;
      drop.scale.set(.026+.017*rise,.004+.030*rise,.022+.011*rise);
      drop.position.y=.142+.015*rise;
    });
    cam(u,[.42,1.10,3.67],[-.54,.79,3.06],[-.32,.56,-.11],[-.34,.58,-.16]);
    steam(t,heat);
  }};
}

function ovenShot(mode){
  const s=stage(true,-1.06);
  const a=microwave(s,{shell:false,cut:true});
  a.g.position.set(.20,-.76,0);
  const food=pizza(a.plate,mode==='spin'?.32:0,.046,-.04,mode==='spin'?.60:.74);
  contact(s,.10,-1.045,0,4.8,2.7);
  const steam=mode==='reflect'?null:pizzaSteam(s,food,{count:6,strength:.20});
  const waveUpdates=[];
  const pattern=group(a.g,-.37,.223,0);
  const spots=[];
  if(mode==='reflect'){
    const ghost=new T.MeshStandardMaterial({color:0x97bdd3,metalness:.34,roughness:.36,transparent:true,opacity:.22,depthWrite:false});
    box(a.g,.036,1.76,2.1,ghost,1.18,1.02,0);
    edgeBox(a.g,.036,1.76,2.1,0x7094ad,1.18,1.02,0,.68);
    const points=[[1.03,1.54,-.69],[-1.88,1.23,.50],[.96,.97,.74],[-1.52,.59,-1.00],[.64,.42,.49]];
    for(let i=0;i<points.length-1;i++){
      waveUpdates.push(wave(a.g,points[i],points[i+1],{count:5,amplitude:.105,speed:1}));
      if(i){
        const p=points[i];
        const gl=aura(a.g,...p,.62,blue,.76);
        const spark=ell(a.g,...p,.061,.061,.061,fieldPale);
        spots.push([gl,spark]);
      }
    }
  }else{
    for(let i=0;i<10;i++){
      const row=Math.floor(i/5),col=i%5;
      const x=-1.24+col*.633,z=-.46+row*.88;
      const hot=[0,2,4,6,8].includes(i);
      const color=hot?orange:blue;
      const hotspot=decal(pattern,x,.014,z,.91,.73,
        new T.MeshBasicMaterial({map:auraMap,color,opacity:.65,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      const outline=ring(pattern,.174,.015,glow(color,.77),x,.105,z);
      outline.rotation.x=-Math.PI/2;
      if(mode==='spots'){
        const stem=rod(pattern,V(x,.095,z),V(x,hot?.97:.41,z),.018,glow(color,.61),12);
        const tip=movingDot(pattern,x,hot?.97:.41,z,.052,glow(color));
        const halo=aura(pattern,x,tip.position.y,z,hot?.68:.43,color,.48);
        spots.push([hotspot,halo,stem,tip]);
      }else spots.push([hotspot,outline]);
    }
  }
  return {s,update(t,u){
    waveUpdates.forEach((fn,i)=>fn(t-i*.16+10));
    if(mode==='reflect'){
      spots.forEach(([gl,spark],i)=>{
        const k=.3+.7*Math.sin(t*7-i*1.5)**8;
        gl.material.opacity=k*.75;spark.scale.setScalar(.026+k*.039);
      });
      cam(u,[.68,2.97,10.5],[-1.25,2.52,7.75],[-.24,.10,.04],[-.17,.23,.02]);
    }else{
      spots.forEach(([ground,light],i)=>{
        ground.material.opacity=.53+.18*Math.sin(t*6+i)**2;
        light.material.opacity=.39+.40*Math.sin(t*6+i)**2;
      });
      if(mode==='spin'){
        a.plate.rotation.y=-u*Math.PI*1.76;
        food.rotation.y=.27;
        cam(u,[3.5,6.20,7.5],[1.48,6.70,6.80],[-.15,-.13,0],[-.14,-.16,.03]);
      }else cam(u,[-2.2,5.65,8.65],[.27,5.0,7.68],[-.15,-.16,.0],[-.15,-.09,.03]);
      steam(t,1);
    }
  }};
}

const oxygen=mat(0xed644d,.31,.08),hydrogen=mat(0xe3f4fc,.29,.12),ligand=mat(0xdca59a,.37,.11);
function water(parent,x,y,z,scale=1){
  const g=group(parent,x,y,z);
  g.scale.setScalar(scale);
  ell(g,0,0,0,.24,.24,.24,oxygen);
  for(const x of [-.21,.21]){
    rod(g,V(0,0,0),V(x,.165,.035),.066,ligand);
    ell(g,x,.17,.041,.134,.134,.134,hydrogen);
  }
  return g;
}
function molecules(mode){
  const s=stage(true,-2.10);
  const r=rng(mode==='transfer'?115:218);
  const positions=[];
  if(mode==='turn')positions.push([0,0,.42],[-1.37,-.58,-.54],[1.36,.71,-.56],[1.44,-.65,-.61],[-1.50,.79,-.67]);
  else for(let j=0;j<3;j++)for(let i=0;i<4;i++)
    positions.push([(i-1.5)*1.06+(r()-.5)*.24,(j-1)*.84+(r()-.5)*.22,(r()-.48)*.8]);
  const mols=positions.map(([x,y,z],i)=>{
    const g=water(s,x,y,z,mode==='turn'&&i===0?2.05:.92);
    return {g,x,y,z,ph:r()*6.28,dist:Math.hypot(x,y)};
  });
  const arrows=[];
  if(mode!=='transfer'){
    const xList=mode==='flip'?[-1.45,-.48,.48,1.45]:[-1.57,1.57];
    for(const x of xList){
      const o=arrow(s,mode==='flip'?1.55:1.08,blue);
      o.position.set(x,mode==='flip'?.04:.02,mode==='flip'?1.15:.57);
      arrows.push(o);
    }
  }
  const pulses=[];
  if(mode==='transfer'){
    for(let i=0;i<4;i++){
      pulses.push(ring(s,.36,.025,glow(orange,.70),0,0,.29));
    }
  }
  const spark=aura(s,0,0,.11,1.7,mode==='transfer'?orange:blue,.45);
  return {s,update(t,u){
    const field=Math.tanh(2.8*Math.sin(t*8.6+.7));
    mols.forEach(({g,x,y,z,ph,dist},i)=>{
      if(mode==='turn'){
        g.rotation.z=1.18*Math.tanh(2.1*Math.sin(t*8.6+.12-i*.18));
        g.rotation.y=.29*Math.sin(t*4+ph);
        g.position.set(x+.047*Math.sin(t*7+ph),y+.043*Math.cos(t*7+ph),z);
      }else if(mode==='transfer'){
        const n=.025+.116*(.5+.5*Math.sin(t*10-dist*3.9));
        g.position.set(x+n*Math.sin(t*19+ph),y+n*Math.cos(t*16+ph),z+n*Math.sin(t*17+ph));
        g.rotation.set(t*.4+ph,.48*Math.sin(t*7+ph),.52*Math.cos(t*7+ph));
      }else{
        g.rotation.z=ph*.4+.26*Math.sin(t*5+ph);
        g.rotation.y=.35*Math.sin(t*5+ph);
      }
    });
    arrows.forEach((o,i)=>{
      o.rotation.z=mode==='flip'?Math.PI*(.50-.50*field):Math.PI*.48*field;
      o.scale.setScalar(.78+.18*Math.abs(field));o.position.y=.24+.055*Math.sin(t*8+i);
    });
    pulses.forEach((o,i)=>{
      const p=(t*1.43+i/4)%1;
      o.scale.setScalar(.48+6.6*p);o.material.opacity=(1-p)**2*.81;
    });
    spark.material.opacity=.25+.18*Math.sin(t*8.6)**2;
    if(mode==='turn')cam(u,[1.34,1.15,8.80],[-.65,.85,7.72],[0,.07,0],[0,.12,.11]);
    else cam(u,[.98,1.25,10.15],[-1.15,1.62,8.82],[0,.04,0],[0,.09,0]);
  }};
}

function sectionShot(mode){
  const s=stage(true,-1.22);
  const model=pizzaSection(s,{depth:0,conduct:1,frozen:2}[mode]);
  model.g.position.y=-.19;
  contact(s,0,-1.21,0,4.75,2.25);
  const streams=[];
  if(mode==='depth'){
    for(let i=0;i<5;i++){
      const a=.27+i*.555;
      const x=Math.cos(a),y=Math.sin(a);
      streams.push(wave(s,[x*2.13,y*1.01,.22],[x*1.30,y*.25-.08,.25],{count:5,amplitude:.054,fadeDepth:true}));
    }
  }
  const steam=pizzaSteam(s,model.g,{count:7,strength:.22});
  const cold=new T.SpriteMaterial({map:auraMap,color:blue,transparent:true,opacity:.40,depthWrite:false,blending:T.AdditiveBlending});
  const snow=[];
  const r=rng(733);
  if(mode==='frozen'){
    const ice=mat(0x97e5ff,.2,.17,{emissive:0x104770,emissiveIntensity:.3});
    for(let i=0;i<25;i++){
      const o=mesh(model.g,new T.OctahedronGeometry(.075+r()*.079),ice,(r()-.5)*1.14,.11+(r()-.5)*.12,.038+r()*.043);
      o.scale.set(.42+r()*.31,.40+r()*.44,.17);o.rotation.z=r()*Math.PI;
    }
    for(let i=0;i<13;i++){
      const o=new T.Sprite(cold);s.add(o);snow.push({o,x:(r()-.5)*2.1,ph:r(),z:.28+r()*.49});
    }
  }
  const flow=[];
  if(mode==='conduct'){
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2;flow.push({a,arrow:arrow(model.g,.35,0xffedb5)});
    }
  }
  return {s,update(t,u){
    model.interior.uniforms.time.value=t;
    model.interior.uniforms.progress.value=u;
    model.g.rotation.y=lerp(-.16,.15,u);
    snow.forEach(({o,x,ph,z},i)=>{
      const p=(ph+t*.40)%1;o.position.set(x*.40+.19*Math.sin(p*5+i),-.34+p*.40,z);
      const k=.14+.25*p;o.scale.set(k,k,1);
    });
    streams.forEach((fn,i)=>fn(t+i*.12));
    flow.forEach(({a,arrow:o},i)=>{
      const p=.22+.64*(1-((u*.75+i*.045)%1));
      const x=1.63*Math.cos(a),y=.26*Math.sin(a);
      o.position.set(x*p,.105+y*p,.095);
      o.rotation.z=Math.atan2(-y,-x)-Math.PI/2;
    });
    if(mode==='frozen')cam(u,[.80,2.05,9.12],[-.45,1.02,8.65],[0,-.02,-.40],[0,-.04,-.15]);
    else cam(u,[1.34,3.43,9.5],[-.68,2.47,8.45],[0,.0,-.32],[0,.02,-.30]);
    steam(t,mode==='depth'?.49:.88);
  }};
}

const factories={
  kitchen,source,electrons:()=>magnetronShot('electrons'),generate:()=>magnetronShot('generate'),
  guide:waveguide,reflect:()=>ovenShot('reflect'),flip:()=>molecules('flip'),turn:()=>molecules('turn'),
  transfer:()=>molecules('transfer'),warm:heatingShot,spots:()=>ovenShot('spots'),
  spin:()=>ovenShot('spin'),depth:()=>sectionShot('depth'),conduct:()=>sectionShot('conduct'),
  frozen:()=>sectionShot('frozen')
};
const scenes=new Map();
const localFont=new FontFace('Poppins','url(/node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff2)',{weight:'700'});
await localFont.load();
document.fonts.add(localFont);

function wrap(str,width,size){
  ctx.font='700 '+size+'px Poppins, sans-serif';
  const lines=[''];
  for(const word of str.split(' ')){
    const i=lines.length-1,result=lines[i]?lines[i]+' '+word:word;
    if(ctx.measureText(result).width>width&&lines[i])lines.push(word);
    else lines[i]=result;
  }
  return lines;
}
function grade(i,u){
  const vignette=ctx.createRadialGradient(W/2,H*.49,640,W/2,H*.49,1230);
  vignette.addColorStop(0,'#1c5d8600');vignette.addColorStop(1,'#335c852c');
  ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
  if(i>0&&u<.10){
    ctx.fillStyle='rgba(207,239,255,'+((1-u/.10)**3*.10)+')';
    ctx.fillRect(0,0,W,H);
  }
}
function subtitles(i) {
  const size=56,lineHeight=72;
  const lines=wrap(timeline[i][1],840,size);
  const top=1515-lines.length*lineHeight/2;
  ctx.save();
  ctx.font='700 '+size+'px Poppins, sans-serif';
  ctx.textAlign='center';
  ctx.lineWidth=8;
  ctx.lineJoin='round';
  ctx.strokeStyle='#000';
  ctx.shadowColor='#000a';
  ctx.shadowBlur=6;
  ctx.shadowOffsetY=4;
  lines.forEach((line,j)=>ctx.strokeText(line,W/2,top+j*lineHeight+50));
  ctx.shadowColor='transparent';
  ctx.fillStyle='#fff';
  lines.forEach((line,j)=>ctx.fillText(line,W/2,top+j*lineHeight+50));
  ctx.restore();
}

window.draw=(time)=>{
  const frame=Math.min(end-1,Math.max(0,Math.round(time*FPS)));
  const i=starts.findLastIndex(f=>f<=frame);
  const stop=starts[i+1]??end;
  const u=(frame-starts[i])/(stop-starts[i]-1);
  const t=(frame-starts[i])/FPS;
  const name=timeline[i][2];
  if(!scenes.has(name))scenes.set(name,factories[name]());
  const shot=scenes.get(name);
  shot.update(t,u);
  renderer.render(shot.s,camera);
  ctx.drawImage(renderer.domElement,0,0);
  grade(i,u);subtitles(i);
};
window.grab=(q=.97)=>output.toDataURL('image/jpeg',Math.max(q,.96));
window.samplesAt=()=>1;
window.shotStarts=starts;
window.draw(0);
window.ready=true;
