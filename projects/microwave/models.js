import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const palette = {
  steel: 0xb9c9d6, dark: 0x182b3c, navy: 0x233d56, trim: 0x33465a,
  copper: 0xe99354, gold: 0xffb358, blue: 0x5bddff, ice: 0x73ddff, white: 0xf3f6fa
};
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const lerp = (a,b,u) => a+(b-a)*u;
export const clamp = (x) => Math.min(1,Math.max(0,x));
export const smooth = (x) => {const t=clamp(x);return t*t*(3-2*t);};
export function rng(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export const mat = (color, roughness=.42, metalness=0, extra={}) =>
  new T.MeshStandardMaterial({color, roughness, metalness, ...extra});
export const glow = (color, opacity=1) => new T.MeshBasicMaterial({
  color, opacity, transparent:opacity<1, depthWrite:opacity===1
});
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
}
export function mesh(parent, geometry, material, x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material); o.position.set(x,y,z); parent.add(o); return o;
}
const boxes=new Map();
export function box(parent,w,h,d,m,x=0,y=0,z=0,r=.04){
  r=Math.min(r,w*.45,h*.45,d*.45);
  const key=[w,h,d,r].join('/');
  if(!boxes.has(key)) boxes.set(key,r>0?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d));
  return mesh(parent,boxes.get(key),m,x,y,z);
}
const sphere=new T.SphereGeometry(1,26,18);
export function ell(parent,x,y,z,rx,ry,rz,m){
  const o=mesh(parent,sphere,m,x,y,z); o.scale.set(rx,ry,rz); return o;
}
export function cyl(parent,r1,r2,h,m,x=0,y=0,z=0,n=48){
  return mesh(parent,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);
}
export function orient(o,a,b){
  o.position.copy(a).lerp(b,.5);
  o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());
  o.scale.y=a.distanceTo(b);
}
export function rod(parent,a,b,r,m,n=12){
  const o=cyl(parent,r,r,1,m,0,0,0,n); orient(o,a,b); return o;
}
export function path(parent,points,r,m,segments=40){
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,7,false),m);
}
export function ring(parent,r,thick,m,x=0,y=0,z=0){
  return mesh(parent,new T.TorusGeometry(r,thick,10,64),m,x,y,z);
}
export function edgeBox(parent,w,h,d,color,x,y,z,opacity=1){
  const o=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),
    new T.LineBasicMaterial({color,transparent:opacity<1,opacity}));
  o.position.set(x,y,z); parent.add(o);return o;
}
export function texture(draw,w=512,h=w) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');draw(g,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export const brushed=texture((g,w,h)=>{
  g.fillStyle='#babfc3';g.fillRect(0,0,w,h);
  const r=rng(15);
  for(let i=0;i<380;i++){
    const l=95+Math.floor(r()*132);
    g.strokeStyle='rgba('+l+','+l+','+l+','+(.06+r()*.16)+')';
    const y=r()*h;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();
  }
},384,192);
export const stainless=mat(palette.steel,.28,.71,{map:brushed});
export const graphite=mat(0x243546,.36,.25);
export const ceramic=mat(0xecf5e8,.23,.05);
const darkSteel=mat(0x455b70,.28,.62);
const copper=mat(0xf19b62,.25,.68);
const gold=mat(0xffc475,.22,.62);
const rubber=mat(0x111d29,.69,0);
const coreBlack=mat(0x241c1a,.45,.32);
const teal=mat(0x77cabe,.3,.2);
const windowMesh=texture((g,w,h)=>{
  g.fillStyle='#192e35';g.fillRect(0,0,w,h);
  const light=g.createLinearGradient(0,0,w,h);light.addColorStop(0,'#52787f');light.addColorStop(.4,'#1d3039');
  light.addColorStop(.7,'#102029');light.addColorStop(1,'#314750');g.fillStyle=light;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(180,198,200,.29)';
  for(let j=2;j<h;j+=5)for(let i=2;i<w;i+=5){g.beginPath();g.arc(i,j,.92,0,7);g.fill();}
},640,380);
const displayTexture=texture((g,w,h)=>{
  g.fillStyle='#101e23';g.fillRect(0,0,w,h);g.fillStyle='#78f1cc';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 59px monospace';g.fillText('0:30',w/2,h/2+2);
},224,101);
const crustTexture=texture((g,w,h)=>{
  const random=rng(56);
  g.fillStyle='#be7938';g.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){
    const x=random()*w,y=random()*h,s=random()*4+.45;
    g.fillStyle=random()>.48?'#ffd18d63':'#63341360';
    g.beginPath();g.ellipse(x,y,s,s*(.33+random()*.72),random()*7,0,7);g.fill();
  }
},768,512);
const cheeseTexture=texture((g,w,h)=>{
  const r=rng(368);g.fillStyle='#ffd878';g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){
    const x=r()*w,y=r()*h,size=1+r()*10;
    g.fillStyle=i%8===0?'#802d1677':i%3===0?'#f68c2c61':'#fff0ad75';
    g.beginPath();g.ellipse(x,y,size,size*(.21+r()*.70),r()*7,0,7);g.fill();
  }
},512);
const pepperoniTexture=texture((g,w,h)=>{
  const r=rng(42);g.fillStyle='#b74126';g.fillRect(0,0,w,h);
  for(let i=0;i<600;i++){
    const x=r()*w,y=r()*h,k=.6+r()*3.5;
    g.fillStyle=i%5===0?'#ffbf8f9a':i%3===0?'#7423179a':'#d36235b0';
    g.beginPath();g.ellipse(x,y,k,k*(.40+r()*.6),r()*7,0,7);g.fill();
  }
},256);
const crust=mat(0xffc284,.70,0,{map:crustTexture,bumpMap:crustTexture,bumpScale:.041});
const cheese=mat(0xffd77b,.42,0,{map:cheeseTexture,bumpMap:cheeseTexture,bumpScale:.021});
const sauce=mat(0xbc391a,.54);
const pep=mat(0xee703e,.39,0,{map:pepperoniTexture,bumpMap:pepperoniTexture,bumpScale:.015});
const pepperoniEdge=mat(0x9a2c15,.48,.015);
const cheeseBrown=mat(0xb86723,.51);
const pizzaProfiles=[
  {material:crust,lift:.007,depth:.075,bevel:.034,back:.97,tip:1.04},
  {material:sauce,lift:.094,depth:.013,bevel:.012,back:.77,tip:.97},
  {material:cheese,lift:.108,depth:.021,bevel:.018,back:.75,tip:.95}
];

