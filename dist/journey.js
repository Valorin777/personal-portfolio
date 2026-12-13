(() => {
 'use strict';
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const root=document.documentElement;
 const still=()=>root.classList.contains('motion-paused');
 const clip=n=>Math.min(1,Math.max(0,n));
 const smooth=n=>clip(n)**2*(3-2*clip(n));
 const between=(a,b,t)=>smooth((t-a)/(b-a));
 const lens=$('.gravity'),intro=$('.intro'),deck=$('.deck'),theatre=$('.theatre'),stage=$('.showcase');
 const mute=$('.silence'),audio=$('[data-sound]');
 const syncSound=()=>{
   mute.hidden=audio.getAttribute('aria-pressed')!=='true'||scrollY<innerHeight*.25;
   mute.classList.toggle('over-film',scrollY<stage.offsetTop+stage.clientHeight-85);
 };
 mute.addEventListener('click',()=>audio.click());
 new MutationObserver(syncSound).observe(audio,{attributes:true,attributeFilter:['aria-pressed']});
 const controls=$('.timeline'), sections=all('[data-film]'), pickers=all('[data-index]');
 const panels=sections.map(item=>({item,info:item.querySelector('.seq-info'),visual:item.querySelector('.seq-image')}));
 const title=$('.signature'),ticks=$('[data-clock]'), chips=all('.reel-chip');
 const copy=$('[data-copy]'), story=$('.lab-story'), rim=$('.rim');
 const g=window.gsap;
 if(g&&window.CustomEase&&window.ScrollTrigger){
   g.registerPlugin(window.CustomEase,window.ScrollTrigger);
   CustomEase.create('iris','M0,0 C0.2,0.014 0.13,0.726 0.398,0.912 0.53,1.003 0.816,1 1,1');
   ScrollTrigger.config({ignoreMobileResize:true});
 }
 const zone = new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const stamp=()=>{ticks.textContent=zone.format(Date.now());};
 stamp(); setInterval(()=>{if(!document.hidden&&!still())stamp();},1000);
 // Motion never gates navigation. Even without JS, all links remain in document flow.
 root.classList.add('flying');
 controls.hidden=false;
 let entrance;
 if(g&&!still()&&scrollY<30&&!location.hash){
   entrance = g.timeline({defaults:{ease:'power4.out',duration:1.04}})
    .from('.site-head > *',{opacity:0,y:-16,stagger:.07,clearProps:'transform,opacity'},0)
    .from('.signature path',{opacity:0,y:63,scaleY:.67,skewX:-5,stagger:.047,ease:'iris',transformOrigin:'50% 90%'},.04)
    .from('.intro .pilot,.intro p,.launch',{opacity:0,y:18,stagger:.095},.15)
    .from('.intro .name-rule',{scaleX:0,duration:1.04,ease:'iris'},.24)
    .from('.deck > *',{opacity:0,y:20,stagger:.07},.4);
 }
 let chip=0,held=false,forced=false;
 function advance(){
   chips[chip].hidden=true;
   chip=(chip+1)%chips.length;
   const node=chips[chip]; node.hidden=false;
   if(!still()&&g){
     g.fromTo(node.querySelector('img'),{clipPath:'inset(0 100% 0 0)',scale:1.08},{clipPath:'inset(0% 0% 0% 0%)',scale:1,ease:'iris',duration:.66,overwrite:true});
     g.fromTo(node.querySelectorAll('small,strong'),{y:15,opacity:.08},{y:0,opacity:1,stagger:.055,duration:.61,ease:'power3.out',overwrite:true});
   }
 }
 $('.trailer').addEventListener('pointerenter',()=>held=true);
 $('.trailer').addEventListener('pointerleave',()=>held=false);
 $('[data-skip]').addEventListener('click',()=>{forced=true;advance();});
 setInterval(()=>{if(!forced&&!document.hidden&&!held&&!still()&&scrollY<50&&!$('.trailer').matches(':focus-within'))advance();},7700);
 if(navigator.clipboard){
   copy.hidden=false;
   let reset;
   copy.addEventListener('click', async()=>{
     try{await navigator.clipboard.writeText(copy.dataset.copy);copy.lastElementChild.textContent='Скопировано';}
     catch{copy.lastElementChild.textContent=copy.dataset.copy;}
     clearTimeout(reset);reset=setTimeout(()=>copy.lastElementChild.textContent='',2100);
   });
 }
 if (g && matchMedia('(hover:hover) and (pointer:fine)').matches){
   for(const node of all('[data-magnet]')){
     node.addEventListener('pointermove',e=>{
       if(still())return;
       const box=node.getBoundingClientRect();
       g.to(node,{x:(e.clientX-box.left-box.width*.5)*.11,y:(e.clientY-box.top-box.height*.5)*.26,duration:.46,ease:'power3.out',overwrite:'auto'});
     });
     node.addEventListener('pointerleave',()=>g.to(node,{x:0,y:0,duration:still()?0:.78,ease:'power4.out',overwrite:'auto'}));
   }
   const glyphs=all('.signature path');
   title.parentNode.style.pointerEvents='auto';
   title.addEventListener('pointermove',e=>{
     if(still()||entrance?.isActive())return;
     const r=title.getBoundingClientRect();
     const loc=(e.clientX-r.left)/r.width*glyphs.length-.5;
     glyphs.forEach((p,i)=>g.to(p,{y:-9*Math.exp(-((i-loc)**2)),duration:.37,overwrite:'auto'}));
   });
   title.addEventListener('pointerleave',()=>{if(!entrance?.isActive())g.to(glyphs,{y:0,duration:.7,ease:'iris',overwrite:'auto'});});
 }
 const words=story.textContent.split(' ').map(value=>{
   const el=document.createElement('span');el.textContent=value+' ';return el;
 });
 story.replaceChildren(...words);
 for(const panel of panels) {
   const h=panel.info.querySelector('h3');
   const title=h.firstChild.textContent;
   const row=document.createElement('span');
   const line=document.createElement('span');
   line.textContent=title;
   row.className='heading-row';row.append(line);h.firstChild.replaceWith(row);
   panel.line=line;
   panel.tag=panel.info.querySelector('.meta');
   panel.annotation=panel.info.querySelector('p');
   panel.cta=panel.info.querySelector('.sequence-cta');
   panel.secondary=h.querySelector('em');
 }
 const video=$('.seq-image video');
 video.addEventListener('playing',()=>video.classList.add('playing'));
 video.addEventListener('pause',()=>video.classList.remove('playing'));
 let current=-1,liveVideo=false;
 let tick=0,last=0,target=0,at=0,start=0,range=1,height=1,prevP=-1,labTop=0,contactTop=0;
 let paused=still(),changing=false,needsUpdate=true;
 const size=()=>{
   start=stage.getBoundingClientRect().top+scrollY;
   height=theatre.clientHeight;
   range=Math.max(1,stage.clientHeight-height);
   labTop=story.getBoundingClientRect().top+scrollY;
   contactTop=$('.transmission').getBoundingClientRect().top+scrollY;
   at=target=scrollY;needsUpdate=true;wake();
 };
 function activate(i){
   if(current===i)return;
   current=i;
   panels.forEach(({item},j)=>{item.inert=i!==j;pickers[j].setAttribute('aria-pressed',String(i===j));});
   document.dispatchEvent(new CustomEvent('flight:change',{detail:{index:i}}));
 }
 function play(enabled){
   if(liveVideo===enabled)return;
   liveVideo=enabled;
   if(!enabled)video.pause();else video.play().catch(()=>{});
 }
 function renderReel(y){
   // The closest two covers share the stage. Clip and depth change together.
   const fraction=clip((y-start)/range);
   const k=fraction*(panels.length-.08)+.04;
   const index=Math.max(0,Math.min(panels.length-1,Math.floor(k)));
   activate(index);
   for(const [j,{item,info,visual}] of panels.entries()){
     const phase=k-j;
     const show=paused?j===index:(phase>-.31&&phase<1.31);
     if(!show){
       if(item.style.visibility!=='hidden')item.style.visibility='hidden';
       continue;
     }
     item.style.visibility='visible';
     const begin=j===0||paused?1:between(-.31,.31,phase);
     const end=j===panels.length-1||paused?0:between(.69,1.31,phase);
     const cut=(1-begin)*100,angle=Math.sin(begin*Math.PI)*8;
     item.style.clipPath=begin>=1?'none':'polygon(0 '+(cut+angle)+'%,100% '+(cut-angle)+'%,100% 100%,0 100%)';
     item.style.pointerEvents=index===j?'auto':'none';
     item.style.setProperty('--phase',paused?'.42':clip(phase).toFixed(4));
     const z=paused?1:1.085-.07*clip(phase)+.12*(1-begin);
     visual.style.transform='translate3d(0,'+((1-begin)*-16-end*18)+'%,0) scale('+z+')';
     // Serialise each typographic plane around the midpoint of the cut.
     const {line,tag,annotation,cta,secondary}=panels[j];
     const on=paused||j===0?1:between(.29,.97,begin);
     const off=paused?0:between(0,.61,end);
     const action=1-on-off;
     const tagOpacity=paused?1:between(.35,.8,begin)*(1-between(0,.48,end));
     info.style.transform='translate3d(0,'+(action*14)+'%,0)';
     info.style.opacity=String(clip((begin-.15)*3)*(1-between(.18,.61,end)));
     line.style.transform='translate3d(0,'+(action*112)+'%,0)';
     tag.style.transform='translate3d('+action*60+'px,0,0)';
     tag.style.opacity=tagOpacity;
     if(secondary)secondary.style.transform='translate3d('+(-action*24)+'%,0,0)';
     annotation.style.transform='translateY('+action*27+'px)';
     cta.style.transform='translateY('+action*43+'px)';
     cta.style.opacity=clip(1-Math.abs(action)*1.5);
     if(!paused&&j===3)visual.style.setProperty('--reveal',smooth((phase-.16)*1.65));
     pickers[j].style.setProperty('--fraction',String(paused?1:clip(phase)));
   }
   play(!paused&&index===1&&y>start-height*.06&&y<start+range+height&&!document.hidden);
 }
 function paint(dt){
   const y=at;
   const dist=clip(y/start);
   const part=paused?0:dist;
   const entry=paused?1:between(.56,1,part);
   if(needsUpdate||changing){
     if(prevP!==part){document.dispatchEvent(new CustomEvent('flight:scroll',{detail:part}));prevP=part;}
     intro.style.transform='translate3d('+(-26*part*part)+'%, '+(-part*26)+'%,0) scale('+(1+.34*part)+')';
     lens.style.pointerEvents=part>.18?'none':'auto';
     lens.style.opacity=1-between(0,.21,part);
     intro.style.opacity=String(1-between(.03,.54,part));
     deck.style.opacity=String(1-between(.01,.26,part));
     deck.style.transform='translateY('+part*60+'px)';
     const detached=entry<1&&!paused;
     theatre.style.visibility=detached&&entry===0?'hidden':'visible';
     theatre.style.transform=detached?'translate3d(0,'+Math.min(0,target-start)+'px,0)':'none';
     theatre.style.clipPath=detached?'circle('+(entry*76)+'% at '+(50+(1-entry)*6)+'% 50%)':'none';
     theatre.style.opacity=detached?String(clip(entry*4)):'1';
     theatre.style.pointerEvents=detached&&entry<.62?'none':'auto';
     theatre.inert=detached&&entry<.4;
     intro.toggleAttribute('inert',part>.51);
     deck.toggleAttribute('inert',part>.25);
     renderReel(y);
     if(y+height>labTop-50&&y<labTop+height||needsUpdate){
       const pct=clip((y+height*.91-labTop)/(height*.37));
       words.forEach((w,i)=>w.style.opacity=String(paused?1:.35+.65*clip(pct*(words.length+2)-i)));
     }
     if(y+height>=contactTop||needsUpdate)rim.style.transform='translateY('+(paused?0:110*(1-clip((y+height-contactTop)/height)))+'px)';
   }
 }
 function wake(){if(!tick&&!document.hidden)tick=requestAnimationFrame(loop);}
 function loop(now){
   tick=0;
   const dt=last?Math.min(.06,(now-last)/1000):.016;last=now;
   const delta=target-at;
   changing=Math.abs(delta)>.08;
   at+=changing&&!paused&&Math.abs(delta)<height*1.25 ? delta*(1-Math.exp(-dt*17.8)) : delta;
   paint(dt);
   needsUpdate=false;
   if(changing)wake();
 }
 function track(){
   target=Math.max(0,scrollY);needsUpdate=true;wake();
   if(audio.getAttribute('aria-pressed')==='true')syncSound();
 }
 function seek(index){
   const i=(index+panels.length)%panels.length;
   const position=start+range*(i+.33)/(panels.length-.08);
   scrollTo({top:position,behavior:paused?'instant':'smooth'});
 }
 function motion(){
   paused=still();
   if(paused){entrance?.progress(1);}
   needsUpdate=true;wake();
 }
 new MutationObserver(motion).observe(root,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(size).observe(stage);
 addEventListener('resize',size,{passive:true});
 addEventListener('scroll',track,{passive:true});
 document.fonts.ready.then(size);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){cancelAnimationFrame(tick);tick=0;play(false);}
   else{last=0;track();}
 });
 lens.addEventListener('click',()=>{
   if(paused){$('.launch').click();return;}
   document.dispatchEvent(new CustomEvent('flight:boost'));
 });
 if(g&&window.ScrollTrigger){
   // A contact sheet unfolds one plane at a time as the viewer arrives.
   const scenes=g.matchMedia();
   const sheet=$('.archive-strip');
   let context;
   const configure=()=>{
     context?.revert();
     if(still())return;
     context=g.context(()=>{
       const cells=all('.archive-cell').filter(node=>node.offsetWidth>0);
       const center=(cells.length-1)*.5;
       g.timeline({scrollTrigger:{trigger:sheet,start:'top bottom',end:'center 56%',scrub:.38,invalidateOnRefresh:true}})
         .from(cells,{x:(i,el)=>(center-i)*(el.offsetWidth+4)*.93,yPercent:i=>Math.abs(center-i)*13+20,
           rotationY:i=>(center-i)*12,rotationZ:i=>(center-i)*1.65,
           scale:.8,opacity:0,stagger:{each:.076,from:'center'},ease:'power2.out',duration:1.14},0);
       g.from('.archive-open>*',{yPercent:34,opacity:.1,ease:'power2.out',stagger:.14,scrollTrigger:{trigger:'.archive-open',start:'top 98%',end:'top 70%',scrub:.32}});
       g.from('.lab-copy h2',{clipPath:'inset(0 100% 0 0)',x:-30,ease:'iris',scrollTrigger:{trigger:'.lab',start:'top 89%',end:'top 36%',scrub:.28}});
       g.from('.transmission h2>a',{yPercent:25,letterSpacing:'.04em',opacity:.1,scrollTrigger:{trigger:'.transmission',start:'top 83%',end:'top 31%',scrub:.3}});
       g.from('.transmission .signal-line>*',{y:21,opacity:.22,stagger:.14,scrollTrigger:{trigger:'.transmission',start:'top 60%',end:'top 30%',scrub:.35}});
     });
   };
   scenes.add({phone:'(max-width:760px)',large:'(min-width:761px)',portrait:'(max-aspect-ratio:4/5)'},()=>{
     configure();return ()=>context?.revert();
   });
   let flag=still();
   new MutationObserver(()=>{if(still()!==flag){flag=still();configure();}}).observe(root,{attributes:true,attributeFilter:['class']});
   const trigger=$('.archive-open');
   trigger.addEventListener('pointerenter',()=>{
     if(still())return;
     g.fromTo('.archive-cell>div',{y:0},{y:-15,duration:.31,stagger:.032,ease:'sine.inOut',yoyo:true,repeat:1,overwrite:true});
   });
   const onScreen=all('.reel-picker button,.reel-arrows button,.modes button');
   onScreen.forEach(button=>button.addEventListener('click',()=>{
     if(!still())g.fromTo(button,{scale:.89},{scale:1,duration:.56,ease:'iris',overwrite:'auto'});
   }));
 }
 if(g){
   const tilt=value=>g.to(theatre,{'--tilt':value,duration:.72,overwrite:'auto',ease:'power3.out'});
   theatre.style.setProperty('--tilt','0px');
   theatre.addEventListener('pointermove',e=>{
     if(!paused&&e.pointerType!=='touch')tilt((e.clientX/innerWidth-.5)*36+'px');
   },{passive:true});
 }
 pickers.forEach((b,i)=>b.addEventListener('click',()=>seek(i)));
 all('[data-delta]').forEach(b=>b.addEventListener('click',()=>seek(current+Number(b.dataset.delta))));
 document.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
   const dir=e.key==='ArrowRight'?1:-1;
   if(scrollY>=start-3&&scrollY<=start+range+3){e.preventDefault();seek(current+dir);}
   else if(scrollY<start*.28){
     e.preventDefault();forced=true;
     if(dir<0){chips[chip].hidden=true;chip=(chip+chips.length-2)%chips.length;}
     advance();
   }
 });
 let touch;
 theatre.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null;},{passive:true});
 theatre.addEventListener('touchend',e=>{
   if(!touch)return;
   const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
   if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.6)seek(current+Math.sign(-dx));
   touch=null;
 },{passive:true});
 // Local anchors keep their native destinations for keyboard, history and deep links.
 all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.classList.contains('skip'))return;
   const dest=document.getElementById(a.hash.slice(1));if(!dest)return;
   e.preventDefault();
   history.pushState(null,'',a.hash);
   dest.scrollIntoView({behavior:paused?'instant':'smooth',block:'start'});
 }));
 const direct=sections.findIndex(el=>location.hash==='#'+el.id);
 size();if(direct>=0)seek(direct);
})();
