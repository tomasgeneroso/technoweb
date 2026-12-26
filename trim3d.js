/* A small self-contained 3D product renderer. Original lathed polymer geometry. */
(()=>{
'use strict';
const canvas=document.getElementById('trim-model'),input=document.getElementById('trim-input'),fallback=document.getElementById('trim-fallback'),stage=document.getElementById('scroll-stage');
if(!canvas||!fallback||!stage)return;
const host=canvas.parentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const normalize=v=>{let d=Math.hypot(...v)||1;return v.map(x=>x/d)};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Low-profile analogue trim cap: broad skirt, shallow grip, softly rounded top.
const profile=[[-.56,.001,0],[-.56,.81,0],[-.55,.88,0],[-.53,.915,0],[-.49,.925,0],[-.455,.91,0],[-.425,.865,0],[-.405,.836,0],[-.377,.838,0],[-.35,.856,0],[-.27,.859,.007],[-.15,.838,.010],[-.02,.814,.012],[.12,.781,.010],[.25,.751,.005],[.33,.722,0],[.38,.693,0],[.422,.646,0],[.449,.574,0],[.462,.472,0],[.469,.34,0],[.472,.17,0],[.473,.001,0]];
function point(i,a){const [y,r,g]=profile[i],flute=(.5+.5*Math.cos(a*12))**2.4,rr=r-g*flute;return [rr*Math.cos(a),y,rr*Math.sin(a)]}
function mesh(segments){let verts=[],norms=[],indices=[];for(let i=0;i<profile.length;i++){for(let j=0;j<=segments;j++){let a=j/segments*TAU,p=point(i,a);let tangent=sub(point(i,a+.001),point(i,a-.001)),rise=sub(point(Math.min(i+1,profile.length-1),a),point(Math.max(i-1,0),a));let n=normalize(cross(rise,tangent));verts.push(...p);norms.push(...n);if(i<profile.length-1&&j<segments){let k=i*(segments+1)+j,l=k+segments+1;indices.push(k,l,k+1,k+1,l,l+1)}}}return {verts,norms,indices,segments}}
const vsrc=`
attribute vec3 aPosition,aNormal;
uniform float uYaw,uTilt,uRoll,uAspect,uDistance;
varying vec3 vLocal,vNormal,vView;
vec3 ry(vec3 p,float a){return vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);}
vec3 rx(vec3 p,float a){return vec3(p.x,cos(a)*p.y-sin(a)*p.z,sin(a)*p.y+cos(a)*p.z);}
vec3 rz(vec3 p,float a){return vec3(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y,p.z);}
// Local Y-axis rotation happens first; camera inclination stays fixed.
vec3 rot(vec3 p){return rz(rx(ry(p,uYaw),uTilt),uRoll);}
void main(){vLocal=aPosition;vNormal=rot(aNormal);vec3 p=rot(aPosition);p.z-=uDistance;vView=p;gl_Position=vec4(p.x*2.75/uAspect,p.y*2.75,-p.z*1.002-.2,-p.z);}
`;
const fsrc=`
precision mediump float;
varying vec3 vLocal,vNormal,vView;
float noise(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float shine(vec3 n,vec3 v,vec3 l,float exponent){return pow(max(dot(n,normalize(l+v)),0.0),exponent);}
void main(){
vec3 n=normalize(vNormal),v=normalize(-vView);
vec3 key=normalize(vec3(-.8,1.1,1.4)),fill=normalize(vec3(.75,.15,.65)),rim=normalize(vec3(.6,.8,-1.0));
float k=max(dot(n,key),0.0),f=max(dot(n,fill),0.0),r=max(dot(n,rim),0.0);
float broad=shine(n,v,key,7.5),spec=shine(n,v,key,40.0),edge=shine(n,v,rim,18.0);
float top=smoothstep(.37,.44,vLocal.y);
float mark=top*(1.0-smoothstep(.045,.058,abs(vLocal.x)))*smoothstep(.18,.205,vLocal.z)*(1.0-smoothstep(.64,.665,vLocal.z));
float grain=(noise(floor(vLocal*550.0))-.5)*.021;
vec3 dark=vec3(.033,.037,.042)+vec3(.18,.19,.20)*k+vec3(.075,.083,.09)*f+vec3(.085,.100,.115)*r;
dark+=vec3(.13,.14,.15)*broad+vec3(.095,.10,.11)*spec+vec3(.11,.13,.15)*edge+grain+vec3(.016)*top;
float fres=pow(1.0-max(dot(n,v),0.0),3.0);dark+=vec3(.027,.031,.037)*fres;
vec3 ivory=vec3(.88,.90,.84)*(.54+.47*k+.14*f)+vec3(.09)*spec;
gl_FragColor=vec4(mix(dark,ivory,mark),1.0);
}`;
function webgl(){const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return null;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vsrc));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fsrc));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
let m=mesh(240);for(const [name,data] of [['aPosition',m.verts],['aNormal',m.norms]]){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);let loc=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
let ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.indices),gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
let u=Object.fromEntries(['uYaw','uTilt','uRoll','uAspect','uDistance'].map(n=>[n,gl.getUniformLocation(p,n)]));
return (yaw,tilt,roll,distance)=>{gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(const [n,value] of Object.entries({uYaw:yaw,uTilt:tilt,uRoll:roll,uAspect:canvas.width/canvas.height,uDistance:distance}))gl.uniform1f(u[n],value);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0)};
}
function software(){host.classList.add('software');const ctx=fallback.getContext('2d'),m=mesh(144),S=m.segments+1;
if(!ctx)return ()=>{};function rot(p,a,b,c){let [x,y,z]=p;let xx=Math.cos(a)*x+Math.sin(a)*z,zz=-Math.sin(a)*x+Math.cos(a)*z;let yy=Math.cos(b)*y-Math.sin(b)*zz;zz=Math.sin(b)*y+Math.cos(b)*zz;return [Math.cos(c)*xx-Math.sin(c)*yy,Math.sin(c)*xx+Math.cos(c)*yy,zz]}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),key=normalize([-.8,1.1,1.4]),fill=normalize([.75,.15,.65]),rim=normalize([.6,.8,-1]);
return(a,b,c,d)=>{let w=fallback.width,h=fallback.height,scale=h*1.375;ctx.clearRect(0,0,w,h);let pts=[],ns=[];for(let i=0;i<m.verts.length;i+=3){let p=rot(m.verts.slice(i,i+3),a,b,c);pts.push([w/2+p[0]*scale/(d-p[2]),h/2-p[1]*scale/(d-p[2]),p[2]]);ns.push(rot(m.norms.slice(i,i+3),a,b,c))}
let faces=[];for(let i=0;i<profile.length-1;i++)for(let j=0;j<m.segments;j++){let k=i*S+j,l=k+S,ids=[k,l,l+1,k+1],n=normalize(ids.map(x=>ns[x]).reduce((v,p)=>v.map((a,k)=>a+p[k]),[0,0,0]));if(n[2]<-.06)continue;let k1=Math.max(0,dot(n,key)),f=Math.max(0,dot(n,fill)),r=Math.max(0,dot(n,rim)),s=Math.max(0,dot(n,normalize([key[0],key[1],key[2]+1])))**13;let shade=clamp(.035+.18*k1+.075*f+.10*r+.16*s+(i>17?.016:0));faces.push({pts:ids.map(x=>pts[x]),depth:ids.reduce((s,x)=>s+pts[x][2],0)/4,color:'rgb('+[shade*.94,shade,shade*1.08].map(x=>Math.round(clamp(x)*255)).join(',')+')'})}
faces.sort((a,b)=>a.depth-b.depth);for(let face of faces){ctx.fillStyle=ctx.strokeStyle=face.color;ctx.beginPath();face.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.lineWidth=.65;ctx.fill();ctx.stroke()}
if(rot([0,1,0],a,b,c)[2]>0){ctx.fillStyle='#e4e6db';ctx.beginPath();[[-.052,.472,.20],[.052,.472,.20],[.052,.427,.64],[-.052,.427,.64]].forEach((p,i)=>{let q=rot(p,a,b,c),x=w/2+q[0]*scale/(d-q[2]),y=h/2-q[1]*scale/(d-q[2]);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill()}
};}
let draw;try{draw=webgl()}catch(e){console.warn('3D graphics fallback:',e)}if(!draw)draw=software();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();draw=software();request()});
let yaw=-Math.PI*.75,target=yaw,progress=0,frame=0,drag=null,visible=true;
function scroll(){progress=clamp(window.technoTrim?.progress||0);target=-Math.PI*.75+progress*Math.PI*1.5;request()}
function resize(){let r=host.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);for(let c of [canvas,fallback]){c.width=Math.max(1,Math.round(r.width*dpr));c.height=Math.max(1,Math.round(r.height*dpr))}scroll()}
function request(){if(!frame&&visible)frame=requestAnimationFrame(render)}
function render(){frame=0;yaw=target;let aspect=canvas.width/canvas.height;const dist=3.8*Math.max(1,.88/aspect);draw(yaw,.86,-.30,dist);if(Math.abs(yaw-target)>.001)request()}
document.addEventListener('technoweb:trim',scroll);window.addEventListener('resize',resize,{passive:true});
if('ResizeObserver'in window)new ResizeObserver(resize).observe(host);
if('IntersectionObserver'in window)new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible)request()}).observe(host);
reduce.addEventListener?.('change',scroll);
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,id:e.pointerId};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;window.technoTrim?.adjust((e.clientX-drag.x)/170);drag.x=e.clientX});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{drag=null});
// The native range input is the accessible control: assistive tech, Home/End and Page keys reach it as `input` events.
input?.addEventListener('input',()=>window.technoTrim?.set(input.value/100));
const arrowSteps={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
input?.addEventListener('keydown',e=>{const step=arrowSteps[e.key];if(!step||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();window.technoTrim?.set((Math.round((window.technoTrim.progress||0)*20)+step)/20)});
// Upgrade the existing procedural mesh with Three.js physical lighting when available.
window.technoUpgradeTrim=function(THREE){
 if(!THREE||host.dataset.graphicsEngine==='three')return false;
 const display=document.createElement('canvas');display.className='trim-three';display.setAttribute('aria-hidden','true');
 let renderer,environment;
 try{
  renderer=new THREE.WebGLRenderer({canvas:display,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.1,40);
  const model=mesh(240),geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(model.verts,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(model.norms,3));
  geometry.setIndex(model.indices);
  const material=new THREE.MeshPhysicalMaterial({color:0x25292f,roughness:.48,metalness:.13,clearcoat:.18,clearcoatRoughness:.5});
  const mount=new THREE.Group(),knob=new THREE.Group();mount.add(knob);scene.add(mount);knob.add(new THREE.Mesh(geometry,material));
  // White radial indicator sits on the curved crown, rotating with the knob.
  const stripeVerts=[],stripeIndices=[];
  for(let j=0;j<=18;j++){const z=.20+j/18*.44;for(const x of [-.052,.052]){
   const r=Math.hypot(x,z);let y=.474;for(let i=17;i<profile.length-1;i++){const a=profile[i],b=profile[i+1];if(r<=a[1]&&r>=b[1]){y=a[0]+(b[0]-a[0])*(r-a[1])/(b[1]-a[1]);break}}
   stripeVerts.push(x,y+.006,z);
  }if(j<18){const k=j*2;stripeIndices.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const stripeGeo=new THREE.BufferGeometry();stripeGeo.setAttribute('position',new THREE.Float32BufferAttribute(stripeVerts,3));stripeGeo.setIndex(stripeIndices);stripeGeo.computeVertexNormals();
  knob.add(new THREE.Mesh(stripeGeo,new THREE.MeshStandardMaterial({color:0xeaf0df,roughness:.63,side:THREE.DoubleSide})));
  scene.add(new THREE.HemisphereLight(0xdbe6f5,0x202320,2.15));
  function light(color,strength,x,y,z){const l=new THREE.DirectionalLight(color,strength);l.position.set(x,y,z);scene.add(l)}
  light(0xf5f8ff,3.1,-3,5,5);light(0x7199e6,1.2,4,2,-3);light(0xf7d8c2,.5,2,-1,4);
  try{
   const studio=new THREE.Scene();studio.background=new THREE.Color(0x22272f);
   function panel(w,h,x,y,z,c){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);studio.add(p)}
   panel(3.5,2.5,-3,4,3,new THREE.Color(5,5.2,5.5));panel(2,5,4,0,-3,new THREE.Color(1.3,2,3.6));panel(3,1,1,5,-3,new THREE.Color(3,3.1,3.2));
   const generator=new THREE.PMREMGenerator(renderer);environment=generator.fromScene(studio,.16);scene.environment=environment.texture;scene.environmentIntensity=.58;generator.dispose();
   studio.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
  }catch(e){console.warn('Three.js studio lighting fallback',e)}
  let w=0,h=0;const old=draw;
  const threeDraw=(angle,tilt,roll,distance)=>{if(w!==canvas.width||h!==canvas.height){w=canvas.width;h=canvas.height;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}camera.position.set(0,0,distance);camera.lookAt(0,0,0);mount.rotation.set(tilt,0,roll,'ZXY');knob.rotation.y=angle;renderer.render(scene,camera)};
  threeDraw(target,.86,-.30,3.8*Math.max(1,.88/(canvas.width/canvas.height)));host.insertBefore(display,canvas);host.dataset.graphicsEngine='three';draw=threeDraw;
  display.addEventListener('webglcontextlost',e=>{e.preventDefault();display.remove();delete host.dataset.graphicsEngine;draw=old;request()},{once:true});
  request();return true;
 }catch(error){console.warn('Three.js renderer unavailable; retaining original model',error);renderer?.dispose();environment?.dispose();display.remove();return false;}
};
resize();
})();
