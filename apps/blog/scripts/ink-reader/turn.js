// Keep normal links and browser history. Only the title gets a shared snapshot.
(() => {
 const root=document.documentElement;
 const shelf=path=>/^\/(?:zh\/)?(?:essays|drafts)\/$/.test(path);
 const onList=shelf(location.pathname);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const eligible=()=>!reduce.matches&&!root.classList.contains('still')&&new URL(location.href).searchParams.get('motion')!=='off';
 const byPath=path=>Array.from(document.querySelectorAll('.work')).find(a=>a.pathname===path);
 const storageKey='ink.row';
 const read=()=>{try{return JSON.parse(sessionStorage.getItem(storageKey))}catch{return null}};
 function save(a){
   if(!a)return;
   const r=a.getBoundingClientRect();
   try{sessionStorage.setItem(storageKey,JSON.stringify({list:location.pathname,article:a.pathname,y:scrollY,left:r.left,top:r.top,w:r.width,h:r.height,width:innerWidth,at:Date.now()}))}catch{}
 }
 if(onList)document.addEventListener('click',e=>{
   if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
   save(e.target.closest('a.work'));
 });
 function restore(other){
   if(!onList||!other||other.origin!==location.origin)return;
   const s=read();
   if(s?.list!==location.pathname||s.article!==other.pathname||s.width!==innerWidth)return;
   scrollTo(0,s.y);
   // A webfont can rewrap the last line of a previous row. Retry only when
   // the original scroll position was clamped and the reader hasn't moved.
   const y=scrollY;
   if(y!==s.y)document.fonts.ready.then(()=>{if(scrollY===y)scrollTo(0,s.y)});
 }
 function match(vt,address,leaving){
   const other=address&&new URL(address,location.href);
   if(!leaving)restore(other);
   if(!vt)return;
   // A cancelled browser transition rejects ready even though navigation succeeds.
   vt.ready.catch(error=>{if(error.name!=='AbortError')console.warn(error)});
   if(!other||other.origin!==location.origin||onList===shelf(other.pathname)||!eligible()||other.searchParams.get('motion')==='off'){
     vt.skipTransition();return;
   }
   const title=onList?byPath(other.pathname):document.querySelector('.title h1');
   if(!title){vt.skipTransition();return}
   const r=title.getBoundingClientRect();
   // A heading far above the visible paragraph shouldn't fly through the viewport.
   if(r.top<0||r.bottom>innerHeight||(onList&&leaving&&other.hash)){
     vt.skipTransition();return;
   }
   const saved=read();
   const wrapped=r.height>32||(saved?.article===location.pathname&&saved.h>32);
   root.toggleAttribute('data-wrap',wrapped);
   title.style.viewTransitionName='ink-title';
   root.dataset.turn=onList===leaving?'open':'back';
   const clear=()=>{title.style.removeProperty('view-transition-name');delete root.dataset.turn;delete root.dataset.wrap};
   vt.finished.then(clear,clear);
 }
 addEventListener('pageswap',e=>match(e.viewTransition,e.activation?.entry?.url,true));
 addEventListener('pagereveal',e=>match(e.viewTransition,window.navigation?.activation?.from?.url,false));
 // No navigation intercept. Where page transitions aren't supported, animate the
 // actual title in place, only for a recent click and the exact same text layout.
 if(!('onpagereveal' in window)||!window.navigation){
   document.addEventListener('DOMContentLoaded',()=>{
     if(onList){if(document.referrer)restore(new URL(document.referrer));return}
     const s=read(),title=document.querySelector('.title h1');
     if(!title||!eligible()||!s||s.article!==location.pathname||s.width!==innerWidth||Date.now()-s.at>1700||scrollY||location.hash)return;
     const r=title.getBoundingClientRect();
     const factor=s.h>32||r.height>32?1:s.w/r.width;
     title.animate([{transformOrigin:'left center',transform:'translate('+(s.left-r.left)+'px,'+(s.top-r.top)+'px) scale('+factor+')'},{transformOrigin:'left center',transform:'none'}],{duration:305,easing:'cubic-bezier(.26,.73,.24,1)'});
     document.querySelector('article').animate([{opacity:0},{opacity:1}],{duration:195,delay:115,fill:'backwards'});
   });
 }
})();