function sliceOutline(back,tip,half){
  const shape=new T.Shape();
  if(half){
    shape.moveTo(0,-tip);
    shape.quadraticCurveTo(.36,-.30,.76,back-.08);
    shape.quadraticCurveTo(.79,back+.06,.57,back+.13);
    shape.quadraticCurveTo(.28,back+.26,0,back+.245);
  } else {
    shape.moveTo(-.035,-tip);
    shape.quadraticCurveTo(.019,-tip-.028,.045,-tip+.058);
    shape.quadraticCurveTo(.41,-.26,.76,back-.08);
    shape.quadraticCurveTo(.81,back+.055,.57,back+.132);
    shape.quadraticCurveTo(.02,back+.35,-.53,back+.143);
    shape.quadraticCurveTo(-.79,back+.08,-.76,back-.06);
    shape.quadraticCurveTo(-.38,-.24,-.035,-tip);
  }
  shape.closePath();return shape;
}

function topUv(geometry,halfWidth=.89,halfDepth=1.16){
  const p=geometry.attributes.position;
  const uv=geometry.attributes.uv;
  const normal=geometry.attributes.normal;
  for(let i=0;i<uv.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(Math.abs(normal.getY(i))>.45){
      uv.setXY(i,.5+x/(halfWidth*2),.5+z/(halfDepth*2));
    }else{
      const tangent=x*.63+z*.37;
      uv.setXY(i,.50+tangent/(halfWidth*2),.50+y*3.1);
    }
  }
  uv.needsUpdate=true;
}

