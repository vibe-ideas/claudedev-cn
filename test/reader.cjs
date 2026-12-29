// Run with npm test. No website, account, or network connection is used.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM, VirtualConsole } = require('jsdom');
const index = resolve(__dirname,'../index.html');
const html = readFileSync(index,'utf8');

function reader(t, fragment = '', {storage, local = false, width = 800} = {}) {
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => { errors.push(error.detail || error); });
  const dom = new JSDOM(html, {
    url:(local ? pathToFileURL(index).href : 'https://reader.invalid/') + fragment,
    runScripts:'dangerously', pretendToBeVisual:true, virtualConsole:console,
    beforeParse(win) {
      if (storage) for (const [k,v] of Object.entries(storage)) win.localStorage.setItem(k,v);
      // The DOM test verifies navigation and state. Browser layout is checked separately.
      win.innerWidth = width;
      win.matchMedia = query => ({
        get matches() {
          const min = query.match(/^\(min-width: (\d+)px\)$/);
          return !!min && win.innerWidth >= Number(min[1]);
        }
      });
      win.scrollTo = win.scrollBy = win.HTMLElement.prototype.scrollIntoView = win.HTMLElement.prototype.scrollTo = () => {};
      if (local) Object.defineProperty(win, 'localStorage', { get() { throw new win.DOMException('Storage is disabled', 'SecurityError'); } });
      win.HTMLDialogElement.prototype.showModal = function() { this.open = true; };
      win.HTMLDialogElement.prototype.close = function() { this.open = false; };
    }
  });
  const w = dom.window;
  const doc = w.document;
  const $ = sel => doc.querySelector(sel);
  const all = sel => [...doc.querySelectorAll(sel)];
  t.after(() => {
    // Drop the large inline artwork after assertions. jsdom can retain closed
    // documents across tests, including the parsed strings for each data URL.
    for (const art of all('.illustration[style]')) art.removeAttribute('style');
    w.close();
    if (errors.length) throw new AggregateError(errors,errors.map(e=>e.stack || e).join('\n'));
  });
  function search(value) {
    const field = $('#query');
    field.value = value;
    field.dispatchEvent(new w.Event('input',{bubbles:true}));
    return all('.entry:not([hidden])');
  }
  function sortBy(value) {
    const field = $('#sort-order');
    field.value = value;
    assert.equal(field.value, value);
    field.dispatchEvent(new w.Event('change', {bubbles:true}));
  }
  return { w, doc, $, all, search, sortBy };
}

test('目录中每个入口均能进入对应文章，正文顺序、链接和图译与源文件相符', async t => {
  const { $, all, doc } = reader(t);
  const { loadCollection, sources } = await import('../site/collection.mjs');
  const docs = loadCollection();
  assert.deepEqual(docs.map(d=>d.url),sources);
  assert.equal(all('.entries .entry').length,docs.length);
  assert.equal(all('.story').length,docs.length);
  const ids = all('[id]').map(el=>el.id);
  assert.equal(ids.length, new Set(ids).size);
  for (const a of all('a[href^="#"]:not([href="#"])')) assert(doc.getElementById(a.hash.slice(1)));
  for (const d of docs) {
    $('a.entry-main[href="#'+d.slug+'"]').click();
    const story = $('.story.active');
    assert.equal(story.id,d.slug);
    assert.equal(story.querySelector('.source').href,d.url);
    assert.equal(story.querySelector('h1 .zh')?.textContent,d.title.zh);
    assert.equal(story.querySelector('h1 [lang=en]').textContent,d.title.en);
    const units = [...story.querySelectorAll('.unit')];
    const blocks = d.blocks.filter(b=>b.type!=='rule');
    const legacyIds = d.blocks.map((b,i)=>b.type==='rule' ? null : d.slug+'-'+(i+1)).filter(Boolean);
    assert.deepEqual([...story.querySelectorAll('.legacy-anchor')].map(a=>a.id),legacyIds);
    assert.equal(units.length,blocks.length);
    for (const [i,b] of blocks.entries()) {
      const el = units[i];
      assert.equal(doc.getElementById(legacyIds[i]).parentElement,el);
      assert(el.id.startsWith(d.slug+'/'),el.id);
      assert.match(el.id,/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){1,2}$/);
      if (['heading','subheading','figure','video'].includes(b.type)) assert(b.anchor,el.id);
      if (b.anchor) assert.equal(el.id,d.slug+'/'+b.anchor);
      if (b.en) assert.equal(el.querySelector('[lang=en]').textContent,b.en);
      if (b.zh) assert.equal(el.querySelector('.zh').firstChild.nodeValue,b.zh);
      if (b.links) {
        assert.deepEqual([...el.querySelectorAll('.en a,.literal a')].map(a=>[a.textContent,a.getAttribute('href')]),b.links,el.id);
      }
      if (b.file) {
        const img=el.querySelector('img');
        assert.equal(img.getAttribute('loading'),'lazy');
        if (b.rows?.length) {
          assert(!img.hasAttribute('src'),el.id);
          assert.equal(el.querySelector('.illustration').hidden,false,el.id);
          assert.equal(el.querySelector('[data-image=original]').dataset.original,b.file,el.id);
        } else {
          assert.equal(img.getAttribute('src'),b.file);
          assert(!el.querySelector('.figure-tools'));
        }
      }
      if (b.type === 'video') {
        const link = el.querySelector('a.online-video');
        assert(link && link.querySelector('.watch').textContent.includes('原视频'));
        assert.equal(link.getAttribute('href'),b.url || b.src);
        assert.equal(link.target,'_blank');
        assert(link.relList.contains('noopener') && link.relList.contains('noreferrer'));
        const poster = link.querySelector('img');
        assert.equal(poster.getAttribute('src'),b.poster);
        assert.equal(poster.alt,b.description);
        assert.equal(poster.getAttribute('loading'),'lazy');
        if (b.postLabel) assert(link.querySelector('.watch').textContent.includes(b.postLabel));
      }
      if (b.note) assert(el.querySelector('figcaption').textContent.includes(b.note));
      if (b.type === 'code') {
        assert(!el.querySelector('code code'));
        if (b.language) assert(el.closest('.prompt-set').querySelector('.copy-tools').textContent.includes(b.language));
      }
      if (b.rows) assert.deepEqual([...el.querySelectorAll('dl div')].map(r=>[r.children[0].textContent,r.children[1].textContent]),b.rows);
    }
    $('.reading-tools .back').click();
    assert.equal($('.story.active'),null);
  }
});

