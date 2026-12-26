(() => {
  'use strict';
  const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=document.querySelector('.hero'),stage=document.getElementById('scroll-stage'),header=document.querySelector('.nav'),output=document.getElementById('trim-progress'),input=document.getElementById('trim-input');
  const els=['sets','eventos'].map(id=>document.getElementById(id));
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  let pending=false,external=0,manual=0;
  const scrollY=()=>window.scrollY||document.scrollingElement?.scrollTop||0;
  const maxScroll=()=>Math.max(0,(document.scrollingElement||root).scrollHeight-window.innerHeight);
  const travel=()=>Math.max(200,stage.offsetHeight-hero.offsetHeight,hero.offsetHeight*.50);
  const start=()=>stage.getBoundingClientRect().top+scrollY()-(header?.offsetHeight||80);
  const embedded=window.self!==window.top;
  window.technoTrim={progress:0,set(value){
    const next=clamp(value);
    if(reduced.matches||maxScroll()<2){manual=next;external=next;}
    else window.scrollTo({top:clamp(start()+travel()*next,0,maxScroll()),behavior:'instant'});
    // Read the position back right away so repeated key presses never start from a stale value.
    update();
  },adjust(delta){this.set(this.progress+delta);}};
  function update(){
    pending=false;
    const y=scrollY(),h=window.innerHeight,max=Math.max(1,maxScroll()),p=clamp(y/max);
    const native=clamp((y-start())/travel());
    const local=reduced.matches?manual:(embedded&&maxScroll()<2?external:native);
    root.style.setProperty('--motion-progress',p.toFixed(4));
    root.style.setProperty('--trim-progress',local.toFixed(4));
    // Only the model's local rotation and numeric readout change.
    const percent=Math.round(local*100);
    if(output)output.textContent=percent+'%';
    if(input&&input.getAttribute('aria-valuetext')!==percent+'%'){input.value=percent;input.setAttribute('aria-valuetext',percent+'%');}
    if(window.technoTrim.progress!==local){window.technoTrim.progress=local;document.dispatchEvent(new CustomEvent('technoweb:trim',{detail:local}));}
    root.style.setProperty('--hero-drift',Math.round(reduced.matches?0:clamp(y*.16,0,120))+'px');
    els.forEach((el,i)=>{if(!el)return;const r=el.getBoundingClientRect();root.style.setProperty(i?'--dates-drift':'--sets-drift',Math.round(reduced.matches?0:clamp((h*.45-r.top)*.10,-100,120))+'px')});
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(update)}}
  window.addEventListener('scroll',schedule,{passive:true});document.addEventListener('scroll',schedule,{passive:true,capture:true});window.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('scroll',schedule,{passive:true});reduced.addEventListener?.('change',schedule);
  // Some embedded previews expand the iframe rather than letting its document scroll.
  // In that case use the actual wheel / touch gesture without preventing page scrolling.
  let touchY=null;
  function externalDelta(delta){if(!embedded||maxScroll()>2||reduced.matches)return;external=clamp(external+delta/travel());schedule()}
  document.addEventListener('wheel',e=>externalDelta(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1)),{passive:true});
  document.addEventListener('touchstart',e=>{touchY=e.touches[0]?.clientY??null},{passive:true});
  document.addEventListener('touchmove',e=>{const y=e.touches[0]?.clientY;if(y!=null&&touchY!=null)externalDelta(touchY-y);touchY=y??null},{passive:true});
  if('ResizeObserver' in window)new ResizeObserver(schedule).observe(stage);
  if('IntersectionObserver' in window&&!reduced.matches){
    const observed=new WeakSet(),io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('motion-enter');io.unobserve(entry.target)}}),{threshold:.10});
    function observe(){document.querySelectorAll('.set-card,.event-card').forEach(el=>{if(!observed.has(el)){observed.add(el);io.observe(el)}})}
    observe();new MutationObserver(observe).observe(document.querySelector('main'),{childList:true,subtree:true});
  }
  update();
})();
