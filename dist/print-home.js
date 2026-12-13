(() => {
 'use strict';
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const root=document.documentElement, cover=$('.contact-print'), controls=$('.proof-tools'), views=all('.proof');
 const gs=window.gsap, fine=matchMedia('(hover:hover) and (pointer:fine)');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const enabled=()=>!!gs && !root.classList.contains('motion-paused')&&!reduced.matches;
 const status=$('[data-proof-name]'), count=$('.proof-num b'), cursor=$('.proof-cursor');
 const cycle=i=>(i+views.length)%views.length;
 let active=0, motion, ready, swap, intro, words, drag, hidden=true, barsVisible=false, suppress=0;
 const video=cover.querySelector('video');
 const waveform=$('.plate-1');
 const loops=new Map();
 function playFilm(){
    const visible=!document.hidden && enabled() && !document.querySelector('dialog[open]');
    waveform.classList.toggle('is-playing',visible && barsVisible);
    loops.forEach((animation,index)=>animation.paused(!visible || hidden || active!==index));
    if(visible && !hidden && views[active].contains(video)){
      video.muted=true;
      video.play().catch(()=>{});
    }else video.pause();
 }
 const screen=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(entry.target===cover)hidden=!entry.isIntersecting;
     else barsVisible=entry.isIntersecting;
   }
   playFilm();
 });
 screen.observe(cover);
 screen.observe(waveform);
 new MutationObserver(playFilm).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true});
 document.addEventListener('visibilitychange',playFilm);

 function turnAllTheWay(){
    if(!swap)return;
    const run=swap;
    swap=null;
    run.progress(1);
 }
 function change(step){
    intro?.progress(1);
    turnAllTheWay();
    const out=views[active], input=cycle(active+step), next=views[input];
    active=input;
    out.inert=true;
    next.inert=false;
    next.hidden=false;
    const focus=next.querySelector('h2').textContent.trim();
    status.textContent=focus+', '+(input+1)+' из '+views.length;
    count.textContent='0'+(input+1);
    playFilm();
    const outgoing=out.querySelector('.proof-window'), incoming=next.querySelector('.proof-window');
    const words=next.querySelector('.proof-caption');
    next.style.zIndex=2;
    const finish=()=>{
       out.hidden=true;
       next.style.zIndex='';
       gs?.set([outgoing,incoming,next,words,count],{clearProps:'transform,clipPath,opacity'});
       swap=null;
    };
    if(!enabled()){finish();return}
    const start=step>0?'inset(0% 0% 0% 100%)':'inset(0% 100% 0% 0%)';
    const end='inset(0% 0% 0% 0%)';
    gs.killTweensOf(outgoing);
    const track=gs.timeline({defaults:{duration:.9,ease:'power4.inOut'},onComplete:finish});
    track.fromTo(next,{clipPath:start},{clipPath:end},0)
      .fromTo(incoming,{xPercent:step*26,scale:1.28},{xPercent:0,scale:1,duration:1.17,ease:'power3.out'},.09)
      .to(outgoing,{xPercent:-14*step,scale:1.14},0)
      .fromTo(words,{clipPath:'inset(110% -10% -10% -10%)',yPercent:80},{clipPath:'inset(-10% -10% -10% -10%)',yPercent:0,duration:.72,ease:'power4.out'},step>0?.49:.31)
      .fromTo(count,{yPercent:step*90,opacity:.08},{yPercent:0,opacity:1,duration:.44,ease:'power3.out'},.17);
    swap=track;
 }
 controls.hidden=false;
 controls.querySelector('[data-prev]').onclick=()=>change(-1);
 controls.querySelector('[data-next]').onclick=()=>change(1);
 cover.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   if(e.repeat)return;
   const refocus=!!e.target.closest('.proof-link');
   change(e.key==='ArrowRight'?1:-1);
   if(refocus)views[active].querySelector('a').focus({preventScroll:true});
 });
 const surface=$('.proofs');
 surface.addEventListener('click',e=>{if(performance.now()<suppress && e.detail){e.preventDefault();e.stopImmediatePropagation()}},true);
 function resetGrip(){
    if(!drag)return;
    const item=drag;drag=null;
    if(item.dx && enabled())gs.to(item.photo,{xPercent:0,scale:1,duration:.48,clearProps:'transform',ease:'power3.out',overwrite:true});
    else gs?.set(item.photo,{clearProps:'transform'});
 }
 surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    turnAllTheWay();intro?.progress(1);
    drag={from:e.clientX,top:e.clientY,id:e.pointerId,target:e.target.closest('a'),dx:0,width:cover.clientWidth,photo:views[active].querySelector('.proof-window')};
 });
 surface.addEventListener('pointermove',e=>{
    if(drag && e.pointerId===drag.id){
       const dx=e.clientX-drag.from;
       if(!drag.dx && Math.abs(e.clientY-drag.top)>Math.abs(dx)+5){resetGrip();return}
       if(Math.abs(dx)>7 && !drag.dx){
          drag.target?.setPointerCapture(e.pointerId);
          gs?.killTweensOf(drag.photo);
       }
       if(Math.abs(dx)>7 || drag.dx){
          drag.dx=dx;
          const shift=Math.max(-3.5,Math.min(3.5,dx/drag.width*13));
          if(enabled())gs.set(drag.photo,{xPercent:shift,scale:1+Math.abs(shift)*.023});
       }
    }
    if(!fine.matches || !enabled() || e.pointerType==='touch')return;
    const r=cover.getBoundingClientRect();
    const x=e.clientX-r.left,y=e.clientY-r.top;
    const inBounds=x>44 && x<r.width-44 && y>44 && y<r.height-112;
    surface.classList.toggle('has-cursor',inBounds);
    gs.to(cursor,{x:x-40,y:y-40,opacity:inBounds?1:0,scale:inBounds?1:.36,duration:.31,overwrite:true,ease:'power3.out'});
 });
 surface.addEventListener('pointerleave',()=>{
    surface.classList.remove('has-cursor');
    if(gs)gs.to(cursor,{scale:.15,opacity:0,duration:.3,overwrite:true});
 });
 surface.addEventListener('pointercancel',resetGrip);
 window.addEventListener('pointerup',e=>{
   if(!drag || drag.id!==e.pointerId)return;
   const {dx}=drag;
   if(Math.abs(dx)>10)suppress=performance.now()+360;
   if(Math.abs(dx)>Math.min(67,drag.width*.11)){
      drag=null;change(dx<0?1:-1);
   } else resetGrip();
 });

 // Letter pairs with overlapping bounds share an axis. Normalising the new
 // widths keeps both outside edges locked to the grid throughout the gesture.
 const logo=$('.mast-logo'), groups=all('.mast-band');
 const edges=[0,172.5,344,440.5,473,569];
 const pen={x:280,strength:0};
 function setWidth(){
   const factors=groups.map((_,i)=>{
     const mid=(edges[i+1]+edges[i])*.5;
     return 1+pen.strength*Math.exp(-(((pen.x-mid)/78)**2));
   });
   const span=factors.reduce((total,k,i)=>total+(edges[i+1]-edges[i])*k,0);
   let pos=0;
   groups.forEach((g,i)=>{
     const s=factors[i]*569/span;
     g.setAttribute('transform','matrix('+s+' 0 0 1 '+(pos-edges[i]*s)+' 0)');
     pos+=s*(edges[i+1]-edges[i]);
   });
 }
 function clearWidth(){
   gs?.killTweensOf(pen);
   pen.strength=0;
   groups.forEach(group=>group.removeAttribute('transform'));
 }
 logo.addEventListener('pointermove',e=>{
   if(!enabled() || !fine.matches || e.pointerType==='touch')return;
   const box=logo.getBoundingClientRect();
   const x=(e.clientX-box.x)/box.width*569;
   if(pen.strength<.001)pen.x=x;
   gs.to(pen,{x,strength:.3,onUpdate:setWidth,overwrite:true,duration:.48,ease:'power3.out'});
 });
 logo.addEventListener('pointerleave',()=>{
   if(enabled())gs.to(pen,{strength:0,onUpdate:setWidth,onComplete:clearWidth,overwrite:true,duration:.7,ease:'power3.out'});
 });
 // Warm concealed plates on intent, without delaying the first paint.
 function warm(){
   cover.querySelectorAll('img[loading="lazy"]').forEach(im=>{im.loading='eager'});
 }
 for(const evt of ['pointerenter','focusin','touchstart'])cover.addEventListener(evt,warm,{once:true,passive:true});


 // The logotype and negative space are part of the scroll, without trapping the wheel.
 function bindMotion(){
   const on=enabled();
   if(ready===on)return;
   const first=ready===undefined;ready=on;
   turnAllTheWay();intro?.progress(1);motion?.revert();words?.revert();
   loops.clear();
   if(!on || !window.ScrollTrigger){
     playFilm();
     clearWidth();cursor.style.opacity=0;
     surface.classList.remove('has-cursor');
     return;
   }
   gs.registerPlugin(ScrollTrigger);
   const shapes=all('.mast-lift');
   if(first && window.scrollY<5 && !location.hash){
     intro=gs.timeline({defaults:{ease:'expo.out'}})
      .from('.mast-logo path',{yPercent:108,scaleY:.8,stagger:.046,duration:1.04,clearProps:'transform'},0)
      .from('.site-head > *',{y:-12,opacity:0,stagger:.055,duration:.7,clearProps:'opacity,transform'},.12)
      .from('.mast-row > *',{y:15,opacity:0,stagger:.09,duration:.77,clearProps:'opacity,transform'},.33)
      .from('.proofs',{clipPath:'inset(0% 0% 96% 0%)',duration:1.03,ease:'imprint',clearProps:'clipPath'},.02)
      .from('.proof[data-proof="0"] .proof-window',{scale:1.2,duration:1.6,clearProps:'transform'},.12)
      .from('.proof[data-proof="0"] .proof-caption,.proof-tools',{y:28,opacity:0,stagger:.07,duration:.72,clearProps:'transform,opacity'},.67);
   }
   motion=gs.context(()=>{
     gs.to(shapes,{yPercent:105,stagger:{each:.068,from:'end'},duration:1,ease:'power2.in',scrollTrigger:{trigger:'.cover-page h1',start:'top 7%',end:'bottom top',scrub:.26}});
     gs.to('.proof-window picture,.proof-window video',{scale:1.15,yPercent:5,ease:'none',scrollTrigger:{trigger:cover,start:'top 25%',end:'bottom top',scrub:.46}});
     loops.set(0,gs.to('.proof[data-proof="0"] picture img',{scale:1.055,xPercent:-.45,duration:7.8,yoyo:true,repeat:-1,ease:'sine.inOut',paused:true}));
     loops.set(2,gs.to('.proof[data-proof="2"] picture img',{scale:1.15,duration:10,yoyo:true,repeat:-1,ease:'sine.inOut',paused:true}));
     gs.to('.wind-actor',{xPercent:-14,yPercent:7,ease:'none',scrollTrigger:{trigger:cover,start:'top 45%',end:'bottom top',scrub:.44}});
     if(window.SplitText){
        words=SplitText.create($('.ink-sentence'),{type:'words'});
        gs.from(words.words,{color:'#aaa9a1',duration:1,stagger:.19,ease:'none',scrollTrigger:{trigger:'.ink-sentence',start:'top 87%',end:'bottom 54%',scrub:.22}});
     }
     all('.product-plate').forEach((el,i)=>{
       gs.from(el,{clipPath:i===2?'inset(0 44% 0 44%)':'inset(0 0 80% 0)',duration:1.12,ease:'power4.inOut',clearProps:'clipPath',scrollTrigger:{trigger:el,start:'top 96%',once:true}});
       gs.from(el.parentElement.querySelectorAll('.product-edition,.product-blurb>*'),{y:44,opacity:0,stagger:.075,duration:.9,ease:'power4.out',clearProps:'opacity,transform',scrollTrigger:{trigger:el.nextElementSibling,start:'top 99%',once:true}});
     });
     function pass(trigger){return {trigger,start:'top bottom',end:'bottom top',scrub:.48}}
     gs.fromTo('.hours-object',{rotation:-24,yPercent:14},{rotation:7,yPercent:-8,ease:'none',scrollTrigger:pass('.plate-0')});
     gs.fromTo('.hours-stack span',{yPercent:160},{yPercent:-115,ease:'power1.inOut',scrollTrigger:pass('.plate-0')});
     gs.to('.sound-needle',{x:()=>waveform.clientWidth*.73,ease:'none',scrollTrigger:{...pass(waveform),invalidateOnRefresh:true}});
     gs.fromTo('.sprint-print span',{xPercent:i=>-i*9},{xPercent:i=>i*4.5,ease:'none',scrollTrigger:pass('.plate-2')});
     gs.from('.print-strip a',{yPercent:22,opacity:.05,stagger:.08,ease:'power3.out',duration:1,clearProps:'transform,opacity',scrollTrigger:{trigger:'.print-strip',start:'top 96%',once:true}});
     gs.from('.bind-link > svg',{rotation:90,ease:'power3.out',scrollTrigger:{trigger:'.bind-link',start:'top 96%',end:'top 52%',scrub:.36}});
   });
   playFilm();
 }
 bindMotion();
 new MutationObserver(bindMotion).observe(root,{attributes:true,attributeFilter:['class']});
 reduced.addEventListener('change',bindMotion);
})();