test('131 张图都有可选中的 HTML 正文、独立原图开关与唯一导出名，807 组图译逐条保留',async t=>{
  const { $, all } = reader(t);
  const { loadCollection }=await import('../site/collection.mjs');
  const names=new Set(),layouts=new Set();
  for (const d of loadCollection()) {
    $('a.entry-main[href="#'+d.slug+'"]').click();
    for (const [i,b] of d.blocks.entries()) {
      if (b.type!=='figure' || !b.rows?.length) continue;
      const id=d.slug+'-'+(i+1);
      const fig=$('#'+id).closest('figure');
      assert.equal(fig.id,d.slug+'/'+b.anchor,id);
      const layout=fig.querySelector('.illustration');
      assert(layout && !layout.hidden,id);
      assert.equal(layout.getAttribute('aria-label'),b.caption,id);
      assert.equal(layout.dataset.layout,b.file.slice(7).replace('/figure-','/').replace(/\.\w+$/,''),id);
      assert(!layouts.has(layout.dataset.layout),id);
      layouts.add(layout.dataset.layout);
      assert(!layout.closest('button,a,[aria-hidden=true]'),id);
      assert(!layout.querySelector('img,canvas,svg text,svg image,svg foreignObject,.ink .ink,button .ink,[aria-hidden=true] .ink'),id);
      assert(layout.querySelector('.ink [lang=en],.ink.keep code'),id);
      assert(layout.querySelector('.ink [lang=zh-CN]'),id);
      assert(!layout.textContent.includes('undefined'),id);
      for (const row of layout.querySelectorAll('.ink')) {
        assert(row.textContent.trim(),id);
        if (!row.classList.contains('keep')) {
          assert(row.querySelector(':scope > [lang=zh-CN]'),id);
          if (!row.classList.contains('translation-note')) assert(row.querySelector(':scope > [lang=en]'),id);
        }
      }
      assert.equal(fig.querySelectorAll('img').length,1,id);
      const img=fig.querySelector('img');
      const save=fig.querySelector('button.save-image');
      const filename=save.dataset.filename;
      assert.equal(filename,b.file.slice(7).replace('/','-').replace(/\.\w+$/,'-zh-en.png'),id);
      assert(!names.has(filename),filename);
      names.add(filename);
      assert(!img.hasAttribute('src'),id);
      assert(img.parentElement.hidden,id);
      for(const version of ['original','text']) {
        fig.querySelector('[data-image='+version+']').click();
        const selected=fig.querySelectorAll('[data-image][aria-pressed=true]');
        assert.equal(selected.length,1);
        assert.equal(selected[0].dataset.image,version);
        assert.equal(layout.hidden,version==='original',id);
        assert.equal(img.parentElement.hidden,version==='text',id);
        assert.equal(img.getAttribute('src'),b.file,id);
        assert.deepEqual([img.width,img.height],[b.width,b.height],id);
        assert.equal(save.dataset.filename,filename);
      }
    }
    $('.reading-tools .back').click();
  }
  assert.equal(names.size,131);
  assert.equal(all('figure .save-image').length,131);
  assert.equal(all('figure .copy-figure').length,131);
  assert.equal(all('figure.figure .translation dd').length,807);
  assert.equal(all('figure.video .figure-tools').length,0);
  assert(!html.includes('assets/bilingual/'));
});

test('切换阅读语言仍然是文字版，手动对照和放大仅影响当前插图',t=>{
  const { $, all }=reader(t,'#agent-testing-3',{storage:{'yidu:mode':'"en"'}});
  const fig=$('[id="agent-testing/testing-pyramid"]');
  const layout=fig.querySelector('.illustration');
  const original='assets/agent-testing/figure-02.jpg';
  const selected=()=>all('.active .figure [data-image=text][aria-pressed=true]').length;
  assert.equal($('html').dataset.mode,'en');
  assert.equal(selected(),9);
  assert.equal(all('.figure:has(.figure-tools) .zoom img[src]').length,0);
  layout.querySelector('.ink').click();
  assert(!$('#viewer').open);
  fig.querySelector('[data-image=original]').click();
  assert.equal(selected(),8);
  assert.equal(fig.querySelector('img').getAttribute('src'),original);
  $('[data-action=larger]').click();
  assert(layout.hidden);
  const before=fig.innerHTML;
  fig.querySelector('.open-image').click();
  assert($('#viewer').open);
  assert(!$('#viewer .open-image'));
  assert(!$('#viewer').classList.contains('text-view'));
  assert.equal($('#viewer img').getAttribute('src'),original);
  $('#viewer [data-image=text]').click();
  assert($('#viewer').classList.contains('text-view'));
  assert.equal($('#viewer .illustration').textContent,layout.textContent);
  assert(!$('#viewer .illustration').hidden);
  assert($('#viewer img').hidden);
  assert.equal($('#viewer .save-image').dataset.filename,fig.querySelector('.save-image').dataset.filename);
  $('#viewer [data-action=zoom]').click();
  assert($('#viewer').classList.contains('expanded'));
  $('#viewer .illustration [lang=en]').click();
  assert($('#viewer').open && $('#viewer').classList.contains('expanded'));
  $('#viewer [data-action=close]').click();
  assert.equal(fig.innerHTML,before);
  for(const mode of ['zh','en','both']){
    $('.modes [data-mode='+mode+']').click();
    assert.equal($('html').dataset.mode,mode);
    assert.equal(selected(),9);
    assert(!layout.hidden);
  }
});

