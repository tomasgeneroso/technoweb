/* GSAP + ScrollTrigger + Three.js, loaded progressively. The static app is the fallback. */
(()=>{
'use strict';
const GSAP='https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/';
const THREE='https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
function script(src){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.async=true;el.onload=()=>resolve();el.onerror=()=>reject(new Error('Library unavailable'));document.head.append(el)})}
function activateMotion(gsap,ScrollTrigger){
 if(!gsap||!ScrollTrigger)return;
 gsap.registerPlugin(ScrollTrigger);
 root.dataset.motionEngine='gsap';
 const mm=gsap.matchMedia();
 mm.add('(prefers-reduced-motion: no-preference)',()=>{
  const known=new WeakSet(),triggers=new Set(),cleanups=[];
  function attach(card){
   if(known.has(card))return;known.add(card);
   const cover=card.querySelector('.cover,.event-art');
   if(!cover)return;
   const reveal=ScrollTrigger.create({trigger:card,start:'top 91%',once:true,onEnter:()=>gsap.fromTo(card,{y:22,opacity:.72},{y:0,opacity:1,duration:.62,ease:'power3.out',clearProps:'transform,opacity',overwrite:'auto'})});triggers.add(reveal);
   if(matchMedia('(pointer:fine)').matches){
    const rx=gsap.quickTo(cover,'rotationX',{duration:.50,ease:'power3.out'}),ry=gsap.quickTo(cover,'rotationY',{duration:.50,ease:'power3.out'});
    gsap.set(cover,{transformPerspective:750});
    const move=e=>{const r=cover.getBoundingClientRect();rx((.5-(e.clientY-r.top)/r.height)*10);ry(((e.clientX-r.left)/r.width-.5)*10)};
    const leave=()=>{rx(0);ry(0)};
    cover.addEventListener('pointermove',move);cover.addEventListener('pointerleave',leave);
    cleanups.push(()=>{cover.removeEventListener('pointermove',move);cover.removeEventListener('pointerleave',leave);gsap.set(cover,{clearProps:'transform'})});
   }
  }
  const scan=()=>document.querySelectorAll('.set-card,.event-card').forEach(attach);scan();
  const observer=new MutationObserver(()=>{scan();ScrollTrigger.refresh()});for(const selector of ['#set-grid','#event-list']){const node=document.querySelector(selector);if(node)observer.observe(node,{childList:true})}
  document.querySelectorAll('.section-head').forEach(head=>{
    triggers.add(ScrollTrigger.create({trigger:head,start:'top 88%',once:true,onEnter:()=>gsap.fromTo(head,{y:18,opacity:.8},{y:0,opacity:1,duration:.7,ease:'power3.out',clearProps:'transform,opacity'})}))
  });
  const hero=document.querySelector('.hero-copy');if(hero&&performance.now()<2500)gsap.fromTo(hero.children,{y:12,opacity:.85},{y:0,opacity:1,stagger:.08,duration:.7,ease:'power2.out',clearProps:'transform,opacity'});
  return ()=>{observer.disconnect();triggers.forEach(t=>t.kill());cleanups.forEach(f=>f())};
 });
}
(async()=>{
 try{await script(GSAP+'gsap.min.js');await script(GSAP+'ScrollTrigger.min.js');activateMotion(window.gsap,window.ScrollTrigger)}catch(e){console.info('GSAP no disponible; se mantienen las animaciones nativas.')}
})();
(async()=>{try{const lib=await import(THREE);if(window.technoUpgradeTrim?.(lib))root.dataset.graphicsEngine='three'}catch(e){console.info('Three.js no disponible; se mantiene el modelo 3D original.')}})();
})();