const slices=[false,true].map(half=>pizzaProfiles.map(layer=>{
  const geometry=new T.ExtrudeGeometry(sliceOutline(layer.back,layer.tip,half),{
    depth:layer.depth,bevelEnabled:true,bevelThickness:layer.bevel,bevelSize:layer.bevel,
    bevelSegments:3,steps:1,curveSegments:26,
  });
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,layer.lift,0);
  topUv(geometry);
  return geometry;
}));

function pizzaModel(g,half){
  pizzaProfiles.forEach(({material},i)=>mesh(g,slices[Number(half)][i],material));
  const crustRim=[];
  for(let i=0;i<=24;i++){
    const p=(i/24-.5)*2;
    if(!half||p>=0)crustRim.push(V(p*.68,.104+.018*Math.sin(p*14),-1.11+.17*p*p));
  }
  path(g,crustRim,.096,crust,48);
  const r=rng(54);
  const spots=[[.41,-.65],[-.34,-.58],[.09,-.42],[-.21,-.15],[.21,.04],[.06,.40]];
  const pepperoniGeo=new T.CylinderGeometry(.137,.142,.019,44);
  topUv(pepperoniGeo,.15,.15);
  const oil=mat(0xf8a15c,.18,0);
  for(const [x,z] of spots){
    if(half&&x<.14)continue;
    const g2=group(g,x,.162,z);
    g2.rotation.set((r()-.5)*.11,r()*6.28,(r()-.5)*.085);
    mesh(g2,pepperoniGeo,pep);
    const lip=ring(g2,.137,.009,pepperoniEdge,0,.011,0);
    lip.rotation.x=-Math.PI/2;
    for(let i=0;i<3;i++){
      const a=r()*6.28,dist=r()*.106;
      ell(g2,Math.cos(a)*dist,.011,Math.sin(a)*dist,.012,.003,.008,oil);
    }
  }
  for(let i=0;i<90;i++){
    const z=-.87+r()*1.68,x=(r()-.5)*(.91-z*.76);
    if((half&&x<.022)||Math.abs(x)>.61||spots.some(([sx,sz])=>Math.hypot(sx-x,sz-z)<.15))continue;
    const bub=ell(g,x,.144,z,.007+r()*.025,.006+r()*.012,.008+r()*.029,i%7===0?cheeseBrown:cheese);
    bub.rotation.y=r()*6.28;
  }
}
export function pizza(parent,x=0,y=0,z=0,scale=1){
  const g=group(parent,x,y,z);g.scale.setScalar(scale);pizzaModel(g,false);return g;
}

