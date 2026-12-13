'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement, toc=$('#contents');
const params=new URLSearchParams(location.search), modes=['spine','argument','full'];
const wide=matchMedia('(min-width:1230px)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const sliders=all('.sliders input');
const element=(tag,cls,text)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;
 return node;
};
let story=book.find(s=>s.url.replace(/\/$/,'')===location.pathname.replace(/\/(index\.html)?$/,''))||book[0];
let lang=Number(story.lang==='zh'),deep=Boolean(story.depths);
let pass=deep?modes.indexOf(params.get('depth')||story.defaultPass):2;
if(pass<0)pass=2;
let levels=story.sections.map(()=>pass);
if(deep)for(const str of (params.get('open')||'').split(',')){
 const [seq,d]=str.split('-').map(Number);
 if(Number.isInteger(seq)&&seq>=1&&seq<=levels.length&&modes[d])levels[seq-1]=d;
}
// A note's number belongs to its own translation. Keep manual toggles
// independent when reading the same essay in the other language.
const noteIds=doc=>doc.notes.map((_,i)=>String(i+1));
function defaultOptions(doc){
 return {motion:true,opened:new Set(doc.lang==='zh'?noteIds(doc):[])};
}
const editions=new Map(book.map(doc=>[doc,defaultOptions(doc)]));
let options=editions.get(story);
options.motion=params.get('motion')!=='off';
const text=(en,zh)=>lang?zh:en;
function describe(el,en,zh){el.title=text(en,zh);el.setAttribute('aria-label',el.title)}

