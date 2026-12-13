'use strict';
// Run after build.cjs, against the local preview server. Never visits external sites.
const { chromium } = require('node:module').createRequire(require('node:path').resolve(process.env.BLOG_DIR||__dirname+'/../..','package.json'))('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const site = 'http://127.0.0.1:' + Number(process.env.INK_PORT || 4389);
const all = require('./manifest.json').filter(s => !s.draft);
const versions = new Set();
const samples = new Map();
const issues = [];
const tell = condition => assert.ok(condition);

async function inspect(page, doc) {
  const reading = await page.evaluate(async () => {
    await document.fonts.ready;
    const el = s => document.querySelector(s);
    const style = s => getComputedStyle(el(s));
    const token = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--'+name));
    const font = el => parseFloat(getComputedStyle(el).fontSize);
    const checks = [];
    const body = style('.writing'), size = parseFloat(body.fontSize);
    const line = parseFloat(body.lineHeight);
    const title = font(el('h1'));
    if (size !== token('essay-size') || Math.abs(line - size * token('essay-lead')) > .01) checks.push('body');
    if (parseFloat(style('.page').maxWidth) !== token('essay-width')) checks.push('width');
    const chinese = document.documentElement.lang.startsWith('zh');
    if ((body.letterSpacing === 'normal' ? 0 : parseFloat(body.letterSpacing)) !== token('essay-tracking')) checks.push('tracking');
    const notes = [...document.querySelectorAll('#essay .note')];
    const showNotes = chinese && notes.length > 0;
    if (el('#allnotes').checked !== showNotes || el('#allnotes').disabled !== !notes.length) checks.push('notes option');
    if (notes.some(note=>note.hidden === chinese)) checks.push('note visibility');
    const figures = [...document.querySelectorAll('.wide-figure')].map(f=>f.getBoundingClientRect());
    const openNotes = notes.filter(n=>!n.hidden).map(n=>n.getBoundingClientRect());
    for (const [i, r] of openNotes.entries()){
      if (r.left < 0 || r.right > innerWidth + 1) checks.push('note bounds');
      if ([...figures,...openNotes.slice(0,i)].some(q=>q.left<r.right && q.right>r.left && q.top<r.bottom && q.bottom>r.top)) checks.push('note overlap');
    }
    if (chinese && !body.fontFamily.includes('Songti SC')) checks.push('font');
    for (const p of document.querySelectorAll('.writing>.group+.group')) {
      if (parseFloat(getComputedStyle(p).marginTop) !== token('essay-gap')) checks.push('gap');
    }
    for (const p of document.querySelectorAll('.group>p, .group>ul>li, .group>ol:not(.sources)>li')) {
      if (font(p) !== size || getComputedStyle(p).lineHeight !== body.lineHeight) checks.push('paragraphs');
    }
    for (const h of document.querySelectorAll('.classic>.type-h2, .row .statement')) {
      const step = token(h.closest('.minor') ? 'subheading-step' : 'essay-step');
      if (font(h) !== size + step || font(h) >= title) checks.push('scale');
      const open = !h.closest('button[aria-expanded=false]');
      if (getComputedStyle(h, '::after').backgroundImage.includes('gradient') !== open) checks.push('hairline');
    }
    if (el('#language').hidden !== (book.length === 1) || !el('#end svg') || !el('#more svg')) checks.push('controls');
    return {lang:document.documentElement.lang, size, line, family:body.fontFamily,
      gap:token('essay-gap'), width:token('essay-width'), tracking:token('essay-tracking'), checks:[...new Set(checks)],
      assets:[...document.querySelectorAll('link[rel=stylesheet],script[src]')].map(e=>e.href || e.src).filter(url=>/\/(reader\.css|reader\.js|turn\.js)/.test(url)),
      sections:document.querySelectorAll('[data-section]').length};
  });
  assert.equal(reading.lang.split('-')[0],doc.lang);
  assert.equal(reading.sections, doc.sections, doc.slug);
  assert.deepEqual(reading.checks,[],doc.slug+' '+reading.checks);
  assert.equal(reading.assets.length,3);
  for (const asset of reading.assets) versions.add(new URL(asset).searchParams.get('v'));
  const {lang,size,line,gap,width,tracking,family} = reading;
  const sample = {lang,size,line,gap,width,tracking,family};
  if(samples.has(lang)) assert.deepEqual(sample, samples.get(lang), doc.slug);
  samples.set(lang,sample);
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const c=await browser.newContext({reducedMotion:'reduce',viewport:{width:1280,height:780}});
    await c.route('**/*',r=>r.request().url().startsWith(site)?r.continue():r.abort());
    c.setDefaultTimeout(4500);
    c.on('page',p=>p.on('pageerror',e=>issues.push(e.message)));
    const p=await c.newPage();
    const go=async (path,tab=p)=>{await tab.goto(site+path);await tab.locator('#essay .writing').first().waitFor({state:'attached'})};
    const click=async s=>p.locator(s).first().click();
    const lang=async()=>{await click('#more');await click('#language')};
    let switches=0;
    for(const doc of all){
      await go(doc.url);
      await inspect(p,doc);
      const alt=all.find(a=>a.lang!==doc.lang&&a.slug.replace(/-zh$/,'')===doc.slug.replace(/-zh$/,''));
      if(alt){
        await lang();
        await inspect(p,alt);
        switches++;
      }
      const alias=(doc.lang==='en'?'/zh':'')+'/essays/'+doc.slug+'/';
      await go(alias+'?motion=off#test');
      assert.equal(p.url(),site+(alt||doc).url+'?motion=off#test');
      await inspect(p,alt||doc);
    }
    assert.equal(versions.size,1);
    tell([...versions][0]);
    for(const list of ['/essays/','/zh/essays/']){
      await p.goto(site+list);
      const link=await p.locator('link[rel=stylesheet]').getAttribute('href');
      tell(versions.has(new URL(link,site).searchParams.get('v')));
      const dest=list+(list==='/essays/'?'decision-game/':'decision-game-zh/');
      await click('a.work[href="'+dest+'"]');
      await p.locator('#essay').waitFor();
      await inspect(p,all.find(d=>d.url===dest));
    }
    const zh='/zh/essays/decision-game-zh/',en='/essays/decision-game/';
    const size=async tab=>tab.locator('.writing').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
    const chinese=samples.get('zh-Hans').size,english=samples.get('en').size;
    await go(zh+'?type=open');
    assert.deepEqual(await p.locator('#tray output').allTextContents(),['14px','2','1.5px','22px','15.5px','560px']);
    assert.ok(await p.locator('#allnotes').isChecked());
    assert.ok(await p.locator('#motion').isDisabled());
    assert.ok(!await p.locator('#motion').isChecked());
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.waitForFunction(()=>document.querySelector('#motion').checked);
    await click('#allnotes');await click('#motion');
    await p.keyboard.press('Escape');await lang();
    assert.ok(await p.locator('#motion').isChecked());
    assert.equal(await p.locator('.note:visible').count(),0);
    await click('.ref');
    assert.equal(await p.locator('.note:visible').count(),1);
    await lang();
    assert.equal(await p.locator('.note:visible').count(),0);
    assert.ok(!await p.locator('#motion').isChecked());
    await p.keyboard.press('a');await click('#reset');
    assert.ok(await p.locator('#motion').isChecked());
    assert.equal(await p.locator('.note:visible').count(),1);
    await p.keyboard.press('Escape');await lang();
    assert.equal(await p.locator('.note:visible').count(),1);
    await p.keyboard.press('a');await click('#reset');
    assert.equal(await p.locator('.note:visible').count(),0);
    await p.emulateMedia({reducedMotion:'reduce'});
    const second=await c.newPage();
    await go('/zh/essays/ten-commandments-for-product-zh/',second);
    await go(zh);
    await p.keyboard.press('a');
    await p.locator('#size').press('ArrowRight');
    const custom=chinese+.25;
    assert.equal(await size(p),custom);
    await second.waitForFunction(n=>parseFloat(getComputedStyle(document.querySelector('.writing')).fontSize)===n,custom);
    await p.keyboard.press('Escape');await lang();
    assert.equal(await size(p),english);
    await lang();assert.equal(await size(p),custom);
    await go('/zh/essays/ship-the-core-first-zh/');
    assert.equal(await size(p),custom);
    await p.keyboard.press('a');await click('[data-font=sans]');
    await go(zh);
    assert.equal(await p.locator('html').getAttribute('data-face'),'sans');
    await p.keyboard.press('a');await click('#reset');
    assert.equal(await size(p),chinese);
    await second.waitForFunction(n=>parseFloat(getComputedStyle(document.querySelector('.writing')).fontSize)===n,chinese);
    await go(en+'?size=21&lead=2.1');assert.equal(await size(p),21);
    await go('/essays/ship-the-core-first/');assert.equal(await size(p),english);
    await go('/zh/essays/decision-game-zh/index.html');assert.equal(await size(p),chinese);
    for (const doc of all.filter(d=>d.depth)){
      await go(doc.url+'?depth=spine');
      for(const depth of ['1','2','3']){
        await p.keyboard.press(depth);
        await inspect(p,doc);
      }
    }
    assert.deepEqual(issues,[]);
    const report={direct:all.length,aliases:all.length,switches,versions:[...versions],profiles:[...samples.values()]};
    fs.writeFileSync('type-report.json',JSON.stringify(report,null,2));
    console.log(report);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
