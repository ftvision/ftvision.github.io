const fs=require('node:fs'),F=path=>fs.readFileSync(path,'utf8');
const resolveDir=name=>require('node:path').resolve(name)+'/';
const blog=resolveDir(process.env.BLOG_DIR||__dirname+'/../..'),root=resolveDir(blog+'..');
const {JSDOM}=require(blog+'node_modules/jsdom');
const matter=require(blog+'node_modules/gray-matter');
const assert=require('node:assert/strict');
const css=['tokens.css','reader.css','collection.css'].map(F).join('\n');
const js=F('reader.js')+'\n'+F('sign.js'),turn=F('turn.js');
const revision=require('node:crypto').createHash('sha256').update(css).update(js).update(turn).digest('hex').slice(0,12);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const slugs=['ship-the-core-first','ship-the-core-first-zh','ten-commandments-for-product','ten-commandments-for-product-zh'];
const book=slugs.map((slug,index)=>{
 const zh=slug.endsWith('-zh');
 const {data,content}=matter(F(blog+'content/essays/'+slug+'.mdx'));
 const url=(zh?'/zh':'')+'/essays/'+slug+'/';
 const d=new JSDOM(F(blog+'out'+url+'index.html')).window.document;
 const notes=[],intro={},sections=[],outro=[];
 const doc={slug,url,title:data.title,date:data.date,description:data.description,notes,intro,sections,outro};
 const wrap=(el)=>Array.from(el.childNodes,n=>{
    if(n.nodeType===3)return esc(n.data);
    if(n.nodeType!==1||n.getAttribute('aria-hidden')==='true')return '';
    if(n.querySelector(':scope > [role=note]')){
      const i=notes.push(wrap(n.querySelector('[role=note]')).trim());
      return '<sup data-note="'+i+'">'+i+'</sup>';
    }
    if(n.tagName==='A')return '<a href="'+esc(n.getAttribute('href'))+'" target="_blank" rel="noopener noreferrer">'+wrap(n)+'</a>';
    if(n.tagName==='EM')return '<em>'+wrap(n)+'</em>';
    if(n.tagName==='SPAN')return wrap(n);
    throw Error(n.outerHTML);
 }).join('');
 function paragraph(node){assert.equal(node.tagName,'P');return wrap(node).trim()}
 const holder=d.querySelector('[data-reading-pass-content=spine]');
 const arr=el=>[...el.children];
 if(holder){
  const extra=matter(F(blog+'content/essay-reading/'+slug+'.mdx')).data;
  doc.depths=Object.entries(extra.passes).map(([name,o],i)=>({name,time:o.time,label:zh?['提纲','论证','全文'][i]:['Outline','Argument','Full essay'][i],summary:o.summary}));
  doc.defaultPass=extra.defaultPass;
  for(const key of ['spine','argument','full']){
   const source=d.querySelector('[data-reading-pass-content='+key+']');
   const children=arr(source),list=source.querySelector('ol.commandment-index');
   const h=list.previousElementSibling;
   doc.indexTitle=h.textContent;doc.indexAnchor=h.id;
   intro[key]=children.slice(0,children.indexOf(h)).filter(el=>el.tagName==='P').map(paragraph);
   const labels=arr(list).map(li=>({title:li.textContent.trim(),anchor:decodeURIComponent(li.querySelector('a').getAttribute('href').slice(1))}));
   if(key==='spine')sections.push(...labels);
   else{
    let part=null,i=0;
    for(const el of children.slice(children.indexOf(list)+1)){
     if(el.tagName==='HR'){if(part)part=outro;continue}
     if(/^H[23]$/.test(el.tagName)){
      const sec=sections[i];
      assert.equal(el.id,sec.anchor);
      assert.equal(el.textContent.replace(/^\d+\.\s*/,''),sec.title);
      assert.equal(sec.title,labels[i].title);
      part=sec[key]=[];i++;
     }else part.push(paragraph(el));
    }
    assert.equal(i,10);
   }
  }
  assert.equal(notes.length,6);
 }else{
   const [,video,episode]=content.match(/<YouTube id="(.*?)" title="(.*?)"/);
   let part=intro.full=[];
   for(const el of arr(d.querySelector('.essay-content'))){
     if(el.tagName==='H2'){
       part=[];sections.push({title:el.textContent,anchor:el.id,full:part});
     }else if(el.tagName==='FIGURE')part.push({video,episode});
     else part.push(paragraph(el));
   }
   assert.equal(notes.length,3);assert.equal(sections.length,4);
 }
 return doc;
});
const path=require('node:path');
const icons=require('./symbols.cjs');
const {createRequire}=require('node:module');
const fromBlog=createRequire(blog+'package.json');
const react=fromBlog('react'),h=react.createElement,render=fromBlog('react-dom/server').renderToStaticMarkup;
const load=async key=>(await import(fromBlog.resolve(key))).default;
const here=process.env.EXTRA_BLOG_DIR ? resolveDir(process.env.EXTRA_BLOG_DIR) : blog;
function save(file,value){
 if(file.endsWith('index.html')){
  value=value.replace(/(href|src)="(\/ink\/(?:reader\.css|reader\.js|turn\.js))"/g,'$1="$2?v='+revision+'"');
 }
 const dest=path.join('site',file);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,value);
}
const tags=['ClaudeScienceShipment','HostCallProtocol','ClaudeScienceArchitecture','OrchestrationScale','CapabilityGates','ArtifactLineageExplorer','ProvenanceCapture','ProvenanceConfidence','ArtifactViewer','VerificationProfiles','VerifierTimeline'];
function convert(nodes,ctx){
 const {title,slug,zh}=ctx;
 const refs=new Map();
 const Note=({children})=>h('span',{'data-margin':''},children);
 const pair=(kind,defaultLabel)=>({children,label})=>h('div',{className:'comparison-part '+kind},h('span',{className:'side-label'},label||defaultLabel),children);
 const components={
  Note,Marginnote:Note,
  Figure:({children})=>h('figure',{className:'illustration'},children),
  FigureImage:({src,alt})=>h('img',{src,alt,decoding:'async'}),
  ZoomableImage:({src,alt,caption})=>h('figure',{className:'illustration'},h('button',{className:'zoom','aria-label':(zh?'放大图片 · ':'Enlarge · ')+alt},h('img',{src,alt})),caption&&h('figcaption',null,caption)),
  Blockquote:({children})=>h('blockquote',null,children),
  ContrastPair:({children,width})=>h('div',{className:'comparison '+(width==='wide'?'switchable':'paired')},children),
  ContrastPositive:pair('positive',zh?'奏效时':'When it worked'),
  ContrastNegative:pair('negative',zh?'没奏效时':"When it didn't"),
  WideBlock:({children})=>h('div',{className:'wide-figure'},children),
  XEmbed:({tweetId})=>h('div',{className:'social','data-post':tweetId},h('a',{href:'https://x.com/i/status/'+tweetId,target:'_blank',rel:'noreferrer'},zh?'在 X 上阅读原帖 ↗':'Read the post on X ↗')),
  Reference:({id,citation,url})=>{
   if(!refs.has(id))refs.set(id,{id,citation,url,num:refs.size+1});
   const r=refs.get(id);
   return h('a',{className:'citation',href:'#ref-'+id,title:r.citation,'aria-label':r.citation},'['+r.num+']');
  },
  References:({title})=>h('div',{'data-bibliography':title||(zh?'参考资料':'References')}),
  ...Object.fromEntries(tags.map(tag=>[tag,()=>h('div',{className:'drawing','data-graphic':tag})])),
  table:({children})=>h('div',{className:'table-scroll',tabIndex:0},h('table',null,children)),
  a:({href,children,...props})=>h('a',{...props,href:href?.replace(/^\.\/([\w-]+)\.mdx$/,'/essays/$1/'),...(/^https?:/.test(href)?{target:'_blank',rel:'noopener noreferrer'}:{})},children)
 };
 const dom=new JSDOM('<div id="copy">'+render(h(nodes,{components}))+'</div>');
 const content=dom.window.document.getElementById('copy'),notes=[],intro={full:[]},sections=[];
 for(const el of content.querySelectorAll('[data-margin]')){
  const index=notes.push(el.innerHTML);
  el.outerHTML='<sup data-note="'+index+'">'+index+'</sup>';
 }
 const list=content.querySelector('[data-bibliography]');
 if(list){
  const header=h('h2',{id:'references-heading'},list.dataset.bibliography);
  const items=[...refs.values()].map(r=>h('li',{id:'ref-'+r.id,key:r.id},r.url?h('a',{href:r.url,target:'_blank',rel:'noopener noreferrer'},r.citation):r.citation));
  list.outerHTML=render(header)+render(h('ol',{className:'sources'},items));
 }
 let part=intro.full;
 const used=new Set();
 const top=content.querySelector(':scope > h1')?1:2;
 for(const node of content.childNodes){
   if(node.nodeType===3){if(node.textContent.trim())part.push(esc(node.textContent));continue}
   if(node.nodeType!==1)continue;
   if(/^H[123]$/.test(node.tagName)){
    let anchor=node.id||'part-'+(sections.length+1);
    while(used.has(anchor))anchor+='-1';
    used.add(anchor);
    part=[];
    sections.push({title:node.textContent.trim(),anchor,sub:Number(node.tagName[1])>top,full:part});
   }else if(node.tagName==='P')part.push(node.innerHTML);
   else part.push({html:node.outerHTML});
 }
 const text=content.textContent;
 dom.window.close();
 return {intro,sections,notes,outro:[],diagrams:content.querySelectorAll('[data-graphic]').length,citations:refs.size,words:text.length};
}
function menuCard(d){return {title:d.title,slug:d.slug,url:d.url,lang:d.lang,depths:Boolean(d.depths)}}
const listOf=p=>fs.readdirSync(p+'content/essays/').filter(v=>v.endsWith('.mdx')&&!v.startsWith('_')).map(v=>v.slice(0,-4));
const primary=listOf(blog),extras=listOf(here).filter(v=>!primary.includes(v));
const paths=[...primary,...extras];
const metadata=[];
async function build(){
 const {evaluate}=await import(createRequire(fromBlog.resolve('next-mdx-remote')).resolve('@mdx-js/mdx'));
 const gfm=await load('remark-gfm'),slugger=await load('rehype-slug'),runtime=fromBlog('react/jsx-runtime');
 for(const slug of paths){
  const extra=extras.includes(slug),src=(extra?here:blog)+'content/essays/'+slug+'.mdx';
  const {data,content}=matter(F(src)),draft=Boolean(data.draft);
  const zh=data.lang==='zh'||(slug.endsWith('-zh')&&draft),lang=zh?'zh':'en';
  const url=draft?'/drafts/'+slug+'/':(zh?'/zh':'')+'/essays/'+slug+'/';
  const info={title:data.title,slug,date:data.date,lang,url,draft,extra,empty:!content.trim(),description:data.description||''};
  let doc=book.find(d=>d.slug===slug);
  if(!doc){
   try{
    // Incomplete draft reminders are literal text, never executable tags.
    const mdx=draft?content.replace(/^<(add an example of conversation|quote on claude structured thinking)>$/gm,'&lt;$1&gt;'):content;
    const output=await evaluate(mdx,{...runtime,remarkPlugins:[gfm],rehypePlugins:[slugger]});
    doc=convert(output.default,{...info,zh});
   }catch(error){console.error(slug,error.message);throw error}
   book.push(doc);
  }
  Object.assign(doc,info);
  metadata.push({...info,depth:Boolean(doc.depths),sections:doc.sections.length,notes:doc.notes.length,diagrams:doc.diagrams||0,refs:doc.citations||0});
 }
 book.sort((a,b)=>paths.indexOf(a.slug)-paths.indexOf(b.slug));
 const byDate=(a,b)=>Date.parse(b.date)-Date.parse(a.date)||a.slug.localeCompare(b.slug);
 metadata.sort(byDate);
 const alias=slug=>slug.replace(/-zh$/,'');
 const stories=book.slice();
 for(const doc of stories){
  const group=stories.filter(x=>alias(x.slug)===alias(doc.slug)&&x.draft===doc.draft).sort((a,b)=>a.lang.localeCompare(b.lang));
  for(const s of group){
   const kind=metadata.filter(v=>v.draft===s.draft&&v.lang===s.lang);
   const idx=kind.findIndex(v=>v.slug===s.slug);
   const related=kind[(idx+1)%kind.length];
   s.next=menuCard(stories.find(v=>v.slug===related.slug));
  }
  const graphics=doc.diagrams?'<script src="/ink/graphics.js"></script>':'';
  const html=F('page.html')
    .replace('{LANGUAGE}',icons.translate).replace('{CONTENTS}',icons.contents)
    .replace('{ARROW}',icons.arrow).replaceAll('{LIBRARY}',icons.library).replace('{HOME}',icons.home)
    .replace('<html lang="en">','<html lang="'+(doc.lang==='zh'?'zh-Hans':'en')+'">')
    .replace('<title>Essays · Feitong Yang</title>','<title>'+esc(doc.title)+' · Feitong Yang</title>')
    .replace('<style>/*FONT*//*STYLE*/</style>','<link rel="stylesheet" href="/ink/reader.css">')
    .replace('<script type="text/plain" id="font-licenses">{CREDITS}</script>',graphics)
    .replace('/*BOOK*/',()=>JSON.stringify(group).replaceAll('<','\\u003c'))
    .replace('/*JS*/','</script><script src="/ink/reader.js">');
  save(doc.url+'index.html',html);
  // Locale-prefixed aliases also go to the new reader. Preserve anchors
  // and reading depth. For unpaired essays serve the sole available language.
  if(!doc.draft){
   const alias=(doc.lang==='en'?'/zh':'')+'/essays/'+doc.slug+'/';
   const target=(group.find(other=>other.lang!==doc.lang)||doc).url;
   save(alias+'index.html','<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>'+esc(doc.title)+'</title><script>location.replace('+JSON.stringify(target)+'+location.search+location.hash)</script><a href="'+esc(target)+'">'+esc(doc.title)+'</a>');
  }
 }
 const font=root+'storybook/node_modules/@fontsource-variable/source-serif-4/';
 let faces='';
 for(const style of ['normal','italic']){
  const name='source-serif-4-latin-standard-'+style+'.woff2';
  save('ink/'+name,fs.readFileSync(font+'files/'+name));
  faces+='@font-face{font-family:"Source Serif 4";font-style:'+style+';font-weight:200 800;font-display:swap;src:url('+name+') format("woff2")}\n';
 }
 save('ink/OFL.txt',F(font+'LICENSE'));
 const noto=blog+'node_modules/@fontsource/noto-serif-sc/';
 const song='noto-serif-sc-chinese-simplified-400-normal.woff2';
 save('ink/'+song,fs.readFileSync(noto+'files/'+song));
 save('ink/OFL-noto.txt',F(noto+'LICENSE'));
 const chinese='@font-face{font-family:"Noto Serif SC";font-style:normal;font-weight:400;font-display:swap;src:url('+song+') format("woff2")}\n';
 const cjk=faces.replaceAll('Source Serif 4','Source Serif 4 Mixed').replaceAll('font-display:swap;', 'size-adjust:96.5%;font-display:swap;');
 save('ink/reader.css',faces+cjk+chinese+css);
 save('ink/turn.js',turn);
 save('ink/reader.js',js);
 const cssDir=blog+'out/_next/static/css/';
 for(const name of fs.readdirSync(cssDir)){
  const base=F(cssDir+name);
  if(base.includes('--paper:#fcfbf9')){
    const paper=F(blog+'components/home/home.css').match(/--paper: ([^;]+)/)[1];
    save('_next/static/css/'+name,base.replace('--paper:#fcfbf9','--paper:'+paper));
  }
 }
 fs.writeFileSync('manifest.json',JSON.stringify(metadata,null,2));
 fs.writeFileSync('book.json',JSON.stringify(slugs.map(s=>book.find(item=>item.slug===s))));
 const counts={count:metadata.length,public:metadata.filter(x=>!x.draft).length,drafts:metadata.filter(x=>x.draft).length,empty:metadata.filter(x=>x.empty).map(x=>x.slug)};
 console.log(counts);
 if(fs.existsSync('catalog.cjs'))require('./catalog.cjs')(metadata,save,esc);
}
build().catch(e=>{console.error(e.stack);process.exitCode=1});