// The CSS cascade owns the scale. Keep only deliberate adjustments, separate
// for each language and font. Opening a shared link never writes preferences.
const typeKey=()=> 'ink.essay.type.v1.'+story.lang;
function savedType(){
 try {
  const p=JSON.parse(localStorage.getItem(typeKey()));
  if(p&&typeof p==='object'&&!Array.isArray(p))return p;
 }catch{}
 return {};
}
const fontButtons=all('#tray [data-font]');
const fontNames=fontButtons.map(b=>b.dataset.font);
const validFace=f=>fontButtons.some(b=>b.dataset.font===f&&(lang||!b.hasAttribute('data-zh')));
let prefs,face;
function loadType(query){
 prefs=savedType();
 const requested=query?.get('face');
 face=validFace(requested)?requested:validFace(prefs.face)?prefs.face:'serif';
 for(const font of fontNames){
   const values={};
   for(const el of sliders){
    if(!lang&&el.closest('[data-zh]'))continue;
    const n=Number((font===face&&query?.has(el.id))?query.get(el.id):prefs[font]?.[el.id]);
    if(n>=+el.min&&n<=+el.max)values[el.id]=n;
   }
   prefs[font]=values;
 }
}
function saveType(){
 try{localStorage.setItem(typeKey(),JSON.stringify({face,...Object.fromEntries(fontNames.map(n=>[n,prefs[n]]))}))}catch{}
 syncUrl();
}
loadType(params);
function hashId(){try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}}
function urlFor(next,depth,parts=[],hash=''){
 const url=new URL(location);
 url.search='';url.hash=hash;
 url.pathname=next.url;
 if(next.depths){
  url.searchParams.set('depth',modes[depth]);
  const overrides=parts.flatMap((d,i)=>d===depth?[]:[(i+1)+'-'+d]);
  if(overrides.length)url.searchParams.set('open',overrides.join(','));
 }
 if(face!=='serif')url.searchParams.set('face',face);
 if(!options.motion)url.searchParams.set('motion','off');
 for(const [id,n] of Object.entries(prefs[face]))url.searchParams.set(id,n);
 return url;
}
function syncUrl(hash=location.hash){
 const url=urlFor(story,pass,levels,hash);
 if(!$('#tray').hidden&&params.get('type')==='open')url.searchParams.set('type','open');
 try{history.replaceState(null,'',url)}catch{}
 $('.other').href=urlFor(story.next,0);
}
function applyType(){
 root.dataset.face=face;
 for(const b of fontButtons)b.setAttribute('aria-pressed',b.dataset.font===face);
 const style=getComputedStyle(root);
 const defaults=sliders.map(el=>parseFloat(style.getPropertyValue('--essay-'+el.id)));
 sliders.forEach((el,i)=>{
  const id=el.id,unit=id==='lead'?'':'px';
  if(prefs[face][id]===defaults[i])delete prefs[face][id];
  const custom=prefs[face][id], val=custom??defaults[i];
  if(custom==null)root.style.removeProperty('--'+id);
  else root.style.setProperty('--'+id,custom+unit);
  el.value=val;
  const label=(id==='step'?Number($('#size').value)+val:val)+unit;
  el.parentElement.querySelector('output').value=label;
  el.setAttribute('aria-valuetext',label);
  el.style.setProperty('--fill',100*(val-el.min)/(el.max-el.min)+'%');
 });
 $('#motion').checked=options.motion&&!reduce.matches;
 $('#motion').disabled=reduce.matches;
 root.classList.toggle('still',!$('#motion').checked);
 fitMenu();
}
const moving=()=>options.motion&&!reduce.matches;
function reflowNotes(){
 if(!wide.matches)return;
 let previous=-Infinity;
 for(const note of all('.note:not([hidden])')){
  const top=note.parentElement.getBoundingClientRect().top;
  const ref=document.getElementById('ref-'+note.dataset.num);
  const start=Math.max(previous,ref.getBoundingClientRect().top-1);
  note.style.setProperty('--note-top',Math.max(0,start-top)+'px');
  previous=start+note.offsetHeight+16;
 }
}
function updateNotes(){
 const visible=all('.ref');
 for(const button of visible){
   const open=options.opened.has(button.dataset.num);
   button.setAttribute('aria-expanded',open);
   document.getElementById('note-'+button.dataset.num).hidden=!open;
 }
 const count=visible.filter(b=>options.opened.has(b.dataset.num)).length;
 $('#allnotes').disabled=!visible.length;
 $('#allnotes').checked=visible.length>0&&count===visible.length;
 $('#allnotes').indeterminate=count>0&&count<visible.length;
 reflowNotes();
}
function video(block){
 const fig=$('#video').content.firstElementChild.cloneNode(true),item=s=>fig.querySelector(s);
 const poster=item('.poster'),img=item('img'),player=item('.player'),caption=item('figcaption'),stop=item('.stop');
 const thumbs='https://i.ytimg.com/vi/'+block.video+'/';
 const link=item('figcaption a');
 link.href='https://www.youtube.com/watch?v='+block.video;
 link.textContent=text('Open on YouTube ↗','前往 YouTube ↗');
 stop.textContent=text('Close video','关闭视频');
 item('.fallback').textContent=block.episode;
 img.onerror=()=>{
  if(img.src.endsWith('maxresdefault.jpg'))img.src=thumbs+'hqdefault.jpg';
  else{img.hidden=true;caption.hidden=false;stop.hidden=true}
 };
 img.src=thumbs+'maxresdefault.jpg';
 poster.setAttribute('aria-label',text('Play video, ','播放视频，')+block.episode);
 poster.onclick=()=>{
  const frame=element('iframe');frame.title=block.episode;
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src='https://www.youtube-nocookie.com/embed/'+block.video+'?autoplay=1&rel=0';
  poster.hidden=true;stop.hidden=player.hidden=caption.hidden=false;
  player.replaceChildren(frame);frame.focus({preventScroll:true});
 };
 stop.onclick=()=>{
  player.replaceChildren();stop.hidden=player.hidden=true;poster.hidden=false;caption.hidden=!img.hidden;poster.focus({preventScroll:true});
 };
 return fig;
}
function pencil(node){
 node.insertAdjacentHTML('beforeend','<svg class="loop" viewBox="0 0 35 26" aria-hidden="true"><path class="round" pathLength="1" d="M23.6 2.8C14.5 1.5 2.4 6.2 2.5 14.6C2.6 21.7 13 24.9 23.4 21.8C30.1 19.8 34.6 14.4 32 8.5C29.6 3.1 20.9 2.2 14.5 4.5"/><path class="dash" pathLength="1" d="M19.9 24.1Q26.6 23.6 30.7 20.4"/></svg>');
}
function write(node,blocks,prefix){
 const frag=document.createDocumentFragment();
 blocks.forEach((b,i)=>{
  if(b.video){const movie=video(b);movie.dataset.pos=prefix+i;frag.append(movie);return}
  const group=element('div','group'),p=element('p');
  group.dataset.pos=prefix+i;
  if(b.html!==undefined){group.innerHTML=b.html;group.classList.add('object')}
  else{p.innerHTML=b;group.append(p)}
  for(const sup of group.querySelectorAll('sup[data-note]')){
    const n=sup.dataset.note,ref=element('button','ref',n);
    pencil(ref);ref.id='ref-'+n;ref.dataset.num=n;
    ref.setAttribute('aria-controls','note-'+n);ref.setAttribute('aria-label',text('Note ','注释 ')+n);
    const aside=element('aside','note');aside.id='note-'+n;aside.setAttribute('role','note');aside.dataset.num=n;
    aside.innerHTML=story.notes[Number(n)-1];aside.prepend(element('small',null,n));
    aside.hidden=!options.opened.has(n);
    ref.onclick=()=>{
      if(options.opened.has(n))options.opened.delete(n);else options.opened.add(n);
      updateNotes();
      if(!aside.hidden)lightIn(aside);
    };
    sup.replaceChildren(ref);sup.before(document.createTextNode('\u2060'));group.append(aside);
  }
  frag.append(group);
 });
 node.replaceChildren(frag);
}
function shell(){
 const alt=story.next;
 root.lang=text('en','zh-Hans');root.dataset.deep=deep;
 for(const node of all('#tray [data-zh]'))node.hidden=!lang;
 $('[data-font=serif]').textContent=text('衬线','宋体');
 $('[data-font=sans]').textContent=text('无衬线','苹方');
 document.title=story.title+' · Feitong Yang';
 const home=$('.home');
 home.dataset.hint=text('Home','首页');
 home.setAttribute('aria-label',text('Home','回到首页'));
 $('#essay').lang=root.lang;
 root.dataset.draft=story.draft;
 $('#language').hidden=book.length<2;
 $('.index').href=story.draft?'/drafts/':text('/essays/','/zh/essays/');
 const indexHint=story.draft?text('Local drafts','本地草稿'):text('All essays','所有文章');
 $('.index').setAttribute('aria-label',indexHint);$('.index').dataset.hint=indexHint;
 $('.other span').textContent=alt.title;$('.other').href=urlFor(alt,0);
 $('h1').textContent=story.title;
 $('time').dateTime=story.date;
 $('time').textContent=new Date(story.date).toLocaleDateString(text('en-GB','zh-CN'),{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
 const language=$('#language');
 language.setAttribute('aria-label',text('Read in Chinese','切换至英文'));
 toIndex.dataset.hint=text('Contents','目录');
 toIndex.setAttribute('aria-label',toIndex.dataset.hint);
 $('#noSections').href=$('.index').href;
 $('#noSections').dataset.hint=story.draft?text('Drafts','草稿'):text('Essays','文章');
 $('#noSections').setAttribute('aria-label',indexHint);
 $('#noSections').hidden=Boolean(story.sections.length||book.length>1);
 const menuHints=[home.dataset.hint,deep&&text('Reading depth','阅读层次'),story.sections.length&&toIndex.dataset.hint,book.length>1&&text('Language','语言'),!$('#noSections').hidden&&indexHint].filter(Boolean);
 more.setAttribute('aria-label',menuHints.join(text(', ','、'))||indexHint);
 back.textContent=text('‹ Contents','‹ 目录');
 toc.querySelector('nav').setAttribute('aria-label',text('Contents','目录'));
 const links=$('#contents nav');
 links.replaceChildren();
 story.sections.forEach((s,i)=>{
  const a=element('a');a.href='#'+encodeURIComponent(s.anchor);a.draggable=false;if(s.sub)a.className='minor';
  a.append(element('small',null,String(i+1).padStart(2,'0')),s.title);links.append(a);
 });
 const depth=$('#depth');depth.hidden=!deep;
 if(!deep)return;
 depth.replaceChildren();depth.setAttribute('aria-label',text('Reading depth','阅读层次'));
 story.depths.forEach((d,i)=>{
   const b=element('button','mode');b.dataset.pass=d.name;
   const duration=element('span','minute',d.time);
   duration.dataset.short=d.time.split(' ')[0]+'′';
   b.append(element('span',null,d.label),duration);
   b.setAttribute("aria-description",d.summary);b.setAttribute('aria-label',d.label+' '+d.time);
   b.onclick=()=>selectDepth(i);depth.append(b);
 });
 const cursor=element('span','cursor');
 cursor.setAttribute('aria-hidden','true');
 cursor.append(element('i'),element('i'),element('i'));depth.append(cursor);
 const restore=element('button','restore','↺');
 restore.append(element('span',null,text(' Reset sections',' 还原分节')));
 describe(restore,'Reset individual sections','还原单独展开或折叠的章节');
 restore.onclick=()=>selectDepth(pass);
 depth.append(restore);
}
function setDepth(){
 if(!deep)return;
 $('#depth').style.setProperty('--which',pass);
 $('#depth').dataset.mode=modes[pass];
 $('.restore span').textContent=text([' Collapse all',' Reset sections',' Expand all'][pass],[' 全部收起',' 恢复论证',' 恢复全文'][pass]);
 all('.mode').forEach((b,i)=>b.setAttribute('aria-pressed',pass===i));
 $('.restore').hidden=levels.every(d=>d===pass);
}
function boundaries(){
 write($('#opening'),story.intro[modes[pass]],'i');
 $('#closing').hidden=pass!==2||!story.outro.length;
 write($('#closing'),pass===2?story.outro:[],'e');
}
function fillEntry(entry,i){
 const level=levels[i],sec=story.sections[i],detail=entry.querySelector('.detail');
 const button=entry.querySelector('.row button');
 entry.dataset.level=level;
 button.setAttribute('aria-expanded',level!==0);
 detail.hidden=level===0;detail.replaceChildren();
 if(!level)return;
 const prose=element('div','writing');
 write(prose,sec[modes[level]],'s'+i+'-');
 const actions=element('div','actions');
 const change=element('button','change',level===1?text('Read full section','读本节全文'):text('Read the argument','只读本节论证'));
 const fold=element('button','collapse',text('Collapse','收起'));
 change.onclick=()=>switchEntry(i,3-level,true);
 fold.onclick=()=>switchEntry(i,0,true);
 actions.append(change,fold);detail.append(prose,actions);
}
function body(){
 boundaries();const node=$('#body');node.replaceChildren();
 if(deep){
  const label=element('h2','indexTitle sr',story.indexTitle);
  label.id=story.indexAnchor;node.append(label);
 }
 story.sections.forEach((sec,i)=>{
   const item=element('section',deep?'entry':'classic');item.id=sec.anchor;item.dataset.section=i;
   if(!deep){
    const heading=element(sec.sub?'h3':'h2','type-h2'),link=element('a',null,sec.title);
    if(sec.sub)item.classList.add('minor');
    link.href='#'+encodeURIComponent(sec.anchor);
    link.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 78 8" preserveAspectRatio="none"><path pathLength="1" d="M1 5.6Q21 2.1 48 3.4T77.3 4.9M10.5 6.4Q22 4.9 39 5.3"/></svg>');
    heading.append(link);
    const prose=element('div','writing');
    write(prose,sec.full,'s'+i+'-');item.append(heading,prose);
   }else{
    const heading=element('h3','row'),button=element('button');
    const number=element('span','number',String(i+1).padStart(2,'0'));
    const sign=element('span','fold');sign.setAttribute('aria-hidden','true');
    pencil(number);button.append(number,element('span','statement',sec.title),sign);
    const detail=element('div','detail');detail.id='reading-'+(i+1);
    button.setAttribute('aria-controls',detail.id);
    button.onclick=()=>switchEntry(i,levels[i]?0:pass===2?2:1,false);
    heading.append(button);item.append(heading,detail);
    fillEntry(item,i);
   }
   node.append(item);
 });
 setDepth();updateNotes();
 if(!deep)activateFigures();
 if(deep){
  const index=levels.findIndex(level=>level&&level!==pass);
  if(index>=0)mark(all('.entry')[index]);
 }
}
const topOf=el=>el.getBoundingClientRect().top;
const anchorLine=()=>48;
function pin(el,target){
 if(!el)return;
 const y=scrollY+topOf(el)-target;
 const available=root.scrollHeight-innerHeight;
 if(y>available-12){
   const prev=parseFloat(root.style.getPropertyValue('--reserved'))||0;
   root.style.setProperty('--reserved',Math.ceil(prev+y-available+12)+'px');
 }
 scrollTo({top:Math.max(0,y),behavior:'instant'});
}
function readPosition(){
 if(scrollY<44)return {start:true};
 const at=anchorLine();
 const sections=all('[data-section]');
 const current=sections.findLast(sec=>topOf(sec)<=at+6) || sections.find(sec=>topOf(sec)<=at+45);
 const block=all('[data-pos]').find(el=>el.getBoundingClientRect().bottom>at+24);
 return {chapter:current?.dataset.section,top:current&&topOf(current),block:block?.dataset.pos,y:block&&topOf(block)};
}
function restore(pos,whole=false){
 root.style.removeProperty('--reserved');
 if(pos.start){scrollTo(0,0);return}
 if(whole&&pos.chapter!==undefined){
  const target=$('[data-section="'+pos.chapter+'"]');
  pin(target,pos.top>=18?pos.top:anchorLine());
 }else if(pos.block){
  const target=$('[data-pos="'+pos.block+'"]');
  if(target)pin(target,Math.max(pos.y,anchorLine()-target.offsetHeight+60));
  else if(pos.chapter!==undefined)pin($('[data-section="'+pos.chapter+'"]'),anchorLine());
 }
 reflowNotes();
}
function keep(change){
 settle();const pos=readPosition();change();restore(pos);
}
// Keep the heading on the paper. Only the space below it opens and closes.
const folds=new Map();
function settle(){
 for(const {finish} of [...folds.values()])finish();
}
function mark(item){
 for(const old of all('.marked'))if(old!==item)old.classList.remove('marked');
 item?.classList.add('marked');
}
function keepRoom(extra){
 const natural=root.scrollHeight-(parseFloat(root.style.getPropertyValue('--reserved'))||0);
 const need=Math.max(0,Math.ceil(scrollY+innerHeight-natural+extra+12));
 root.style.setProperty('--reserved',need+'px');
}
function lightIn(node){
 if(!node||!moving())return;
 const rect=node.getBoundingClientRect();
 if(rect.top<innerHeight&&rect.bottom>0)node.animate([{opacity:.58},{opacity:1}],{duration:175,easing:'ease-out'});
}
function switchPass(next){
 if(next===pass&&levels.every(d=>d===pass))return;
 settle();
 const pos=readPosition(),prev=pass,changed=[];
 pass=next;
 if(prev!==next&&(prev===2||next===2))boundaries();
 const entries=all('.entry');
 const shareOpening=(prev!==2&&next!==2)||prev===next;
 const animateRegion=moving()&&shareOpening&&(pos.start||pos.chapter===undefined);
 const visible=animateRegion?entries.filter(e=>topOf(e)>=0&&topOf(e)<innerHeight):[];
 entries.forEach((item,i)=>{
  if(levels[i]===pass)return;
  if(visible.includes(item)){switchEntry(i,pass,false,true);return}
  levels[i]=pass;
  fillEntry(item,i);
  if(pass)changed.push(item.querySelector('.writing'));
 });
 mark(pass&&pos.chapter!==undefined?entries[pos.chapter]:null);
 setDepth();updateNotes();if(!animateRegion)restore(pos,true);
 for(const prose of changed)lightIn(prose);
 if(prev!==next&&(prev===2||next===2))lightIn($('#opening'));
 syncUrl(pos.chapter===undefined?'':story.sections[pos.chapter].anchor);
 $('.sr').textContent=story.depths[next].summary;
}
function switchEntry(i,to,fromEnd,batch=false){
 const item=all('.entry')[i],detail=item.querySelector('.detail'),button=item.querySelector('.row button');
 const before=topOf(item),from=levels[i],height=detail.getBoundingClientRect().height;
 const previous=folds.get(item);
 const opacity=+getComputedStyle(detail).opacity;
 if(previous){previous.anim.cancel();detail.classList.remove('folding');folds.delete(item)}
 levels[i]=to;
 if(!batch&&to)mark(item);else item.classList.remove('marked');
 if(fromEnd)button.focus({preventScroll:true});
 const returnToHeading=fromEnd&&before<anchorLine();
 const animate=moving()&&!returnToHeading;
 if(to||!animate){
   if(to<from)keepRoom(height);
   fillEntry(item,i);
   detail.inert=false;
 }else{
   item.dataset.level=0;
   button.setAttribute('aria-expanded',false);
   detail.inert=true;
 }
 if(!batch){setDepth();updateNotes()}
 const target=to?detail.getBoundingClientRect().height:0;
 if(!animate){
    if(returnToHeading){root.style.removeProperty('--reserved');pin(item,anchorLine());lightIn(to?detail:null)}
    else{keepRoom(0);if(before>=0&&Math.abs(before-topOf(item))>1)pin(item,before)}
 }else{
    // Beyond the viewport there is no benefit in animating hundreds of unseen lines.
    const visible=Math.max(100,innerHeight-topOf(detail)+32,!from?220:0);
    const a=Math.min(height,visible),b=Math.min(target,visible);
    const travel=Math.abs(a-b);
    if(a>b)keepRoom(a-b);
    const duration=Math.round(138+Math.min(170,Math.sqrt(travel)*7.7));
    const anim=detail.animate([
       {height:a+'px',opacity:previous ? opacity : from ? (to ? .64 : 1) : .3},
       {height:b+'px',opacity:to?1:.3}
    ],{duration,fill:'both',easing:'cubic-bezier(.29,.05,.18,1)'});
    detail.classList.add('folding');
    const finish=()=>{
      if(folds.get(item)?.anim!==anim)return;
      folds.delete(item);
      if(!to)fillEntry(item,i);
      detail.inert=false;
      detail.classList.remove('folding');
      anim.cancel();
      keepRoom(0);
      updateNotes();
    };
    folds.set(item,{anim,finish});anim.onfinish=finish;
 }
 if(batch)return;
 if(!from&&to&&before>=0){
    const reveal=Math.min(182,innerHeight*.28,target);
    const shift=topOf(detail)+reveal-innerHeight;
    if(shift>1)scrollBy({top:shift,behavior:moving()?'smooth':'instant'});
 }
 syncUrl(item.id);
 $('.sr').textContent=(i+1)+' · '+story.depths[to].label;
}
// Fit the control to the real gutter, including the reader's chosen column width.
const page=$('.page'),rail=$('#rail');
let dockAt=0;
function dockMenu(){
 page.classList.toggle('docked',scrollY>=dockAt);
}
function fitMenu(){
 page.classList.toggle('inline',page.getBoundingClientRect().left<66);
 dockAt=page.offsetTop-parseFloat(getComputedStyle(rail).top);
 dockMenu();
}
const more=$('#more'),menu=$('#options'),depthMenu=$('#depth'),toIndex=$('#tocButton'),back=$('#back');
let press=null,ignoreClick=false,focusBeforeTray=null;
const bound=(x,max)=>Math.min(Math.max(12,max-12),Math.max(12,x));
function positionMenu(origin){
 const b=more.getBoundingClientRect();
 const width=menu.offsetWidth;
 let x=b.right-width-(page.classList.contains('inline')?10:4);
 let y=b.bottom+2;
 if(origin){
   x=origin.x-width/2;
   const row=deep?all('.mode')[pass]:visibleChoices()[0];
   const r=row.getBoundingClientRect();
   y=origin.y-(r.top+r.height/2-menu.getBoundingClientRect().top);
 }
 menu.style.left=bound(x,innerWidth-width)+'px';
 menu.style.top=bound(y,innerHeight-menu.offsetHeight)+'px';
}
function hideMenu(focus=false){
 menu.hidden=true;more.setAttribute('aria-expanded','false');
 menu.classList.remove('dragging','hold-only');
 for(const el of all('.aim'))el.classList.remove('aim');
 depthMenu.removeAttribute('style');depthMenu.style.setProperty('--which',pass);depthMenu.dataset.mode=modes[pass];
 if(focus)more.focus({preventScroll:true});
}
function showMenu(index=false,origin=null){
 if(!$('#tray').hidden){$('#tray').hidden=true;fitMenu();reflowNotes()}
 menu.classList.toggle('show-index',index);
 menu.classList.toggle('hold-only',Boolean(origin&&deep));
 depthMenu.hidden=index||!deep;toc.hidden=!index;
 back.hidden=!index;
 menu.classList.toggle('plain',!deep);
 menu.querySelector('.bottom').hidden=index;
 toIndex.hidden=!story.sections.length||index;toIndex.setAttribute('aria-expanded',index);
 more.setAttribute('aria-expanded','true');
 menu.hidden=false;
 menu.scrollTop=0;
 positionMenu(origin);
 if(moving())menu.animate([{opacity:.35,translate:origin?'none':'0 -3px'},{opacity:1,translate:'none'}],{duration:132,easing:'ease-out'});
}
const visibleChoices=()=>all('#options :is(button,a)').filter(el=>el.getClientRects().length);
function selectDepth(i){
 const returnFocus=menu.contains(document.activeElement);
 hideMenu(returnFocus);switchPass(i);
}
function showTray(on,auto=false){
 if(on){
   if(!menu.hidden)hideMenu(true);
   focusBeforeTray=document.activeElement;
 }
 $('#tray').hidden=!on;
 fitMenu();
 reflowNotes();
 if(auto)return;
 if(!on&&params.get('type')==='open')syncUrl();
 if(on)$('#tray [aria-pressed=true]').focus({preventScroll:true});
 else (focusBeforeTray?.isConnected?focusBeforeTray:more).focus({preventScroll:true});
}
more.onclick=e=>{
 if(ignoreClick&&e.detail){ignoreClick=false;return}
 if(!menu.hidden){hideMenu(true);return}
 showMenu();
 if(e.detail===0)visibleChoices()[0]?.focus({preventScroll:true});
};
toIndex.onclick=()=>{
 const nav=toc.querySelector('nav');
 nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
 const current=nav.children[readPosition().chapter];
 current?.setAttribute('aria-current','location');
 showMenu(true);
 // Only move the list, never the page or the return control.
 const row=current||nav.firstElementChild;
 if(!row)return;
 nav.scrollTop+=topOf(row)-topOf(nav)+(row.offsetHeight-nav.clientHeight)/2;
 row.focus({preventScroll:true});
};
back.onclick=()=>{showMenu(false);toIndex.focus({preventScroll:true})};
$('#language').onclick=()=>{
 hideMenu(true);
 const hash=hashId(),index=story.sections.findIndex(s=>s.anchor===hash),isIndex=hash===story.indexAnchor;
 keep(()=>{lang=1-lang;story=book.find(s=>s!==story);options=editions.get(story);loadType();shell();applyType();body()});
 syncUrl(story.sections[index]?.anchor ?? (isIndex ? story.indexAnchor : ''));
};
$('#hide').onclick=()=>showTray(false);
$('#contents nav').onclick=e=>{
 const link=e.target.closest('a');
 if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 hideMenu();
 const target=document.getElementById(decodeURIComponent(link.hash.slice(1)));
 if(target){
   settle();
   target.tabIndex=-1;
   target.focus({preventScroll:true});
 }
};
function pick(x,y){
 const rect=menu.getBoundingClientRect();
 const rows=deep?all('#depth .mode'):visibleChoices();
 const candidate=x>=rect.left-12&&x<=rect.right+12?rows.find(el=>{
   const r=el.getBoundingClientRect();return y>=r.top&&y<r.bottom&&(deep||rows.length===1||(x>=r.left&&x<=r.right));
 }):null;
 for(const el of rows)el.classList.toggle('aim',el===candidate);
 if(deep){
   const index=candidate?rows.indexOf(candidate):pass;
   depthMenu.style.setProperty('--which',index);depthMenu.dataset.mode=modes[index];
 }
 return candidate;
}
function donePress(){
 if(!press)return;
 const p=press;
 press=null;clearTimeout(p.timer);clearTimeout(p.ringTimer);
 p.ring?.remove();root.classList.remove('holding');
 if(p.trigger.hasPointerCapture(p.id))p.trigger.releasePointerCapture(p.id);
 menu.classList.remove('dragging');
 return p;
}
function cancelPress(){
 const p=donePress();
 if(p?.active){ignoreClick=true;hideMenu()}
}
function beginHold(p){
 if(press!==p)return;
 p.ring?.remove();p.active=true;
 root.classList.add('holding');
 if(!p.trigger.hasPointerCapture(p.id))p.trigger.setPointerCapture(p.id);
 showMenu(false,p);menu.classList.add('dragging');
}
function wireReading(){
 document.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  ignoreClick=false;
  const onTrigger=more.contains(e.target);
  if(!menu.hidden){
    if(!menu.contains(e.target)&&!onTrigger)hideMenu();
    return;
  }
  if(!$('#tray').hidden&&!onTrigger)return;
  // Margin pressing never claims a selection, link, scrollbar, note, or touch scroll.
  if(!onTrigger){
    if(e.pointerType!=='mouse'||![document.body,root].includes(e.target)||!getSelection().isCollapsed)return;
    const r=$('article').getBoundingClientRect();
    const safe=page.classList.contains('inline')?6:40;
    if((e.clientX>r.left-safe&&e.clientX<r.right+6)||e.clientX>=root.clientWidth-4)return;
  }
  const p=press={x:e.clientX,y:e.clientY,id:e.pointerId,trigger:onTrigger?more:e.target,onTrigger,active:false};
  p.timer=setTimeout(()=>beginHold(p),300);
  p.ringTimer=setTimeout(()=>{
   if(press!==p||p.active||!moving())return;
   document.body.insertAdjacentHTML('beforeend','<svg class="holdmark" viewBox="0 0 30 30" aria-hidden="true"><path pathLength="1" d="M17 2C8 1 1 9 2 17C3 26 13 29 21 26C31 22 30 6 18 3"/></svg>');
   p.ring=$('.holdmark');p.ring.style.left=p.x+'px';p.ring.style.top=p.y+'px';
   p.ring.firstChild.animate([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{duration:185,fill:'both'});
  },115);
 });
 document.addEventListener('pointermove',e=>{
  const p=press;
  if(!p||e.pointerId!==p.id)return;
  const distance=Math.hypot(e.clientX-p.x,e.clientY-p.y);
  if(!p.active&&distance>8){
    if(p.onTrigger)beginHold(p);else{donePress();return}
  }
  if(p.active){
    p.moved||=distance>8;
    if(p.moved)pick(e.clientX,e.clientY);
  }
 });
 document.addEventListener('pointerup',e=>{
  if(!press||press.id!==e.pointerId)return;
  const p=donePress();
  if(!p.active)return;
  ignoreClick=true;
  if(!p.moved)return;
  const target=pick(e.clientX,e.clientY);
  if(target)target.click();else hideMenu();
 });
 menu.addEventListener('dragstart',e=>{if(press)e.preventDefault()});
 document.addEventListener('pointercancel',cancelPress);
 document.addEventListener('lostpointercapture',e=>{if(press?.id===e.pointerId)cancelPress()});
 more.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('focusin',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==more)hideMenu()});
 addEventListener('blur',()=>{cancelPress();hideMenu()});
 addEventListener('resize',()=>{cancelPress();hideMenu()});
 addEventListener('scroll',()=>{if(press)cancelPress();if(!menu.hidden)hideMenu()},{passive:true});
 document.addEventListener('keydown',e=>{
  if($('dialog[open]')||$('[data-ink-viewer]')?.shadowRoot?.querySelector('[role=dialog]')||e.composedPath().some(node=>node?.hasAttribute?.('data-graphic')))return;
  if(e.isComposing||e.metaKey||e.altKey||e.ctrlKey||e.target.matches('input[type=text],textarea,[contenteditable]'))return;
  if(e.key==='Escape'){
    if(press){cancelPress();return}
    if(!menu.hidden){hideMenu(true);return}
    if(!$('#tray').hidden){showTray(false);return}
    if($('.player:not([hidden])'))$('.stop').click();
    return;
  }
  if(!e.repeat&&e.key.toLowerCase()==='a'){e.preventDefault();showTray($('#tray').hidden);return}
  if(!$('#tray').hidden||e.target.matches('input'))return;
  if(deep&&/^[123]$/.test(e.key)&&!e.repeat){e.preventDefault();selectDepth(+e.key-1);return}
  if(!menu.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault();
    const items=visibleChoices(),i=items.indexOf(document.activeElement);
    items[i<0?(e.key==='ArrowDown'?0:items.length-1):(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus({preventScroll:true});
    document.activeElement.scrollIntoView({block:'nearest'});
  }
 });
}
for(const button of fontButtons)button.onclick=()=>{keep(()=>{face=button.dataset.font;applyType()});saveType()};
for(const el of sliders){
 el.oninput=()=>keep(()=>{prefs[face][el.id]=Number(el.value);applyType()});
 el.onchange=saveType;
}
$('#motion').onchange=e=>{settle();options.motion=e.target.checked;applyType();syncUrl()};
$('#allnotes').onchange=e=>keep(()=>{
 options.opened=new Set(e.target.checked?noteIds(story):[]);
 updateNotes();
});
$('#reset').onclick=()=>{
 try{localStorage.removeItem(typeKey())}catch{}
 keep(()=>{
  prefs=Object.fromEntries(fontNames.map(n=>[n,{}]));face='serif';
  options=defaultOptions(story);editions.set(story,options);
  applyType();updateNotes();
 });
 syncUrl();
};
reduce.onchange=()=>{if(!$('#tray'))return;settle();applyType()};
addEventListener('resize',()=>{settle();fitMenu();requestAnimationFrame(reflowNotes)});
addEventListener('pageshow',fitMenu);
addEventListener('storage',e=>{
 if(e.key!==typeKey())return;
 keep(()=>{loadType();applyType()});
 syncUrl();
});
addEventListener('scroll',()=>{
 dockMenu();
 const reserve=parseFloat(root.style.getPropertyValue('--reserved'))||0;
 if(reserve&&!folds.size&&scrollY+innerHeight<root.scrollHeight-reserve-12)root.style.removeProperty('--reserved');
},{passive:true});
shell();applyType();body();
wireReading();
if(params.get('type')==='open')showTray(true,true);
document.fonts.ready.then(()=>{
 reflowNotes();
 if(hashId())document.getElementById(hashId())?.scrollIntoView({block:'start'});
});

function activateFigures(){
 if(story.empty){
  const note=element('p','blank',text('This draft has no body text yet.','这份草稿还没有正文。'));
  $('#opening').append(note);
 }
 for(const pair of all('.comparison.switchable')){
   const nav=element('div','pair-switch'),sides=[...pair.children];
   const labels=sides.map((node,i)=>{
    const caption=node.querySelector('.side-label');
    const b=element('button',null,caption.textContent);
    caption.hidden=true;
    b.onclick=()=>choose(i);
    nav.append(b);return b;
   });
   pair.prepend(nav);
   function choose(i){
    sides.forEach((node,j)=>{node.hidden=j!==i;labels[j].setAttribute('aria-pressed',i===j)});
    reflowNotes();
   }
   choose(0);
 }
 for(const button of all('.zoom')){
  button.onclick=()=>{
   const dlg=element('dialog','viewer'),img=button.querySelector('img').cloneNode(true);
   dlg.setAttribute('aria-label',img.alt);
   const stop=element('button','dismiss','×');stop.setAttribute('aria-label',text('Close','关闭'));
   dlg.append(img,stop);
   dlg.onclick=()=>dlg.close();
   dlg.onclose=()=>{dlg.remove();button.focus({preventScroll:true})};
   document.body.append(dlg);dlg.showModal();
  };
 }
 for(const pre of all('.writing pre')){
   const toolbar=element('div','copy-bar'),button=element('button',null,text('Copy','复制'));
   button.onclick=async()=>{
    try{await navigator.clipboard.writeText(pre.textContent);button.textContent=text('Copied','已复制')}
    catch{const range=document.createRange();range.selectNodeContents(pre);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);button.textContent=text('Selected','已选中')}
    setTimeout(()=>button.textContent=text('Copy','复制'),1300)
   };
   toolbar.append(button);pre.before(toolbar);
 }
 if(story.diagrams)window.paintGraphics?.();
 // The original link remains usable even when the external embed is blocked.
 const posts=all('.social');
 if(posts.length&&!story.draft){
  const observer=new IntersectionObserver(entries=>{
   for(const e of entries){
    if(!e.isIntersecting)continue;
    observer.unobserve(e.target);
    loadPost(e.target);
   }
  },{rootMargin:'320px'});
  for(const n of posts)observer.observe(n);
 }
}
async function loadPost(node){
 if(!window.twttr?.widgets&&!window.inkWidget){
  window.inkWidget=new Promise(done=>{
   const s=element('script');s.src='https://platform.twitter.com/widgets.js';s.async=true;
   s.onload=()=>window.twttr?.ready?window.twttr.ready(done):done(null);
   s.onerror=()=>done(null);document.head.append(s);
  });
 }
 const api=window.twttr?.widgets?window.twttr:await window.inkWidget;
 if(!node.isConnected||!api?.widgets)return;
 const holder=element('div','post');node.append(holder);
 try{
  const tweet=await api.widgets.createTweet(node.dataset.post,holder,{align:'center',dnt:true,lang:text('en','zh-cn')});
  if(tweet)node.querySelector('a').hidden=true;
 }catch{holder.remove()}
 reflowNotes();
}
