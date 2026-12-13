const {translate}=require('./symbols.cjs');
module.exports=function(data,save,esc){
 for(const type of ['en','zh','drafts']){
   const zh=type==='zh',drafts=type==='drafts',rows=data.filter(d=>d.draft===drafts),groups=new Map();
   for(const s of rows){
     const key=drafts?s.slug:s.slug.replace(/-zh$/,'');
     if(!groups.has(key))groups.set(key,[]);
     groups.get(key).push(s);
   }
   const pages=[...groups.values()].map(pair=>{
     const first=pair.find(p=>p.lang===type)||pair[0],second=pair.find(p=>p!==first);
     return {first,second}
   }).sort((a,b)=>Date.parse(b.first.date)-Date.parse(a.first.date));
   const label=drafts?'本地草稿':zh?'文章':'Essays';
   let year='',body='';
   function swap(url,lang,cls,name){
     const hint=lang==='zh'?'中文':'English';
     return '<a class="'+cls+' tool" href="'+url+'" hreflang="'+lang+'" aria-label="'+hint+' · '+esc(name)+'">'+translate+'</a>';
   }
   for(const {first:s,second:alt} of pages){
     const d=new Date(s.date);const y=d.getUTCFullYear();
     if(year!==y){if(year)body+='</section>';year=y;body+='<section class="years"><h2 class="type-h2">'+y+'</h2>'}
     const date=d.toLocaleDateString(zh||drafts?'zh-CN':'en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
     const alternate=alt?swap(alt.url,alt.lang,'alt',alt.title):'';
     body+='<div class="year-row"><a class="work" lang="'+s.lang+'" href="'+s.url+'">'+esc(s.title)+'</a><time datetime="'+esc(s.date)+'">'+date+'</time>'+alternate+'</div>';
   }
   const nav=drafts?'<a class="page-lang" href="/zh/essays/">文章</a>':swap(zh?'/essays/':'/zh/essays/',zh?'en':'zh','page-lang',zh?'Essays':'文章');
   const pathname=drafts?'drafts/':zh?'zh/essays/':'essays/';
   save(pathname+'index.html','<!doctype html><html lang="'+(zh||drafts?'zh-Hans':'en')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="data:,"><title>'+label+' · Feitong Yang</title><link rel="stylesheet" href="/ink/reader.css"><link rel="preload" href="/ink/source-serif-4-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin><script src="/ink/turn.js" blocking="render"></script></head><body><main class="archive"><header class="the-top"><a class="home-link" href="/">Feitong Yang</a><h1 class="type-display">'+label+'</h1>'+nav+'</header>'+body+'</section></main></body></html>');
 }
};
