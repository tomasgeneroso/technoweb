/* Original liquid-metal surface. No video, network asset or audio required. */
(()=>{
'use strict';
const targets=[...document.querySelectorAll('[data-liquid]')];
if(!targets.length)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const vertex=`attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}`;
const fragment=`
precision mediump float;
uniform vec2 resolution;
uniform float time,mode,trim;
float surface(vec2 p,float t){
  float u=p.x+.34*sin(p.y*2.65-t*.70)+.16*sin(p.y*5.2+t*.37)+.10*sin(p.x*3.4+p.y*2.1-t*.31);
  float v=p.y+.13*sin(3.7*p.x-t*.4);
  return .21*sin(5.4*u+1.15*sin(2.2*v+t*.20))+
         .085*sin(8.1*u-2.6*v+.85*sin(3.6*v-t*.31))+
         .043*sin(14.7*u+1.80*v+t*.42);
}
float stripe(float value,float center,float width){
  float d=(value-center)/width;return exp(-d*d);
}
vec3 palette(vec2 p,vec3 ray,float f){
  vec3 cold=vec3(.20,.37,.98), heat=vec3(1.,.32,.18), pulse=vec3(.85,.165,.62), signal=vec3(.88,1.,.31);
  float phase=p.y*.68+p.x*.17+ray.y*.46;
  vec3 tint=mix(cold,pulse,smoothstep(-.65,.4,phase));
  tint=mix(tint,heat,smoothstep(.0,.93,phase)*.76);
  tint=mix(tint,signal,.16*stripe(ray.x,-.32,.20)*smoothstep(-.1,.7,p.x));
  if(mode>.5&&mode<1.5)tint=mix(cold,vec3(.64,.77,.87),.4);
  if(mode>1.5)tint=mix(pulse,heat,smoothstep(-.44,.68,p.x+ray.x*.35));
  return tint;
}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 p=(uv-.5)*vec2(resolution.x/resolution.y,1.)*2.55;
  float t=time+trim*.33+mode*1.7;
  p.y-=t*.085;
  float e=.013,h=surface(p,t);
  vec3 n=normalize(vec3(-(surface(p+vec2(e,0.),t)-h)/e*.63,
                         -(surface(p+vec2(0.,e),t)-h)/e*.63,1.));
  vec3 ray=reflect(vec3(0.,0.,-1.),n);
  float k=ray.x+.35*ray.y;
  float longlight=stripe(k,-.47,.10);
  float white=stripe(k,.31,.06);
  float softbox=stripe(ray.y+.13*ray.x,.48,.29);
  float darkband=stripe(k,.02,.23);
  float thin=stripe(ray.x-.28*ray.y,-.8,.045);
  float volume=.62+.38*smoothstep(-.25,.20,h);
  float shine=(.21*softbox+.47*longlight+.78*white+.19*thin)*volume;
  vec3 tint=palette(p,ray,h);
  vec3 col=vec3(.012,.016,.023)+vec3(.56,.63,.70)*shine;
  col+=tint*(.12*softbox+.34*longlight+.14*white+.12*stripe(ray.x,.77,.23))*volume;
  col*=1.-.62*darkband;
  col+=.015*vec3(.34,.50,.72)*(1.-n.z);
  col=pow(max(col,vec3(0.)),vec3(.85));
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;
const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const stripe=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function surface(x,y,t){const u=x+.34*Math.sin(y*2.65-t*.70)+.16*Math.sin(y*5.2+t*.37)+.10*Math.sin(x*3.4+y*2.1-t*.31),v=y+.13*Math.sin(3.7*x-t*.4);return .21*Math.sin(5.4*u+1.15*Math.sin(2.2*v+t*.20))+.085*Math.sin(8.1*u-2.6*v+.85*Math.sin(3.6*v-t*.31))+.043*Math.sin(14.7*u+1.8*v+t*.42)}
function color(x,y,t,mode){
 y-=t*.085;
 const h=surface(x,y,t),e=.013,dx=-(surface(x+e,y,t)-h)/e*.63,dy=-(surface(x,y+e,t)-h)/e*.63,d=1/Math.hypot(dx,dy,1),nx=dx*d,ny=dy*d,nz=d,rx=2*nz*nx,ry=2*nz*ny;
 const k=rx+.35*ry,ll=stripe(k,-.47,.10),white=stripe(k,.31,.06),soft=stripe(ry+.13*rx,.48,.29),dark=stripe(k,.02,.23),thin=stripe(rx-.28*ry,-.8,.045),volume=.62+.38*smooth(-.25,.20,h),shine=(.21*soft+.47*ll+.78*white+.19*thin)*volume;
 const cold=[.20,.37,.98],heat=[1,.32,.18],pulse=[.85,.165,.62],signal=[.88,1,.31],phase=y*.68+x*.17+ry*.46;
 let tint=mix(cold,pulse,smooth(-.65,.4,phase));tint=mix(tint,heat,smooth(0,.93,phase)*.76);tint=mix(tint,signal,.16*stripe(rx,-.32,.20)*smooth(-.1,.7,x));
 if(mode===1)tint=mix(cold,[.64,.77,.87],.4);if(mode===2)tint=mix(pulse,heat,smooth(-.44,.68,x+rx*.35));
 const reflection=(.12*soft+.34*ll+.14*white+.12*stripe(rx,.77,.23))*volume;
 return [.012,.016,.023].map((base,i)=>Math.round(255*clamp(((base+[.56,.63,.70][i]*shine+tint[i]*reflection)*(1-.62*dark)+.015*[.34,.50,.72][i]*(1-nz))**.85)));
}
function gpu(canvas,mode){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});if(!gl)return null;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);const res=gl.getUniformLocation(program,'resolution'),t=gl.getUniformLocation(program,'time'),m=gl.getUniformLocation(program,'mode'),tr=gl.getUniformLocation(program,'trim');
 gl.uniform1f(m,mode);
 return {fps:30,scale:.68,draw:(time,trim)=>{gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(res,canvas.width,canvas.height);gl.uniform1f(t,time);gl.uniform1f(tr,trim);gl.drawArrays(gl.TRIANGLES,0,6)}};
}
function cpu(canvas,mode){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return null;
 let data=null;return {fps:10,scale:.20,draw:(time,trim)=>{const w=canvas.width,h=canvas.height;if(!data||data.width!==w||data.height!==h)data=ctx.createImageData(w,h);
 const t=time+trim*.33+mode*1.7,aspect=w/h;
 for(let j=0;j<h;j++){const y=(.5-(j+.5)/h)*2.55;for(let i=0;i<w;i++){const x=((i+.5)/w-.5)*aspect*2.55,rgba=color(x,y,t,mode),idx=(j*w+i)*4;data.data[idx]=rgba[0];data.data[idx+1]=rgba[1];data.data[idx+2]=rgba[2];data.data[idx+3]=255;}}ctx.putImageData(data,0,0);}};
}
let entries=targets.map(canvas=>{
 const mode=canvas.dataset.liquid==='hero'?0:canvas.dataset.liquid==='archive'?1:2;let renderer;
 try{renderer=gpu(canvas,mode)}catch(e){console.warn('Liquid chrome: using reduced renderer',e)}
 if(!renderer){if(canvas.getContext('webgl')){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;}renderer=cpu(canvas,mode)}
 if(!renderer)return null;
 canvas.dataset.renderer=renderer.fps===30?'webgl':'canvas';
 return {canvas,mode,renderer,visible:true,last:-Infinity,dirty:true};
}).filter(Boolean);
function resize(entry){const r=entry.canvas.getBoundingClientRect(),limit=entry.renderer.fps===30?1040:270,scale=Math.min(entry.renderer.scale,limit/Math.max(1,r.width));entry.canvas.width=Math.max(1,Math.floor(r.width*scale));entry.canvas.height=Math.max(1,Math.floor(r.height*scale));entry.dirty=true}
let frame=0,started=performance.now();
function request(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
function render(now){frame=0;const time=reduced.matches?0:(now-started)/1000*.64;
 let active=false;for(const entry of entries){if(!entry.visible)continue;if(entry.dirty||(!reduced.matches&&now-entry.last>=1000/entry.renderer.fps)){entry.renderer.draw(time,reduced.matches?0:window.technoTrim?.progress||0);entry.last=now;entry.dirty=false;}active=true;}
 if(active&&!reduced.matches)request();
}
if('ResizeObserver'in window){const observer=new ResizeObserver(items=>{for(const item of items){const entry=entries.find(e=>e.canvas===item.target);if(entry)resize(entry)}request()});entries.forEach(e=>observer.observe(e.canvas))}
if('IntersectionObserver'in window){const observer=new IntersectionObserver(items=>{for(const item of items){const entry=entries.find(e=>e.canvas===item.target);if(entry){entry.visible=item.isIntersecting;entry.dirty=true}}request()});entries.forEach(e=>observer.observe(e.canvas))}
window.addEventListener('resize',()=>{entries.forEach(resize);request()},{passive:true});document.addEventListener('visibilitychange',request);reduced.addEventListener?.('change',()=>{entries.forEach(e=>e.dirty=true);request()});
entries.forEach(resize);request();
})();
