/**
 * Bundle the blog's authored Claude Science components for the standalone reader.
 * Run from this directory with node graphics.cjs. No application files are edited.
 */
const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');
const blog=path.resolve(process.env.BLOG_DIR||__dirname+'/../..');
const local=createRequire(path.join(blog,'package.json'));
const esbuild=local('../../node_modules/.pnpm/node_modules/esbuild');
const postcss=local('postcss');
const svg=local('./lib/webpack/svg-component-loader.cjs');
const read=file=>fs.readFileSync(file,'utf8');
const output=path.resolve(__dirname,'site/ink');
const family='components/content/claude-science';
const cssFolder=path.join(blog,'out/_next/static/css');
const compiled=fs.readdirSync(cssFolder).filter(p=>p.endsWith('.css')).map(p=>read(path.join(cssFolder,p)));
const tokens=compiled.find(x=>x.includes('[data-theme=nyt][data-mode=light]'));
const utilities=compiled.find(x=>x.includes('--tw-translate-x')&&x.includes('.type-caption'));
if(!tokens||!utilities)throw Error('Expected the existing blog export and Tailwind utilities');
const palette=postcss.parse(tokens);
palette.walkRules(rule=>{
 if([':root','[data-theme=nyt][data-mode=light]'].includes(rule.selector))rule.selector=':host';
 else rule.remove();
});
const utils=postcss.parse(utilities);
utils.walkAtRules(rule=>{
 if(rule.name==='import')rule.remove();
 if(rule.name==='keyframes'&&rule.params==='pulse')rule.params='ink-diagram-pulse';
});
utils.walkRules(rule=>{
 if(rule.parent.name==='keyframes')return;
 if(rule.selector.includes('.prose')||rule.selector.startsWith('[data-mode=dark]')){
    rule.remove();return;
 }
 rule.selectors=Array.from(new Set(rule.selectors.map(s=>{
  if(['html',':root',':host','body'].includes(s))return ':host';
  if(s==='[data-language=zh]'||s==='[lang=zh]')return ':host([lang=zh-Hans])';
  return ':host '+s;
 })));
});
utils.walkDecls(/^animation/,d=>{d.value=d.value.replace(/\bpulse\b/g,'ink-diagram-pulse')});
// Keep diagrams local to their own shadow tree. Each SVG contains its own
// styles and CSS animations, which would otherwise cascade to adjacent figures.
const css=palette.toString()+'\n'+utils.toString()+
`
:host{color-scheme:light;display:block;min-width:0;text-align:start;letter-spacing:normal;line-height:1.5;font-size:14px;overflow-wrap:anywhere;text-wrap:wrap;--font-family-body:var(--sans,system-ui,sans-serif);--font-family-heading:var(--sans,system-ui,sans-serif)}
:host figure.my-10{margin:0}
:host figure header .type-h3{font-size:1.12rem;line-height:1.36;font-weight:550}
:host figure header .type-body-sm{font-size:13px;line-height:1.6}
:host figure figcaption.type-caption{font-size:12px;line-height:1.6}
:host .cs-svg-host svg{max-width:100%;height:auto}
:host button:focus-visible{outline:1.5px solid #745434;outline-offset:2px}
:host([data-still]) *{animation:none!important;transition:none!important}
`;
const entry=`
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import * as charts from './${family}/index.ts';
const chartCSS=${JSON.stringify(css)};
const roots=new Map();
let sharedStyle;
function isolated(host){
 const tree=host.attachShadow({mode:'open'});
 if('adoptedStyleSheets' in tree&&CSSStyleSheet.prototype.replaceSync){
   if(!sharedStyle){sharedStyle=new CSSStyleSheet();sharedStyle.replaceSync(chartCSS)}
   tree.adoptedStyleSheets=[sharedStyle];
 }else{
   const style=document.createElement('style');
   style.textContent=chartCSS;
   tree.append(style);
 }
 const container=document.createElement('div');
 tree.append(container);
 return container;
}
function syncMotion(){
 const still=document.documentElement.classList.contains('still');
 for (const host of roots.keys())host.toggleAttribute('data-still',still);
}
const watcher=new MutationObserver(syncMotion);
window.paintGraphics=function paintGraphics(){
 const seen=new Set(document.querySelectorAll('[data-graphic]'));
 for(const [node,item] of roots){
   if(!seen.has(node)){item.root.unmount();item.portal?.remove();roots.delete(node)}
 }
 const language=document.documentElement.lang.startsWith('zh')?'zh-Hans':'en';
 flushSync(()=>{
   for(const node of seen){
     const id=node.dataset.graphic;
     if(!Object.hasOwn(charts,id))throw Error('Unknown diagram: '+id);
     let item=roots.get(node);
     if(!item){
       const root=createRoot(isolated(node));
       item={root};roots.set(node,item);
     }
     node.lang=language;
     let dialog;
     if(id==='ArtifactViewer'){
       if(!item.portal){
         item.portal=document.createElement('div');
         item.portal.setAttribute('data-ink-viewer','');
         document.body.appendChild(item.portal);
         item.target=isolated(item.portal);
       }
       item.portal.lang=language;
       dialog=item.target;
     }
     item.root.render(React.createElement(charts[id],{inkPortal:dialog}));
   }
 });
 syncMotion();
 watcher.disconnect();
 if(roots.size)watcher.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 return roots.size;
};
`;
async function build(){
 const result=await esbuild.build({
   absWorkingDir:blog,stdin:{contents:entry,resolveDir:blog,loader:'js',sourcefile:'ink-figures.js'},
   platform:'browser',jsx:'automatic',bundle:true,minify:true,write:false,format:'iife',target:'es2021',
   define:{'process.env.NODE_ENV':'"production"'},
   alias:{'@/lib/utils':path.join(blog,'lib/utils.ts')},
   plugins:[{
      name:'ink-figures',
      setup(ctx){
        ctx.onResolve({filter:/^@\/lib\/i18n$/},()=>({path:'i18n',namespace:'reader'}));
        ctx.onLoad({filter:/.*/,namespace:'reader'},()=>({contents:"export const useLanguage=()=>({language:document.documentElement.lang.split('-')[0]});"}));
        ctx.onLoad({filter:/\.svg$/},args=>({contents:svg(read(args.path)),loader:'js'}));
        // Keep the full-screen zoom portal outside the article, with its
        // original body scroll lock and Escape handling.
        ctx.onLoad({filter:/\/ArtifactViewer\.tsx$/},args=>{
          const source=read(args.path);
          if(!source.includes('function ArtifactViewer()')||!source.includes('document.body,'))throw Error('Review the artifact zoom portal adapter');
          const contents=source.replace('function ArtifactViewer()','function ArtifactViewer({inkPortal})').replace('document.body,','inkPortal,');
          return {contents,loader:'tsx'};
        });
      }
   }]
 });
 fs.mkdirSync(output,{recursive:true});
 fs.writeFileSync(path.join(output,'graphics.js'),result.outputFiles[0].contents);
 fs.writeFileSync(path.join(output,'graphics.css'),css);
 console.log('Local diagram bundle:',result.outputFiles[0].contents.length,'bytes, including',css.length,'bytes of shadow CSS.');
}
build().catch(e=>{console.error(e);process.exitCode=1});
