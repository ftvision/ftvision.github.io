'use strict';
// Usage: node parity.cjs [path/to/book.json] or node parity.cjs --source-only
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const blog = path.resolve(process.env.BLOG_DIR||__dirname+'/../..');
const {JSDOM} = require(path.join(blog,'node_modules/jsdom'));
const sourceOnly = process.argv[2] === '--source-only';
const book = sourceOnly ? null : JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname,'book.json'),'utf8'));
const root = 'https://feitong.phd/';
const trim = s => s.replace(/[\t\n\r ]+/g,' ').trim();
const decode = s => decodeURIComponent(s);

function check(actual, expected, label) {
  if(actual === expected) return;
  let i = 0;
  if(typeof expected === 'string' && typeof actual === 'string'){
    while(i < expected.length && actual[i] === expected[i]) i++;
    const window = str => JSON.stringify(str.slice(Math.max(i-30,0), i+54));
    throw Error(label+' (offset '+i+'), expected '+window(expected)+' got '+window(actual));
  }
  assert.deepEqual(actual, expected, label);
}

// Preserve exact text, boundary offsets of emphasis/link spans and the inline position and ID of each note.
// Discard only HTML layout differences, comments, hidden number prefixes and CSS attributes.
function stream(parent, original) {
  let output = '';
  const walk = node => {
    if(node.nodeType === 3){output+=node.data; return}
    if(node.nodeType === 8)return;
    assert.equal(node.nodeType,1);
    const content = () => node.childNodes.forEach(walk);
    if(original && node.matches('[aria-hidden=true]')) return;
    if(original && node.matches('.note-wrapper')){
      const n=node.querySelector('button sup').textContent.trim();
      output+='【#'+n+'】';return;
    }
    if(!original && node.matches('sup[data-note]')){
      const n=node.dataset.note;
      check(node.textContent.trim(),n,'note numeral');
      output+='【#'+n+'】';return;
    }
    if(node.matches('em')){output+='【em】';content();output+='【/em】';return}
    if(node.matches('a[href]')){
      output+='【href='+new URL(node.getAttribute('href'),root).href+'】';content();output+='【/a】';return;
    }
    if(node.matches('span')){content();return}
    throw Error('unexpected markup '+node.outerHTML.slice(0,120));
  };
  parent.childNodes.forEach(walk);
  return trim(output);
}
const locations=[];
for(const [i,slug] of ['ten-commandments-for-product','ten-commandments-for-product-zh'].entries()){
  const url=(i?'/zh/':'/')+'essays/'+slug+'/';
  const doc=new JSDOM(fs.readFileSync(path.join(blog,'out',url,'index.html'),'utf8')).window.document;
  const target=book?.[2+i];
  const eq=(a,e,label)=>check(a,e,slug+' '+label);
  if(!sourceOnly){
    assert.ok(target,slug+' not found in book');
    eq(target.slug,slug,'slug');
    eq(target.url,url,'url');
    eq(target.title,doc.querySelector('main h1').textContent,'title');
    eq(target.date,doc.querySelector('main time').dateTime,'date');
    eq(target.sections.length,10,'sections');
    if(target.depths){
      eq(target.depths.map(x=>x.name),['spine','argument','full'],'reading mode order');
      eq(target.depths.map(x=>x.time),[5,15,45].map(t=>t+(i?' 分钟':' min')),'reading times');
    }
  }
  const notes=[], marks=[];
  let paragraphs=0,anchorList;
  function compareNodes(original, actual, label){
    if(!sourceOnly)eq(actual?.length,original.length,label+' count');
    original.forEach((node,k)=>{
      const loc=label+'['+k+']';
      const expected=stream(node,true);
      if(!sourceOnly){
        assert.equal(typeof actual[k],'string',loc+' HTML fragment expected');
        eq(stream(JSDOM.fragment(actual[k]),false),expected,loc);
      }
      if(label==='notes')return;
      paragraphs++;
      for(const wrapper of node.querySelectorAll('.note-wrapper')){
        eq(wrapper.querySelector('button sup').textContent.trim(),String(notes.length+1),loc+' note number');
        marks.push(loc);notes.push(wrapper.querySelector('[role=note]'));
      }
    });
  }
  for(const mode of ['spine','argument','full']){
    const el=doc.querySelector('[data-reading-pass-content="'+mode+'"]');
    const sequence=[...el.children];
    const divider=()=>assert.ok(sequence.shift().matches('hr'),mode+' missing divider');
    function takeParagraphs(){
      const result=[];
      while(sequence[0]?.matches('p'))result.push(sequence.shift());
      return result;
    }
    const intro=takeParagraphs();
    eq(intro.length,mode==='full'?3:2,mode+' intro');
    compareNodes(intro,target?.intro[mode],mode+'.intro');
    if(mode==='full')divider();
    const heading=sequence.shift();
    assert.ok(heading.matches('h2,h3'));
    // "The Ten" in full is "The ten" in the short variants.
    if(!sourceOnly && target.indexAnchor)eq(decode(target.indexAnchor),heading.id,mode+' index anchor');
    if(!sourceOnly)eq(target.indexTitle?.toLowerCase(),heading.textContent.toLowerCase(),mode+' index title');
    const ol=sequence.shift();
    assert.ok(ol.matches('ol.commandment-index'));
    const links=[...ol.querySelectorAll(':scope > li > a')];
    eq(links.length,10,mode+' list entries');
    const anchors=links.map(link=>decode(link.getAttribute('href').slice(1)));
    if(anchorList)eq(anchors,anchorList,mode+' anchors');else anchorList=anchors;
    eq(new Set(anchors).size,10,'unique anchors');
    if(mode!=='spine')divider();
    for(const [j,link] of links.entries()){
      const chapter=target?.sections[j], title=trim(link.textContent);
      const loc=mode+'.sections['+j+']';
      if(!sourceOnly){
        eq(chapter.title,title,loc+' title');
        eq(decode(chapter.anchor),anchors[j],loc+' anchor');
      }
      if(mode==='spine')continue;
      const h=sequence.shift();
      assert.ok(h.matches(mode==='full'?'h2':'h3'),loc+' heading');
      eq(h.id,anchors[j],loc+' heading target');
      eq(trim(h.textContent),(j+1)+'. '+title,loc+' heading numbering');
      const content=takeParagraphs();
      eq(content.length,mode==='argument'?1:[2,3,5,4,3,4,4,3,4,4][j],loc+' paragraph count');
      compareNodes(content,chapter?.[mode],loc);
    }
    if(mode==='full')divider();
    if(mode==='full')compareNodes(takeParagraphs(),target?.outro,'full.outro');
    eq(sequence.length,0,mode+' unaccounted children');
  }
  eq(notes.length,6,'note count');
  compareNodes(notes,target?.notes,'notes');
  eq(paragraphs,55,'paragraphs across three modes');
  locations.push(marks);
  console.log(slug,sourceOnly?'source structure OK':'parity OK',paragraphs+' paragraphs, 10 sections, 6 inline notes');
}
check(locations[0],locations[1],'translated note placement by chapter and paragraph');
console.log(sourceOnly?'Only source inspected. Run node parity.cjs after generating book.json.':'Both translations and three authored passes verified.');