test('整图复制遵循语言和列顺序，放大后即使对照原图也能复制，剪贴板拒绝时可手动复制',async t=>{
  const { $, w }=reader(t,'#opus-5-6-39',{local:true});
  const fig=$('[id="opus-5-6/chess-results"]');
  const values=[];
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>values.push(text)}});
  const expected={
    both:'Opus 5.6 against / Opus 5.6 的对手\tWon / 胜\tDrawn / 和\tLost / 负',
    zh:'Opus 5.6 的对手\t胜\t和\t负', en:'Opus 5.6 against\tWon\tDrawn\tLost'
  };
  for(const [mode,head] of Object.entries(expected)){
    $('.modes [data-mode='+mode+']').click();
    fig.querySelector('.copy-figure').click();
    await flush();
    const text=values.at(-1);
    assert.deepEqual(text.split('\n').slice(0,3),[head,'Opus 5.5\t98\t2\t0','Fable 5.2\t93\t6\t1']);
    assert.equal(text.includes('100 games'),mode!=='zh');
    assert.equal(text.includes('100 盘'),mode!=='en');
    assert.doesNotMatch(text,/图中文字|复制|保存双语图|图片来源/);
    assert.equal($('#feedback').textContent,'已复制图中文字');
  }
  const before=fig.innerHTML;
  fig.querySelector('.open-image').click();
  $('#viewer [data-image=original]').click();
  $('#viewer .copy-figure').click();
  await flush();
  assert.equal(values.length,4);
  assert.equal(values[3],values[2]);
  assert.equal($('#viewer .viewer-status').textContent,'已复制图中文字');
  w.navigator.clipboard.writeText=async()=>{throw new Error('Denied');};
  $('#viewer .copy-figure').click();
  await flush();
  const field=$('#manual-copy textarea');
  assert($('#manual-copy').open && $('#viewer').open);
  assert.equal(field.value,values[2]);
  assert.equal(field.selectionStart,0);
  assert.equal(field.selectionEnd,field.value.length);
  $('#manual-copy [data-action=dismiss]').click();
  $('#viewer [data-action=close]').click();
  assert.equal(w.location.hash,'#opus-5-6/chess-results');
  assert.equal(fig.innerHTML,before);
});

test('双栏时间线按步骤交替复制终端与 PR，单语模式保留命令和路径',t=>{
  const { $, w }=reader(t,'#shipping-54');
  const writes=[];
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>writes.push(text)}});
  for(const mode of ['zh','en']){
    $('.modes [data-mode='+mode+']').click();
    $('[id="shipping/ship-walkthrough"] .copy-figure').click();
  }
  assert.equal(writes.length,2);
  for(const text of writes){
    assert.match(text,/> \/ship\n[^]*\n  src\/invoice\/total\.ts\n  src\/invoice\/total\.test\.ts\n  docs\/invoices\.md\n/);
    assert.equal(text.match(/^[1-6]\/6 ·/gm).length,6);
  }
  assert.match(writes[0],/即将把 3 个文件[^]*还没有 PR[^]*2\/6 · 开启 PR[^]*已推送[^]*mira 希望合入 main[^]*等待人工审批/);
  assert.doesNotMatch(writes[0],/About to commit|NO PR YET|mira wants to merge|WAITING ON A PERSON/);
  assert.match(writes[1],/About to commit[^]*NO PR YET[^]*2\/6 · Open the PR[^]*Pushed and opened PR[^]*mira wants to merge[^]*WAITING ON A PERSON/);
  assert.doesNotMatch(writes[1],/\p{Script=Han}/u);
});

test('在插图中复制完整代码，保留 JSON 和 SKILL.md 的语法、缩进及换行',async t=>{
  const { $, w, all }=reader(t,'#bigger-work-57');
  const writes=[];
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>writes.push(text)}});
  $('.modes [data-mode=zh]').click();
  const snippet=$('[id="bigger-work/stop-hook-config"] .ink-snippet');
  snippet.querySelector('.copy-code').click();
  const data=JSON.parse(writes[0]);
  assert.equal(data.hooks.Stop[0].hooks[0].command,"npm test >&2 || { echo 'Tests failed'; exit 2; }");
  assert.match(writes[0],/\n      "type": "command",\n/);
  assert.equal(writes[0],snippet.querySelector('code').textContent);
  assert(!$('#viewer').open);
  $('.reading-tools .back').click();
  $('a.entry-main[href="#claude-code-today"]').click();
  $('[id="claude-code-today/verify-skill"] .open-image').click();
  $('#viewer .copy-code').click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal($('#viewer .viewer-status').textContent,'已复制代码');
  assert.match(writes[1],/^---\nname: verify\ndescription: "Check a change/);
  assert.match(writes[1],/\nuser-invocable: true\n---\n\nRun everything from apps\/cli\./);
  assert.match(writes[1],/the same thing twice, `--resume`, `-p`/);
  assert.doesNotMatch(writes[1],/cli \$|cat |[\u4e00-\u9fff]/);
  $('#viewer [data-action=close]').click();
  let count=0;
  for (const b of all('figure .copy-code')){
    const story=b.closest('.story');
    if(!story.classList.contains('active')){
      $('.reading-tools .back').click();
      $('a.entry-main[href="#'+story.id+'"]').click();
    }
    assert(!b.closest('[hidden]'));
    const previous=writes.length;
    b.click();
    assert.equal(writes.length,previous+1);
    assert.equal(writes.at(-1),b.closest('.ink-snippet').querySelector('code').textContent);
    count++;
  }
  assert.equal(count,16);
});

