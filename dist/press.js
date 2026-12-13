(() => {
 'use strict';
 const doc=document.documentElement;
 const city=document.querySelector('[data-city]');
 const local=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 function tick(){ if(!document.hidden){city.textContent=local.format(new Date());city.parentNode.hidden=false} }
 if(city){ tick();setInterval(tick,1000);document.addEventListener('visibilitychange',tick) }
 const copy=document.querySelector('[data-copy]');
 if(copy && navigator.clipboard?.writeText){
   const announce=copy.nextElementSibling;
   const initial=copy.textContent;
   copy.hidden=false;
   let t;
   copy.addEventListener('click',async()=>{
     clearTimeout(t);
     try{await navigator.clipboard.writeText(copy.dataset.copy);copy.textContent='Ссылка скопирована'}
     catch{
       const range=document.createRange();range.selectNodeContents(copy.previousElementSibling);
       const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
       copy.textContent='Скопируйте выделенный ник';
     }
     announce.textContent=copy.textContent;t=setTimeout(()=>{copy.textContent=initial;announce.textContent=''},2600);
   });
 }
 const gs=window.gsap;
 if (!gs || !window.ScrollTrigger) return;
 gs.registerPlugin(ScrollTrigger);
 if (window.CustomEase){gs.registerPlugin(CustomEase);CustomEase.create('imprint','M0,0 C0.73,0 0.13,1 1,1')}
 if(window.SplitText)gs.registerPlugin(SplitText);
 const footer=document.querySelector('.site-end'), stamp=document.querySelector('.press-brand svg'), word=footer.querySelector('.press-telegram > span');
 let active,ctx,split;
 const ready=()=>!doc.classList.contains('motion-paused')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const render=()=>{
   const state=ready();
   if(active===state)return;
   active=state;
   ctx?.revert();split?.revert();
   if(!state)return;
   ctx=gs.context(()=>{
      if(window.SplitText){
        split=SplitText.create(word,{type:'chars',charsClass:'distribute',smartWrap:true});
        gs.from(split.chars,{yPercent:64,rotate:6,stagger:.058,ease:'power3.out',scrollTrigger:{trigger:footer,start:'top 98%',end:'bottom 100%',scrub:.5}});
      }
      gs.from('.press-telegram svg',{xPercent:-36,yPercent:66,rotation:44,ease:'power2.out',scrollTrigger:{trigger:footer,start:'top 96%',end:'bottom 100%',scrub:.42}});
   },footer);
 };
 render();
 new MutationObserver(render).observe(doc,{attributes:true,attributeFilter:['class']});
 stamp.parentNode.addEventListener('pointerenter',()=>{
   if(!active)return;
   gs.fromTo(stamp.children,{xPercent:-110,skewX:20},{duration:.64,stagger:.055,ease:'expo.out',xPercent:0,skewX:0,overwrite:true,clearProps:'transform'});
 });
})();
