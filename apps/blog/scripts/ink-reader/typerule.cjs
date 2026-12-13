const {chromium}=require('node:module').createRequire(require('node:path').resolve(process.env.BLOG_DIR||__dirname+'/../..','package.json'))('@playwright/test');
const assert=require('node:assert/strict'),site='http://127.0.0.1:'+Number(process.env.INK_PORT || 4389);
const docs=require('./manifest.json');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage(),js=[];
 p.setDefaultTimeout(4500);p.on('pageerror',e=>js.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(site)?r.continue():r.abort());
 const get=async slug=>{await p.goto(site+docs.find(d=>d.slug===slug).url);await p.evaluate(()=>document.fonts.ready)};
 const size=width=>p.setViewportSize({width,height:780});
 for(const w of [1280,390]){
   await size(w);
   for(const [slug,index,label] of [['your-own-rejection-letter',3,'example'],['your-own-rejection-letter-zh',3,'example-zh'],['decision-game-zh',1,'main'],['decision-game-zh',2,'minor'],['ten-commandments-for-product-zh',0,'fold']]){
    await get(slug);
    const s=p.locator('[data-section="'+index+'"]');
    const heading=s.locator('h2, h3').first();
    await heading.evaluate(e=>scrollBy(0,e.getBoundingClientRect().top-146));
    await p.mouse.move(9,500);await p.waitForTimeout(245);
    const r=await heading.boundingBox();
    const clip={x:w<600?0:Math.round(r.x-96),y:Math.round(Math.max(r.y-46,0)),width:w<600?w:Math.round(r.width+160),height:228};
    await p.screenshot({path:'rule-'+label+'-'+w+'.png',clip});
    if(index===3){
     await heading.locator('a').hover();await p.waitForTimeout(380);
     await p.screenshot({path:'rule-'+label+'-'+w+'-pencil.png',clip});
    }
   }
 }
 const problems=[],scales=[null,22];let pages=0,labels=0;
 for(const w of [390,1280]){
   await size(w);
   for(const doc of docs){
    await get(doc.slug);
    for(const scale of scales){
     const result=await p.evaluate(scale=>{
      const el=s=>document.querySelector(s),font=e=>parseFloat(getComputedStyle(e).fontSize);
      if(scale){el('#size').value=scale;el('#size').dispatchEvent(new Event('input'))}
      const body=font(el('.writing')),title=font(el('h1'));
      const sections=Array.from(document.querySelectorAll('#essay .type-h2 a,.row button .statement'));
      const bad=[];
      for(const k of sections)if(font(k)<=body||font(k)>=title)bad.push([k.innerText.slice(0,18),font(k),body,title]);
      for(const k of document.querySelectorAll('h2.type-h2')){
       const r=k.getBoundingClientRect(),a=k.querySelector('a').getBoundingClientRect();
       if(a.right>r.right+1)bad.push('overflow');
       if(!getComputedStyle(k,'::after').backgroundImage.includes('linear-gradient'))bad.push('no rule');
      }
      if(document.documentElement.scrollWidth>innerWidth)bad.push('document overflow');
      return {bad,count:sections.length}
     },scale);
     if(result.bad.length)problems.push([doc.slug,w,scale,result.bad.slice(0,2)]);
     pages++;labels+=result.count;
    }
   }
 }
 console.log('typography:',pages,'views',labels,'headings',problems.slice(0,8),'JS issues',js);
 assert.deepEqual(problems,[]);assert.deepEqual(js,[]);
 }finally{await b.close()}
})()
