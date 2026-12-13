(() => {
 'use strict';
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const root=document.documentElement;
 const still=()=>root.classList.contains('motion-paused');
 const clip=n=>Math.min(1,Math.max(0,n));
 const smooth=n=>clip(n)**2*(3-2*clip(n));
 const between=(a,b,t)=>smooth((t-a)/(b-a));
 const sky=$('.cosmos'),eva=$('.eva'),intro=$('.intro'),deck=$('.deck'),theatre=$('.theatre'),stage=$('.showcase');
 const controls=$('.timeline'), sections=all('[data-film]'), pickers=all('[data-index]');
 const panels=sections.map(item=>({item,info:item.querySelector('.seq-info'),visual:item.querySelector('.seq-image')}));
 const title=$('.signature'),ticks=$('[data-clock]'), chips=all('.reel-chip');
 const copy=$('[data-copy]'), story=$('.lab-story'), rim=$('.rim');
 const g=window.gsap;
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
    .from('.signature path',{opacity:0,y:52,scaleY:.48,skewX:-19,stagger:.045,transformOrigin:'50% 90%'},.04)
    .from('.intro .pilot,.intro p,.launch',{opacity:0,y:18,stagger:.095},.15)
    .from('.deck > *',{opacity:0,y:20,stagger:.07},.4);
 }
 let chip=0,held=false,forced=false;
 function advance(){
   chips[chip].hidden=true;
   chip=(chip+1)%chips.length;
   const node=chips[chip]; node.hidden=false;
   if(!still()&&g)g.from(node.children,{y:9,opacity:.08,duration:.48,stagger:.065,ease:'power3.out',overwrite:true});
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
     node.addEventListener('pointerleave',()=>g.to(node,{x:0,y:0,duration:still()?0:.78,ease:'elastic.out(1,.5)',overwrite:'auto'}));
   }
   const glyphs=all('.signature path');
   title.parentNode.style.pointerEvents='auto';
   title.addEventListener('pointermove',e=>{
     if(still()||entrance?.isActive())return;
     const r=title.getBoundingClientRect();
     const loc=(e.clientX-r.left)/r.width*glyphs.length-.5;
     glyphs.forEach((p,i)=>g.to(p,{y:-9*Math.exp(-((i-loc)**2)),duration:.37,overwrite:'auto'}));
   });
   title.addEventListener('pointerleave',()=>{if(!entrance?.isActive())g.to(glyphs,{y:0,duration:.7,ease:'elastic.out(1,.55)',overwrite:'auto'});});
 }
 const words=story.textContent.split(' ').map(value=>{
   const el=document.createElement('span');el.textContent=value+' ';return el;
 });
 story.replaceChildren(...words);
 const video=$('.seq-image video');
 video.addEventListener('playing',()=>video.classList.add('playing'));
 video.addEventListener('pause',()=>video.classList.remove('playing'));
 let current=-1,liveVideo=false,tx=0,ty=0,cx=0,cy=0,hover=0,boost=0,flyTime=0;
 let tick=0,last=0,target=0,at=0,start=0,range=1,height=1,prevP=-1,labTop=0,contactTop=0;
 let paused=still(),changing=false,needsUpdate=true,follow=false;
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
     const cut=(1-begin)*100,angle=Math.sin(begin*Math.PI)*10;
     item.style.clipPath=begin>=1?'none':'polygon(0 '+(cut+angle)+'%,100% '+(cut-angle)+'%,100% 100%,0 100%)';
     item.style.pointerEvents=index===j?'auto':'none';
     item.style.setProperty('--phase',paused?'.42':clip(phase).toFixed(4));
     const z=paused?1:1.085-.07*clip(phase)+.12*(1-begin);
     visual.style.transform='translate3d(0,'+((1-begin)*-16-end*18)+'%,0) scale('+z+')';
     const pull=paused?0:58*(1-begin)-end*57;
     info.style.transform='translate3d(0,'+pull+'%,0)';
     info.style.opacity=String(clip(1-2*end)*clip(2*begin-.45));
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
     intro.style.transform='translate3d('+(-32*part*part)+'%, '+(-part*37)+'%,0) scale('+(1+.28*part)+')';
     intro.style.opacity=String(1-between(.03,.54,part));
     deck.style.opacity=String(1-between(.01,.26,part));
     deck.style.transform='translateY('+part*60+'px)';
     const detached=target<start&&entry<1&&!paused;
     theatre.style.visibility=detached&&entry===0?'hidden':'visible';
     theatre.style.transform=detached?'translate3d(0,'+(target-start)+'px,0)':'none';
     theatre.style.clipPath=detached?'circle('+(entry*76)+'% at '+(50+(1-entry)*6)+'% 50%)':'none';
     theatre.style.opacity=detached?String(clip(entry*4)):'1';
     theatre.style.pointerEvents=detached&&entry<.62?'none':'auto';
     renderReel(y);
     if(y+height>labTop-50&&y<labTop+height||needsUpdate){
       const pct=clip((y+height*.91-labTop)/(height*.37));
       words.forEach((w,i)=>w.style.opacity=String(paused?1:.35+.65*clip(pct*(words.length+2)-i)));
     }
     if(y+height>=contactTop||needsUpdate)rim.style.transform='translateY('+(paused?0:110*(1-clip((y+height-contactTop)/height)))+'px)';
   }
   if(y<start||needsUpdate){
     const f=1-Math.exp(-dt*5);
     cx+=(tx-cx)*f;cy+=(ty-cy)*f;
     if(!paused){flyTime+=dt;boost*=Math.exp(-dt*2.35);}
     const lift=paused?0:Math.sin(flyTime*.81)*10-cy*17;
     const drift=paused?0:Math.sin(flyTime*.52)*9-cx*25;
     const spin=paused?0:Math.sin(flyTime*.57)*5+cx*7+part*115-boost*23;
     eva.style.transform='translate(-50%,-50%) translate3d('+(drift+part*innerWidth*.106)+'px,'+(lift-part*height*.24)+'px,0) rotate('+spin+'deg) scale('+((1-.96*part)*(1+boost*.55+hover*.13))+')';
     eva.style.opacity=String(1-between(.4,.69,part));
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
   if(changing||(!paused&&target<start))wake();
 }
 function track(){
   target=Math.max(0,scrollY);needsUpdate=true;wake();
 }
 function seek(index){
   const i=(index+panels.length)%panels.length;
   const position=start+range*(i+.33)/(panels.length-.08);
   scrollTo({top:position,behavior:paused?'instant':'smooth'});
 }
 function motion(){
   paused=still();
   if(paused){entrance?.progress(1);boost=hover=0;}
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
 sky.addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;},{passive:true});
 sky.addEventListener('pointerleave',()=>{tx=ty=0;});
 eva.addEventListener('pointerenter',()=>{if(!paused)hover=1;});
 eva.addEventListener('pointerleave',()=>{hover=0;});
 eva.addEventListener('click',()=>{
   if(paused){$('.launch').click();return;}
   boost=1.28;document.dispatchEvent(new CustomEvent('flight:boost'));
 });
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