// The flat face of the cross-section shades the microwave absorption or temperature by depth.
const foodNoise=/* glsl */`
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float grain(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);}
`;
export function pizzaSection(parent,mode){
  const g=group(parent);
  const geometry=group(g);
  geometry.scale.set(1.45,1.52,1.45);
  const profile=group(geometry);
  profile.rotation.y=Math.PI/2;
  pizzaModel(profile,true);
  const interior=new T.ShaderMaterial({
    uniforms:{progress:{value:0}, time:{value:0}, mode:{value:mode}},
    vertexShader:`varying vec2 p;void main(){p=vec2(position.x/1.13,(position.y-.08)/.10);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float progress,time,mode;
      ${foodNoise}
      void main(){
        float n=grain(p*vec2(95.,25.));float n2=grain(p*vec2(44.,11.));float r=length(p*vec2(.72,.385));
        float dry=smoothstep(.15,.81,n*.62+n2*.58);
        float pore=smoothstep(.52,.81,grain(p*vec2(122.,44.))*.45+n2*.64);
        vec3 bread=mix(vec3(.64,.29,.090),vec3(.99,.74,.38),dry)-pore*.21;
        if(p.y>.42+.05*sin(p.x*42.))bread=mix(vec3(.61,.13,.04),vec3(.87,.41,.13),dry);
        if(p.y>.62+.04*sin(p.x*62.))bread=mix(vec3(.98,.64,.20),vec3(1.,.86,.51),dry);
        vec3 hot=mix(vec3(.85,.21,.045),vec3(1.,.64,.15),dry);
        vec3 cold=mix(vec3(.14,.43,.70),vec3(.65,.91,1.),dry);
        float reach=mode<.5?.22:mode<1.5?.22+.39*progress:.52;
        float warmth=smoothstep(.78-reach-.09,.78-reach+.105,r);
        if(mode<.5)bread=mix(bread,hot,warmth*(.50+.17*sin(time*9.+r*21.)));
        else bread=mix(bread,mix(cold,hot,warmth),.77);
        gl_FragColor=vec4(bread,1.);
      }`
  });
  const shape=new T.Shape();
  shape.moveTo(-1.16,.009);
  shape.quadraticCurveTo(-1.25,.04,-1.23,.108);
  shape.quadraticCurveTo(-1.24,.211,-1.13,.205);
  shape.quadraticCurveTo(-1.02,.216,-.94,.163);
  shape.quadraticCurveTo(-.34,.154,.47,.151);
  shape.quadraticCurveTo(.82,.144,.99,.097);
  shape.quadraticCurveTo(1.06,.061,1.023,.018);
  shape.quadraticCurveTo(.42,-.017,-.48,-.024);
  shape.quadraticCurveTo(-.98,-.024,-1.16,.009);
  mesh(geometry,new T.ShapeGeometry(shape,25),interior,0,0,.025);
  return {g,interior};
}
const porcelain=mat(0xfaf8ed,.20,.035);
export function plate(parent,x=-.32,y=.25,z=0){
  const g=group(parent,x,y,z);
  const profile=[[0,-.045],[.65,-.045],[.68,-.065],[.76,-.065],[.77,-.043],
    [.88,-.029],[.99,.008],[1.055,.046],[1.050,.063],[1.019,.063],
    [.986,.034],[.895,.019],[.831,.002],[0,.002]];
  mesh(g,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),96),porcelain);
  for(const [r,h,thickness] of [[.923,.028,.006],[.971,.042,.009]]){
    const trim=ring(g,r,thickness,teal,0,h,0);trim.rotation.x=-Math.PI/2;
  }
  return g;
}
export function microwave(parent,{shell=true,door=false,plateOn=true,cut=false}={}){
  const g=group(parent);
  box(g,4.14,.18,2.4,graphite,0,.00,0);
  for(const x of [-1.77,1.78])for(const z of [-.86,.86])cyl(g,.13,.15,.13,rubber,x,-.13,z,24);
  box(g,3.16,1.78,.086,stainless,-.42,1.02,-1.06);
  box(g,3.16,.11,2.12,stainless,-.42,.16,.01);
  box(g,.088,1.78,2.16,stainless,-1.98,1.02,.01);
  if(!cut){
    box(g,.088,1.78,2.16,darkSteel,1.18,1.02,.01);
    box(g,3.19,.094,2.12,stainless,-.42,1.92,.01);
  }
  for(let i=0;i<6;i++)box(g,.2,.042,.016,graphite,-1.51+i*.235,1.71,-1.011,.008);
  box(g,3.3,.12,.20,graphite,-.41,1.98,1.11);
  box(g,3.3,.12,.20,graphite,-.41,.15,1.11);
  if(shell){
    box(g,4.17,.112,2.43,stainless,0,2.073,-.03);
    box(g,.13,2.15,2.43,stainless,-2.047,1.015,-.03);
    box(g,.13,2.15,2.43,stainless,2.046,1.015,-.03);
    box(g,4.16,2.01,.087,darkSteel,0,1.024,-1.202);
    for(let i=0;i<12;i++)box(g,.102,.018,.12,graphite,.35+i*.126,2.135,-.81,.008);
  }
  const control=group(g,1.64,1.05,1.095);
  box(control,.84,2.03,.22,graphite);
  box(control,.636,.33,.027,rubber,0,.69,.129,.03);
  box(control,.52,.233,.01,new T.MeshBasicMaterial({map:displayTexture}),0,.687,.149,.006);
  const keyMat=mat(0x71879b,.5,.13);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
    box(control,.143,.119,.027,keyMat,(j-1)*.178,.32-i*.173,.123,.02);
  const rim=cyl(control,.184,.198,.064,stainless,0,-.61,.14);rim.rotation.x=Math.PI/2;
  const button=cyl(control,.146,.146,.036,cut?teal:darkSteel,0,-.61,.188);button.rotation.x=Math.PI/2;
  const hinge=group(g,-1.99,1.045,1.16);
  if(door){
    box(hinge,3.21,2.005,.183,stainless,1.585,0,.008,.102);
    box(hinge,2.99,1.796,.058,graphite,1.575,0,.111,.095);
    box(hinge,2.59,1.34,.031,mat(0xe4eff7,.22,.25,{map:windowMesh}),1.47,.039,.151,.078);
    box(hinge,.14,1.15,.22,stainless,2.843,0,.244,.066);
  }
  return {g,hinge,button,plate:plateOn?plate(g):null};
}
export function magnetron(parent,{open=false}={}){
  const g=group(parent);
  const aluminum=mat(0xc3d0db,.32,.72,{map:brushed});
  const body=cyl(g,1.035,1.035,.52,copper,0,0,0,80);
  if(open){
    body.visible=false;
    cyl(g,1.035,1.035,.16,copper,0,-.24,0,80);
  } else {
    cyl(g,.94,.94,.1,darkSteel,0,.31,0,60);
    cyl(g,.41,.43,.21,ceramic,0,.45,0);
    cyl(g,.197,.20,.33,gold,0,.70,0);
    cyl(g,.246,.20,.08,stainless,0,.892,0);
    for(let i=0;i<8;i++){
      const y=-.245+i*.078;
      box(g,2.48,.027,1.64,aluminum,0,y,0,.028);
      for(const x of [-1.177,1.177])box(g,.069,.032,.136,darkSteel,x,y,.51,.008);
    }
    box(g,.99,.64,.59,graphite,0,-.65,0);
    for(const x of [-.22,.22])box(g,.16,.24,.14,gold,x,-1.045,0);
  }
  const cavities=[];
  if(open){
    const darkSlots=mat(0x3e201b,.47,.3);
    const outer=ring(g,1.015,.083,gold,0,.00,0);outer.rotation.x=-Math.PI/2;
    const inner=ring(g,.97,.031,copper,0,.222,0);inner.rotation.x=-Math.PI/2;
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2;
      const section=group(g);
      section.rotation.y=-a;
      const vane=box(section,.58,.47,.133,copper,.697,.023,0,.030);
      vane.castShadow=true;
      box(section,.57,.039,.151,gold,.693,.266,0,.017);
      const b=a+Math.PI/10;
      const x=Math.cos(b)*.74,z=Math.sin(b)*.74;
      const well=cyl(g,.145,.135,.014,darkSlots,x,-.149,z,28);
      well.userData.slot=i;
      const halo=ring(g,.133,.019,glow(0xffa052,.70),x,-.135,z);
      halo.rotation.x=-Math.PI/2;cavities.push(halo);
    }
    cyl(g,.16,.16,.67,darkSteel,0,.07,0);
    cyl(g,.105,.125,.79,gold,0,.09,0);
    const points=[];
    for(let i=0;i<=100;i++){const a=i*.318;points.push(V(.147*Math.cos(a),-.17+i*.0048,.147*Math.sin(a)));}
    path(g,points,.021,glow(0xffae51),92);
  }
  return {g,cavities};
}