test('搜索只出现在 HTML 图文中的命令时切回图文版并定位到命中行',t=>{
  const { $, search }=reader(t,'#building-apps-69');
  $('[id="building-apps/tla-plus-reproduction"] [data-image=original]').click();
  assert($('[id="building-apps/tla-plus-reproduction"] .illustration').hidden);
  $('.reading-tools .back').click();
  const hit=search('tlc2.TLC -config Fixed.cfg').find(el=>el.dataset.entry==='building-apps');
  assert(hit);
  assert.equal(hit.querySelector('.entry-main').hash,'#building-apps/tla-plus-reproduction');
  hit.querySelector('.entry-main').click();
  assert.equal($('.story.active').id,'building-apps');
  assert.equal($('.story.active .spotlight').id,'building-apps/tla-plus-reproduction');
  assert(!$('.spotlight .illustration').hidden);
  assert.match($('.spotlight .illustration .hit-line').textContent,/tlc2\.TLC -config Fixed\.cfg/);
  $('.reading-tools .back').click();
  $('.modes [data-mode=zh]').click();
  const [result]=search('Continue in cloud in the session’s ··· menu');
  result.querySelector('.entry-main').click();
  assert.equal($('html').dataset.mode,'both');
  assert.match($('[id="building-apps/session-switching"] td:last-child .ink.hit-line [lang=en]').textContent,/Continue in cloud/);
});

test('排版直接使用最新图译，缺少布局或有未使用的图译时构建报错',async()=>{
  const { loadCollection }=await import('../site/collection.mjs');
  const { illustration }=await import('../site/illustrations/index.mjs');
  const fig=loadCollection().find(d=>d.slug==='bigger-work').blocks[3];
  const before=illustration(fig);
  fig.rows[1][1]='新文字 <不可作为标签> & 说明';
  const after=illustration(fig);
  assert(before!==after);
  assert(after.includes('新文字 &lt;不可作为标签&gt; &amp; 说明'));
  assert.throws(()=>illustration({...fig,file:'assets/bigger-work/figure-999.jpg'}),/缺少 HTML 插图排版/);
  fig.rows.splice(-1,0,['New row','新增一行']);
  assert.throws(()=>illustration(fig),/未编排的图译序号|插图缺少原文/);
});

test('40 张封面只在点击后打开外站，阅读页不带播放器或视频预加载',t=>{
  const { $, all } = reader(t,'#claude-code-today',{local:true});
  assert.equal(all('video,audio,source,track,iframe,embed,object,[data-seek],link[rel=preload],link[rel=prefetch]').length,0);
  assert($('meta[http-equiv="Content-Security-Policy"]').content.includes("media-src 'none'"));
  assert.equal(all('.unit.video a.online-video').length,40);
  assert.equal(all('.unit.video a.online-video[href^="https://x.com/"]').length,20);
  assert.equal(all('.unit.video a.online-video[href^="https://video.twimg.com/"]').length,20);
  assert.equal(all('.story').slice(0,15).reduce((n,story)=>n+story.querySelectorAll('.unit.figure img').length,0),98);
  assert.equal(all('#bigger-work .unit.figure img').length,27);
  for (const node of all('[src]')) assert.match(node.getAttribute('src'),/^assets\/[\w/-]+\.(jpg|png|webp)$/);
  const pair = all('.online-video[href$="/2135100921264971953"]');
  assert.deepEqual(pair.map(a=>a.textContent.split(' · ')[0]), ['Opus 4.5','Opus 5.6']);
  assert.notEqual(pair[0].querySelector('img').src,pair[1].querySelector('img').src);
  $('.story.active a.local-version').click();
  assert.equal($('.story.active').id,'code-review');
});

test('两段双语旁白均可在离线版查找、展开并查看时间标记',t=>{
  const { $, all, search } = reader(t,'',{local:true});
  assert.equal(all('.video .translation').length,2);
  assert.equal(all('.video dt time').length,33);
  assert.equal(all('.video .translation button').length,0);
  for (const [slug, count] of [['claude-code-today',5],['mods',28]]) {
    const rows = all('#'+slug+' .video .translation dl div');
    assert.equal(rows.length,count);
    let last = -1;
    for (const row of rows) {
      const time = row.querySelector('dt time');
      const [minutes,seconds] = time.textContent.split(':').map(Number);
      const at = minutes * 60 + seconds;
      assert(at > last && seconds < 60);
      assert.equal(time.dateTime,'PT'+at+'S');
      last = at;
    }
    const hit = search(rows.at(-1).querySelector('dd').textContent).find(el=>el.dataset.entry===slug);
    hit.querySelector('.entry-main').click();
    assert.equal($('.story.active').id,slug);
    assert($('.story.active .video .translation').open);
    assert.equal($('.story.active .hit-line'),rows.at(-1));
    $('.reading-tools .back').click();
  }
});

