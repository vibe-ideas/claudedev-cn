// Run with npm test. No website, account, or network connection is used.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM, VirtualConsole } = require('jsdom');
const index = resolve(__dirname,'../index.html');
const html = readFileSync(index,'utf8');

function reader(t, fragment = '', {storage, local = false} = {}) {
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => { errors.push(error.detail || error); });
  const dom = new JSDOM(html, {
    url:(local ? pathToFileURL(index).href : 'https://reader.invalid/') + fragment,
    runScripts:'dangerously', pretendToBeVisual:true, virtualConsole:console,
    beforeParse(win) {
      if (storage) for (const [k,v] of Object.entries(storage)) win.localStorage.setItem(k,v);
      // The DOM test verifies navigation and state. Browser layout is checked separately.
      win.matchMedia = () => ({matches:false});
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
    w.close();
    if (errors.length) throw new AggregateError(errors,errors.map(e=>e.stack || e).join('\n'));
  });
  function search(value) {
    const field = $('#query');
    field.value = value;
    field.dispatchEvent(new w.Event('input',{bubbles:true}));
    return all('.entry:not([hidden])');
  }
  return { w, doc, $, all, search };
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
    assert.equal(units.length,blocks.length);
    for (const [i,b] of blocks.entries()) {
      const el = units[i];
      if (b.en) assert.equal(el.querySelector('[lang=en]').textContent,b.en);
      if (b.zh) assert.equal(el.querySelector('.zh').firstChild.nodeValue,b.zh);
      if (b.links) {
        assert.deepEqual([...el.querySelectorAll('.en a,.literal a')].map(a=>[a.textContent,a.getAttribute('href')]),b.links,el.id);
      }
      if (b.file) {
        const img=el.querySelector('img');
        assert.equal(img.getAttribute('loading'),'lazy');
        if (b.rows?.length) {
          const path=b.file.replace('assets/','assets/bilingual/').replace(/\.\w+$/,'.png');
          assert.equal(img.getAttribute('src'),path,el.id);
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

test('123 张图均可独立切换与保存，图片宽高和文件名对应，723 组双语文字保留',async t=>{
  const { $, all } = reader(t);
  const { loadCollection, root }=await import('../site/collection.mjs');
  const names=new Set();
  for (const d of loadCollection()) {
    $('a.entry-main[href="#'+d.slug+'"]').click();
    for (const [i,b] of d.blocks.entries()) {
      if (b.type!=='figure' || !b.rows?.length) continue;
      const id=d.slug+'-'+(i+1);
      const fig=$('#'+id);
      assert.equal(fig.querySelectorAll('img').length,1,id);
      const img=fig.querySelector('img');
      const link=fig.querySelector('a.save-image');
      assert.equal(link.href,img.src,id);
      const filename=link.download;
      assert(filename.startsWith(d.slug+'-') && filename.endsWith('-zh-en.png'),id);
      assert(!names.has(filename),filename);
      names.add(filename);
      const png=readFileSync(resolve(root,link.getAttribute('href')));
      assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      const dims=[png.readUInt32BE(16),png.readUInt32BE(20)];
      assert(dims[0]>=1600 && dims[1]>0);
      assert.deepEqual([img.width,img.height],dims,id);
      for(const version of ['original','bilingual']) {
        fig.querySelector('[data-image='+version+']').click();
        const selected=fig.querySelectorAll('[data-image][aria-pressed=true]');
        assert.equal(selected.length,1);
        assert.equal(selected[0].dataset.image,version);
        assert.equal(img.getAttribute('src'),version==='original'?b.file:link.getAttribute('href'),id);
        assert.deepEqual([img.width,img.height],version==='original'?[b.width,b.height]:dims,id);
        assert.equal(link.download,filename);
      }
    }
    $('.reading-tools .back').click();
  }
  assert.equal(names.size,123);
  assert.equal(all('figure .save-image').length,123);
  assert.equal(all('figure.figure .translation dd').length,723);
  assert.equal(all('figure.video .figure-tools').length,0);
});

test('英文模式自动选择原图，手动切图只影响当前插图，放大对照不改变正文',t=>{
  const { $, all }=reader(t,'#agent-testing-3',{storage:{'yidu:mode':'"en"'}});
  const fig=$('#agent-testing-3');
  const src=()=>fig.querySelector('img').getAttribute('src');
  const original='assets/agent-testing/figure-02.jpg';
  const plate='assets/bilingual/agent-testing/figure-02.png';
  assert.equal(src(),original);
  assert.equal(all('.story:not(.active) .figure:has(.figure-tools) .zoom img[src]').length,0);
  assert.equal(all('.active .figure [data-image=original][aria-pressed=true]').length,9);
  fig.querySelector('[data-image=bilingual]').click();
  assert.equal(src(),plate);
  assert.equal(all('.active .figure [data-image=original][aria-pressed=true]').length,8);
  $('[data-action=larger]').click();
  assert.equal(src(),plate);
  const before=fig.innerHTML;
  fig.querySelector('.open-image').click();
  assert($('#viewer').open);
  assert(!$('#viewer .open-image'));
  assert($('#viewer').classList.contains('plate-view'));
  $('#viewer [data-image=original]').click();
  assert(!$('#viewer').classList.contains('plate-view'));
  assert.equal($('#viewer img').getAttribute('src'),original);
  assert.equal($('#viewer .save-image').getAttribute('href'),plate);
  assert.equal($('#viewer .save-image').download,fig.querySelector('.save-image').download);
  $('#viewer [data-action=close]').click();
  assert.equal(fig.innerHTML,before);
  $('.modes [data-mode=zh]').click();
  assert.equal(all('.active .figure [data-image=bilingual][aria-pressed=true]').length,9);
  $('.modes [data-mode=en]').click();
  assert.equal(src(),original);
  $('.modes [data-mode=both]').click();
  assert.equal(src(),plate);
});

test('双击本地目录中的网页，保存入口直接展示双语 PNG，关闭后仍在原图位置',t=>{
  const { $,w }=reader(t,'#bigger-work-4',{local:true});
  const fig=$('#bigger-work-4');
  fig.querySelector('[data-image=original]').click();
  const original=fig.querySelector('img').src;
  const link=fig.querySelector('.save-image');
  const click=new w.MouseEvent('click',{bubbles:true,cancelable:true});
  link.dispatchEvent(click);
  assert(click.defaultPrevented);
  assert($('#viewer').open && !$('#viewer .save-tip').hidden);
  assert.equal($('#viewer img').src,link.href);
  assert.notEqual(original,link.href);
  $('#viewer [data-image=original]').click();
  assert($('#viewer .save-tip').hidden);
  assert.equal($('#viewer img').src,original);
  $('#viewer .save-image').click();
  assert.equal($('#viewer img').src,link.href);
  $('#viewer [data-action=close]').click();
  assert.equal(w.location.hash,'#bigger-work-4');
  assert.equal(fig.querySelector('img').src,original);
});

test('修改图片译文后，构建拒绝继续使用过期的成图，并给出按文章更新的命令',async()=>{
  const { loadCollection }=await import('../site/collection.mjs');
  const { attachPlates }=await import('../site/figures.mjs');
  const doc=loadCollection().find(d=>d.slug==='bigger-work');
  const fig=doc.blocks[3];
  attachPlates([doc]);
  assert.equal(fig.plate.file,'assets/bilingual/bigger-work/figure-02.png');
  fig.rows[1][1]+='改动';
  assert.throws(()=>attachPlates([doc]),/bigger-work\/figure-02.jpg.*npm run figures -- bigger-work/);
});

test('32 张封面只在点击后打开外站，阅读页不带播放器或视频预加载',t=>{
  const { $, all } = reader(t,'#claude-code-today',{local:true});
  assert.equal(all('video,audio,source,track,iframe,embed,object,[data-seek],link[rel=preload],link[rel=prefetch]').length,0);
  assert($('meta[http-equiv="Content-Security-Policy"]').content.includes("media-src 'none'"));
  assert.equal(all('.unit.video a.online-video').length,32);
  assert.equal(all('.unit.video a.online-video[href^="https://x.com/"]').length,12);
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

test('直接以 file URL 打开，禁用存储时仍能导航、查找和切换语言',async t=>{
  const { $, w, search } = reader(t,'',{local:true});
  assert.equal(w.location.protocol,'file:');
  assert.throws(()=>w.localStorage, /Storage is disabled/);
  const { loadCollection }=await import('../site/collection.mjs');
  const newest=loadCollection().at(-1);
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

test('新文的章节、原文和图译可定位，旧文章收藏仍有效', t=>{
  const { $, all, search }=reader(t,'#bigger-work',{storage:{'yidu:saved':'["opus-5-6"]'}});
  assert.equal($('.active .source').href,'https://x.com/addyosmani/article/2136723307953262903');
  assert.equal($('.active h1 .zh').textContent,'如何把更大的任务交给 Claude Code');
  assert.equal(all('.active .toc nav a').length,13);
  assert.equal(all('.active figure .translation').length,27);
  assert.equal(all('.active figure .translation dd').length,290);
  assert.equal(all('.active .body .unit').length,135);
  assert.equal(all('.active .body .en a').length,27);
  assert.equal($('.active .body .unit:last-child img').getAttribute('src'),'assets/bilingual/bigger-work/figure-27.png');
  assert.equal($('.active .body .unit:last-child [data-image=original]').dataset.original,'assets/bigger-work/figure-27.png');
  const goal = $('#bigger-work-31 .en a');
  assert.equal(goal.textContent,'/goal,');
  assert.equal(goal.querySelector('strong').textContent,'/goal');
  assert.equal(goal.href,'https://code.claude.com/docs/en/goal');
  $('.active a.local-version[href="#opus-5-6"]').click();
  assert.equal($('.active').id,'opus-5-6');
  assert.equal($('[data-save=current]').getAttribute('aria-pressed'),'true');
  $('.reading-tools .back').click();
  const hit=search('最小失败用例').find(r=>r.dataset.entry==='bigger-work');
  hit.querySelector('.entry-main').click();
  assert.equal($('.active .spotlight').id,'bigger-work-8');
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
    const id=group.querySelector('.unit').id;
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

test('从图片预览可以返回，正文与图译不被改写',t=>{
  const { $ } = reader(t,'#software-singularity');
  const fig = $('.story.active figure');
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

test('长文的浮动目录只展示当前文章，点击章节后关闭并定位到对应标题', t => {
  const { $, all, w } = reader(t,'#mods');
  for (const slug of ['mods','code-review']) {
    if ($('.story.active').id !== slug) $('.story.active .neighbors a:last-child').click();
    assert.equal($('.story.active').id,slug);
    $('[data-action=chapters]').click();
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
  const group = $('#opus-5-6-45').closest('.prompt-set');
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