test('中文、英文、图中文字均可搜索，命中正文可定位，空结果可恢复',t=>{
  const { $,all,search } = reader(t);
  assert.equal(search('COBOL')[0].dataset.entry,'software-singularity');
  assert.equal(search('迭代').some(r=>r.dataset.entry==='often-wrong'),true);
  const matched = search('８３ 亿').find(r=>r.dataset.entry==='software-singularity');
  assert(matched);
  matched.querySelector('.entry-main').click();
  assert.equal($('.story.active').id,'software-singularity');
  assert($('.story.active .spotlight .translation').open);
  assert($('.story.active .spotlight').textContent.includes('83 亿'));
  assert($('.story.active .spotlight .hit-line dd').textContent.includes('83 亿'));
  assert.equal(all('.hit-line').length,1);
  $('.reading-tools .back').click();
  assert.equal(search('<img src=x onerror=notAnArticle()>').length,0);
  assert.equal($('#empty').hidden,false);
  $('[data-action=clear]').click();
  assert.equal(all('.entry:not([hidden])').length,all('.story').length);
});

test('按发布日期双向排序时同日保留收录顺序，编号与深链不变，前后篇随排序更新',async t=>{
  const { $, all, sortBy, w } = reader(t);
  const { loadCollection } = await import('../site/collection.mjs');
  const docs = loadCollection();
  const expected = direction => docs.slice().sort((a,b) =>
    direction * (Date.parse(a.date) - Date.parse(b.date)) || a.index - b.index);
  function check(list) {
    const entries = all('.entries .entry');
    assert.deepEqual(entries.map(el => el.dataset.entry), list.map(d => d.slug));
    for (const [i,d] of list.entries()) {
      assert.equal(entries[i].querySelector('.num').textContent, String(d.index).padStart(2, '0'));
      assert.equal(entries[i].querySelector('.entry-main').hash, '#' + d.slug);
      const links = all('#' + d.slug + ' .neighbors a');
      for (const [side,other] of [list[i-1],list[i+1]].entries()) {
        assert.equal(links[side].hidden, !other);
        assert.equal(links[side].getAttribute('href'), other ? '#' + other.slug : null);
        assert.equal(links[side].querySelector('span').textContent, other?.title.zh ?? '');
      }
    }
  }
  assert.equal($('#sort-order').value,'collection');
  check(docs);
  sortBy('newest');
  check(expected(-1));
  sortBy('oldest');
  check(expected(1));
  const again = reader(t, '#software-singularity', {storage:{...w.localStorage}});
  assert.equal(again.$('#sort-order').value,'oldest');
  assert.deepEqual(again.all('.entries .entry').map(el=>el.dataset.entry),expected(1).map(d=>d.slug));
  const next = expected(1)[expected(1).findIndex(d=>d.slug==='software-singularity')+1];
  again.$('.active .neighbors a:last-child').click();
  assert.equal(again.$('.story.active').id,next.slug);
  sortBy('collection');
  check(docs);
});

test('切换排序保留筛选、搜索命中和收藏，回车打开当前结果首篇', t=>{
  const { $, all, search, sortBy, w } = reader(t,'',{storage:{
    'yidu:saved':'["often-wrong","software-singularity","bigger-work"]',
    'yidu:sortOrder':'"unknown"'
  }});
  const visible = () => all('.entry:not([hidden])').map(el=>el.dataset.entry);
  assert.equal($('#sort-order').value, 'collection');
  $('[data-filter="博客"]').click();
  search('Boris Cherny');
  sortBy('oldest');
  assert.equal($('#query').value,'Boris Cherny');
  assert.equal($('[data-filter="博客"]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(visible(),['often-wrong','software-singularity']);
  $('#query').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  assert.equal($('.story.active').id,'often-wrong');
  $('.reading-tools .back').click();
  $('.saved').click();
  sortBy('newest');
  assert.deepEqual(visible(),['bigger-work','software-singularity','often-wrong']);
  const result = search('虚拟的指令').find(el=>el.dataset.entry==='software-singularity');
  const target = result.querySelector('a').hash;
  assert.equal(target,'#software-singularity/software-era');
  sortBy('oldest');
  result.querySelector('a').click();
  assert.equal('#'+$('.spotlight').id,target);
  assert($('.spotlight .zh').textContent.includes('虚拟的指令'));
});

test('保存、取消和过滤收藏，切换模式和字号，重新打开后设置保持一致',t=>{
  const { $,w,all } = reader(t,'#often-wrong');
  assert.equal($('.story.active').id,'often-wrong');
  $('[data-save=current]').click();
  $('.modes [data-mode=zh]').click();
  $('[data-action=typography]').click();
  assert(!$('#type-panel').hidden);
  $('[data-action=larger]').click();
  $('[data-action=theme]').click();
  assert.equal($('#size').textContent,'20');
  assert.equal($('html').dataset.mode,'zh');
  $('.reading-tools .back').click();
  $('.saved').click();
  assert.equal(all('.entry:not([hidden])').length,1);
  assert.equal($('.entry:not([hidden])').dataset.entry,'often-wrong');
  const again = reader(t,'#often-wrong',{storage:{...w.localStorage}});
  assert.equal(again.$('html').dataset.theme,'dark');
  assert.equal(again.$('html').dataset.mode,'zh');
  assert.equal(again.$('#size').textContent,'20');
  assert.equal(again.$('[data-save=current]').getAttribute('aria-pressed'),'true');
  $('.entry:not([hidden]) .save-btn').click();
  assert.equal(all('.entry:not([hidden])').length,0);
});

test('直接以 file URL 打开，禁用存储时仍能排序、导航、查找和切换语言',async t=>{
  const { $, w, search, sortBy } = reader(t,'',{local:true});
  assert.equal(w.location.protocol,'file:');
  assert.throws(()=>w.localStorage, /Storage is disabled/);
  const { loadCollection }=await import('../site/collection.mjs');
  const newest=loadCollection().at(-1);
  sortBy('oldest');
  assert.equal($('.entry time').dateTime,loadCollection().map(d=>d.date).sort()[0]);
  assert.equal($('.hero h1 a').textContent,newest.title.zh);
  assert.equal($('.primary').hash,'#'+newest.slug);
  $('.primary').click();
  assert.equal($('.story.active')?.id,newest.slug);
  assert.equal($('.story.active .source').href,newest.url);
  $('.reading-tools .back').click();
  $('a.entry-main[href="#software-singularity"]').click();
  assert.equal($('.story.active')?.id,'software-singularity');
  $('.modes [data-mode=en]').click();
  assert.equal($('html').dataset.mode,'en');
  $('.reading-tools .back').click();
  const match = search('虚拟的指令').find(r=>r.dataset.entry==='software-singularity');
  match.querySelector('a').click();
  assert.equal($('.story.active').id,'software-singularity');
  assert.equal($('html').dataset.mode,'both');
  assert($('.spotlight .zh').textContent.includes('虚拟的指令'));
});

test('大任务指南的章节、原文和图译可定位，旧文章收藏仍有效', t=>{
  const { $, all, search }=reader(t,'#bigger-work',{storage:{'yidu:saved':'["opus-5-6"]'}});
  assert.equal($('.active .source').href,'https://x.com/addyosmani/article/2136723307953262903');
  assert.equal($('.active h1 .zh').textContent,'如何把更大的任务交给 Claude Code');
  assert.equal(all('.active .toc nav a').length,13);
  assert.equal(all('.active figure .translation').length,27);
  assert.equal(all('.active figure .translation dd').length,290);
  assert.equal(all('.active .body .unit').length,135);
  assert.equal(all('.active .body .en a').length,27);
  assert.equal($('.active .body .unit:last-child .illustration').dataset.layout,'bigger-work/27');
  assert(!$('.active .body .unit:last-child img').hasAttribute('src'));
  assert.equal($('.active .body .unit:last-child [data-image=original]').dataset.original,'assets/bigger-work/figure-27.png');
  const goal = $('[id="bigger-work/define-the-outcome/p-4"] .en a');
  assert.equal(goal.textContent,'/goal,');
  assert.equal(goal.querySelector('strong').textContent,'/goal');
  assert.equal(goal.href,'https://code.claude.com/docs/en/goal');
  $('.active a.local-version[href="#opus-5-6"]').click();
  assert.equal($('.active').id,'opus-5-6');
  assert.equal($('[data-save=current]').getAttribute('aria-pressed'),'true');
  $('.reading-tools .back').click();
  const hit=search('最小失败用例').find(r=>r.dataset.entry==='bigger-work');
  hit.querySelector('.entry-main').click();
  assert.equal($('.active .spotlight').id,'bigger-work/app-verification');
  assert($('.active .spotlight .translation').open);
  assert.match($('.active .hit-line dd').textContent,/最小失败用例/);
});

test('任务提示词能按语言复制，命令与 JSON 只有原文入口，复制保留缩进和换行',async t=>{
  const { $, w, all }=reader(t,'#bigger-work');
  const { loadCollection }=await import('../site/collection.mjs');
  const article=loadCollection().find(d=>d.slug==='bigger-work');
  const groups=all('.active .prompt-set');
  assert.equal(groups.length,14);
  assert.equal(all('.active [data-copy=literal]').length,4);
  assert.equal(all('.active [data-copy=zh]').length,10);
  const writes=[];
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>writes.push(text)}});
  $('.modes [data-mode=zh]').click();
  for (const group of groups) {
    const id=group.querySelector('.unit > .legacy-anchor').id;
    const b=article.blocks[Number(id.split('-').at(-1))-1];
    const buttons=[...group.querySelectorAll('button[data-copy]')];
    assert.deepEqual(buttons.map(el=>el.dataset.copy),b.verbatim?['literal']:['en','zh']);
    for (const button of buttons) {
      const count=writes.length;
      button.click();
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(writes.length,count+1,id);
      assert.equal(writes.at(-1),button.dataset.copy==='zh'?b.zh:b.en,id);
      if (b.language==='json') assert.doesNotThrow(()=>JSON.parse(writes.at(-1)));
      if (b.verbatim) assert.equal($('#feedback').textContent,'已复制原文');
    }
  }
  assert(writes.includes('git status\n/ship'));
  assert(writes.includes('/run-skill-generator'));
});

test('Blender 指南区分八条提示词与六个示例，零件坐标、命令和 Python 缩进可原样复制', async t=>{
  const { $, all, w }=reader(t,'#claude-blender',{local:true});
  const { loadCollection }=await import('../site/collection.mjs');
  const doc=loadCollection().find(d=>d.slug==='claude-blender');
  assert.equal($('.active .source').href,'https://x.com/ditherxyz/status/2135843391292510690');
  assert.equal($('.active time').dateTime,'2026-12-23');
  assert.equal(all('.active .toc nav a').length,16);
  assert.equal(all('.active .body .unit').length,148);
  assert.equal(all('.active .unit.figure').length,14);
  assert.equal(all('.active .unit.video a[href^="https://x.com/"]').length,8);
  assert.match($('[id="claude-blender/limitations/p-2"] .zh').textContent,/36 秒/);
  const groups=all('.active .prompt-set');
  assert.deepEqual(groups.map(g=>g.querySelector('.copy-tools span').textContent),
    ['PROMPT','Shell','Shell','/model','PROMPT','CLAUDE.md','PROMPT','parts.json',
      'PROMPT','PROMPT','PROMPT','PROMPT','Python','PROMPT']);
  const copied=new Map();
  const writes=[];
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>writes.push(text)}});
  $('.modes [data-mode=zh]').click();
  for(const g of groups) {
    const n=Number(g.querySelector('pre > .legacy-anchor').id.split('-').at(-1));
    const b=doc.blocks[n-1];
    const buttons=[...g.querySelectorAll('[data-copy]')];
    assert.deepEqual(buttons.map(el=>el.dataset.copy),[39,43,81,99].includes(n)?['literal']:['en','zh']);
    for(const button of buttons) {
      const lang=button.dataset.copy;
      button.click();
      assert.equal(writes.length,1);
      const text=writes.pop();
      assert.equal(text,lang==='zh'?b.zh:b.en);
      copied.set(n+'-'+lang,text);
    }
  }
  const parts=JSON.parse(copied.get('81-literal'));
  assert.deepEqual(parts.handle.at,[0,1,34.2]);
  assert.equal(parts.handle.on,'post_l');
  assert.equal(parts.post_l.at[2]+parts.post_l.size[2]/2,parts.handle.at[2]-parts.handle.size[2]/2);
  assert.match(copied.get('99-literal'),/\n    if gap > 0\.01:\n        bad \+= 1/);
  assert.match(copied.get('54-zh'),/^\/model opusplan   /m);
  assert.match(copied.get('66-zh'),/\.venv\/bin\/python/);
  assert.match(copied.get('114-zh'),/五个带时间标记的点/);
});

test('从图片预览可以返回，正文与图译不被改写',t=>{
  const { $ } = reader(t,'#software-singularity');
  const fig = $('.story.active figure');
  fig.querySelector('[data-image=original]').click();
  assert(!fig.querySelector('.zoom').hidden);
  const before = fig.innerHTML;
  fig.querySelector('.zoom').click();
  assert($('#viewer').open);
  assert.equal($('#viewer img').src,fig.querySelector('img').src);
  $('[data-action=zoom]').click();
  assert($('#viewer').classList.contains('expanded'));
  $('[data-action=close]').click();
  assert(!$('#viewer').open);
  assert.equal(fig.innerHTML,before);
});

test('旧编号就地换成章节名，后退、前进和搜索仍定位到同一标题、段落或图片', async t => {
  const { $, w, doc, search } = reader(t,'#agent-testing-46',{width:1280});
  const heading = 'agent-testing/tla-plus-specs';
  const check = (id, old) => {
    assert.equal(w.location.hash,'#'+id);
    assert.equal($('.active .spotlight'),doc.getElementById(id));
    assert.equal($('.active .spotlight'),doc.getElementById('agent-testing-'+old).parentElement);
  };
  check(heading,46);
  assert.equal($('.spotlight .en').textContent,'TLA+ specs');
  assert.equal(w.history.length,1);
  $('.modes [data-mode=zh]').click();
  $('.active .toc a[href="#agent-testing/property-based-tests"]').click();
  check('agent-testing/property-based-tests',36);
  assert.equal(w.history.length,2);
  function travel(method) {
    return new Promise(resolve => {
      w.addEventListener('popstate',resolve,{once:true});
      w.history[method]();
    });
  }
  await travel('back');
  check(heading,46);
  await travel('forward');
  check('agent-testing/property-based-tests',36);
  $('.active .toc a[href="#agent-testing/tla-plus-specs"]').click();
  check(heading,46);
  for (const [query, id, number] of [
    ['TLA+ 规格说明',heading,46],
    ['queueing, and distributed protocols',heading+'/p-1',47],
    ['TLA+ 模型检验','agent-testing/tla-plus-model-checking',48],
  ]) {
    $('.reading-tools .back').click();
    const link = search(query).find(el=>el.dataset.entry==='agent-testing').querySelector('.entry-main');
    assert.equal(link.hash,'#'+id);
    link.click();
    check(id,number);
  }
});

test('宽屏固定目录随文章更新，切换小节不收起，没有分章的文章不占位', t => {
  const { $, all, w } = reader(t,'#code-review-62',{width:1280});
  const button=$('.masthead [data-action=chapters]');
  const toc=$('.active .toc');
  assert(!button.hidden && toc.open && !toc.hidden);
  assert($('html').classList.contains('has-rail'));
  assert.equal(button.getAttribute('aria-controls'),toc.id);
  assert.equal(button.getAttribute('aria-expanded'),'true');
  assert.deepEqual(all('.active .toc nav a').map(a=>a.hash),all('.active .body :is(h2,h3)').map(h=>'#'+h.id));
  const sub=$('.active .toc a.subheading[href="#code-review/merge-queue-and-rollouts"]');
  sub.click();
  assert.equal(w.location.hash,sub.hash);
  assert.equal($('.spotlight').id,'code-review/merge-queue-and-rollouts');
  assert(toc.open && !$('#outline').open);
  $('.active .toc [data-action=beginning]').click();
  assert.equal(w.location.hash,'#code-review');
  assert(toc.open);
  toc.querySelector('summary').click();
  assert(toc.hidden && !toc.open);
  assert(!$('html').classList.contains('has-rail'));
  assert.equal(button.getAttribute('aria-expanded'),'false');
  assert.equal(w.localStorage.getItem('yidu:railClosed'),'true');
  $('.active .neighbors a:last-child').click();
  assert.equal($('.active').id,'bigger-work');
  assert($('.active .toc').hidden);
  assert.equal(button.getAttribute('aria-controls'),$('.active .toc').id);
  button.click();
  assert($('.active .toc').open && !$('.active .toc').hidden);
  assert.equal(w.localStorage.getItem('yidu:railClosed'),'false');
  $('.reading-tools .back').click();
  assert(!$('html').classList.contains('has-rail'));
  $('.entry-main[href="#software-singularity"]').click();
  assert(!$('.active .toc'));
  assert(button.hidden && !button.hasAttribute('aria-controls'));
  assert(!$('html').classList.contains('has-rail'));
});

test('同一标题区分继续阅读和目录跳转，滚动后跨宽度重新排版保留段落与高亮',async t=>{
  const { $, all, w, doc }=reader(t,'',{width:1280,storage:{
    'yidu:last':'"code-review"',
    'yidu:positions':JSON.stringify({'code-review':{id:'code-review-62',percent:46,fraction:.5}})
  }});
  // jsdom has no layout engine. Use a controlled change in block height to
  // distinguish keeping a block and its fraction from keeping a pixel offset.
  const blocks=all('#code-review .body .unit');
  const height=()=>w.innerWidth<1024?180:100;
  const frame=()=>new Promise(resolve=>w.requestAnimationFrame(resolve));
  Object.defineProperty($('.masthead'),'offsetHeight',{value:64});
  Object.defineProperty(doc.documentElement,'scrollHeight',{get:()=>blocks.length*height()+500});
  w.scrollBy=(_,dy)=>{w.scrollY+=dy;};
  blocks.forEach((block,i)=>{
    block.getBoundingClientRect=()=>{
      const top=300+i*height()-w.scrollY;
      return {top,bottom:top+height(),height:height()};
    };
  });
  const current=()=>$('.active .toc [aria-current="location"]').hash;
  const target=$('[id="code-review/risk-based-approval"]');
  assert.equal($('#code-review-62').parentElement,target);
  const edge=64+22;
  assert.equal($('.resume a').hash,'#code-review/risk-based-approval');
  $('.resume a').click();
  await frame();
  assert.equal(target.getBoundingClientRect().top,edge-50);
  assert.equal(current(),'#code-review/risk-based-approval');
  $('.active .toc a[href="#code-review/risk-based-approval"]').click();
  await frame();
  assert.equal(target.getBoundingClientRect().top,edge);
  const paragraph=$('[id="code-review/merge-queue-and-rollouts/p-1"]');
  w.scrollBy(0,paragraph.getBoundingClientRect().top-edge+25);
  w.dispatchEvent(new w.Event('scroll'));
  await frame();
  assert.equal(current(),'#code-review/merge-queue-and-rollouts');
  assert.equal(w.location.hash,'#code-review/risk-based-approval');
  w.innerWidth=390;
  w.dispatchEvent(new w.Event('resize'));
  await frame();
  assert.equal(paragraph.getBoundingClientRect().top,edge-45);
  assert(!$('html').classList.contains('has-rail'));
  $('[data-action=chapters]').click();
  assert($('#outline').open);
  assert.equal($('#outline [aria-current]').hash,'#code-review/merge-queue-and-rollouts');
  w.innerWidth=1280;
  w.dispatchEvent(new w.Event('resize'));
  await frame();
  assert(!$('#outline').open && $('.active .toc').open);
  assert.equal(paragraph.getBoundingClientRect().top,edge-25);
  assert.equal(current(),'#code-review/merge-queue-and-rollouts');
});

test('窄屏顶部目录不受桌面收起偏好影响，只展示当前文章，点击章节后关闭并定位到对应标题', t => {
  const { $, all, w } = reader(t,'#mods',{storage:{'yidu:railClosed':'true'}});
  for (const slug of ['mods','code-review']) {
    if ($('.story.active').id !== slug) $('.story.active .neighbors a:last-child').click();
    assert.equal($('.story.active').id,slug);
    const button=$('.masthead [data-action=chapters]');
    assert(!button.hidden);
    assert.equal(button.getAttribute('aria-controls'),'outline');
    assert.equal(button.getAttribute('aria-haspopup'),'dialog');
    assert(!$('.active .toc').hidden && !$('.active .toc').open);
    button.click();
    assert($('#outline').open);
    const links = all('#outline nav a');
    const headings = all('.story.active .unit:is(h2,h3)');
    assert(links.length>1);
    assert.deepEqual(links.map(x=>x.hash),headings.map(x=>'#'+x.id));
    links.at(-2).click();
    assert(!$('#outline').open);
    assert.equal(w.location.hash,'#'+headings.at(-2).id);
    assert.equal($('.spotlight'),headings.at(-2));
  }
});

test('完整复制多段提示，保留省略号与换行，剪贴板不可用时选中译文供手动复制',async t=>{
  const { $, w } = reader(t,'#opus-5-6');
  const group = $('[id="opus-5-6/full-problem/p-11"]').closest('.prompt-set');
  const { loadCollection } = await import('../site/collection.mjs');
  const blocks = loadCollection().find(d=>d.slug==='opus-5-6').blocks.slice(44,49);
  assert.equal(group.querySelectorAll('.unit').length,5);
  let captured;
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{captured=text;}}});
  // The simulated clipboard runs in Node. Let the page handle that cross-realm
  // promise before observing the success or fallback UI.
  const settleClipboard = () => new Promise(resolve=>setImmediate(resolve));
  group.querySelector('[data-copy=en]').click();
  await settleClipboard();
  assert.equal(captured,blocks.map(b=>b.en).join('\n\n'));
  assert.equal($('#feedback').textContent,'已复制英文提示词');
  assert(!$('#manual-copy').open);
  w.navigator.clipboard.writeText=async()=>{throw new Error('No clipboard access');};
  group.querySelector('[data-copy=zh]').click();
  await settleClipboard();
  const field=$('#manual-copy textarea');
  assert($('#manual-copy').open);
  assert.equal(field.value,blocks.map(b=>b.zh||b.en).join('\n\n'));
  assert.equal(field.value.split('…').length,3);
  assert.equal(field.selectionStart,0);
  assert.equal(field.selectionEnd,field.value.length);
  $('#manual-copy [data-action=dismiss]').click();
  assert(!$('#manual-copy').open);
});
