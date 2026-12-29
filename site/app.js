(() => {
  'use strict';
  const $ = (s, node = document) => node.querySelector(s);
  const $$ = (s, node = document) => Array.from(node.querySelectorAll(s));
  const root = document.documentElement;
  const viewer = $('#viewer');
  const input = $('#query');
  const order = $('#sort-order');
  const typography = $('#type-panel');
  const topButton = $('[data-action="top"]');
  const chaptersButton = $('[data-action="chapters"]');
  const outline = $('#outline');
  const wideReader = matchMedia('(min-width: 1024px)');
  const manual = $('#manual-copy');
  const bar = $('.masthead');
  const entries = $$('.entry');
  const stories = new Map($$('.story').map(el => [el.id, el]));
  const title = document.title;
  const store = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem('yidu:' + key)) ?? fallback; }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('yidu:' + key, JSON.stringify(value)); return true; }
      catch { return false; }
    }
  };

  if (!root.dataset.theme) root.dataset.theme = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
  const saved = new Set(store.get('saved', []));
  const positions = store.get('positions', {});
  function resolveTarget(id) {
    const el = document.getElementById(id);
    return el?.classList.contains('legacy-anchor') ? el.parentElement : el;
  }
  // Normalize old positions in memory without losing the within-block offset,
  // progress, or expanded transcript state. Save only on the next normal read.
  for (const [slug, pos] of Object.entries(positions)) {
    const unit = pos?.id && resolveTarget(pos.id);
    if (unit && stories.get(slug)?.contains(unit)) pos.id = unit.id;
  }
  let last = store.get('last','');
  let size = store.get('size', 19);
  let mode = store.get('mode', 'both');
  let railClosed = store.get('railClosed',false) === true;
  let chapters = null;
  let units = [], viewportAnchor = null, viewportWidth = innerWidth;
  let wasWide = wideReader.matches;
  let current = null, filter = '', savedOnly = false;
  let frame = 0, notifyTimer, positionTimer, flashTimer, previousPrint;
  let loading = false;
  let directoryScroll = 0;
  const headerGap = () => bar.offsetHeight + 22;
  const articleTitle = s => ($('h1 .zh', s) || $('h1', s)).textContent;
  const clamp = (n,min,max) => Math.max(min, Math.min(max,n));
  const normalize = s => s.toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim();
  const say = text => {
    clearTimeout(notifyTimer);
    const output = viewer.open ? $('.viewer-status',viewer) : $('#feedback');
    $('#feedback').textContent = $('.viewer-status',viewer).textContent = '';
    output.textContent = text;
    notifyTimer = setTimeout(() => output.textContent = '', 2000);
  };

  function updateSaved() {
    for (const b of $$('[data-save]')) {
      const slug = b.dataset.save === 'current' ? current?.id : b.dataset.save;
      const on = saved.has(slug);
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? '取消收藏' : '收藏文章';
      b.setAttribute('aria-label', b.title + (slug ? ' · ' + articleTitle(stories.get(slug)) : ''));
    }
    $('.saved').setAttribute('aria-pressed', String(savedOnly));
  }

  // The index is built from the same DOM used for reading, including figure transcripts.
  const matchesById = new Map();
  const searchable = entries.map(entry => {
    const story = stories.get(entry.dataset.entry);
    const date = $('time',entry);
    const fragments = [$('.entry-text',entry),$('.author',entry),date,$('.kind',entry),
      ...$$('.body .unit .en, .body .unit .zh, .body .literal, .body dt, .body dd, .body .translation summary',story),
      ...$$('.illustration .ink > [lang], .illustration .ink.keep',story)];
    return {entry, story, date:date.dateTime, rows:fragments.map(el => {
      const text = ($('.linknotes',el) ? el.firstChild.nodeValue : el.textContent).replace(/\s+/g,' ').trim();
      return {el, id:el.closest('.unit')?.id, text, norm:normalize(text)};
    })};
  });
  function setNeighbor(link, item) {
    link.hidden = !item;
    if (item) link.setAttribute('href', '#' + item.story.id);
    else link.removeAttribute('href');
    $('span',link).textContent = item ? articleTitle(item.story) : '';
  }
  function sortDirectory() {
    // Sort a copy of the collection so equal publication dates keep their original order.
    const direction = order.value === 'newest' ? -1 : 1;
    const sorted = order.value === 'collection' ? searchable :
      searchable.slice().sort((a,b) => direction * a.date.localeCompare(b.date));
    $('.entries').replaceChildren(...sorted.map(item => item.entry));
    for (const [i, {story}] of sorted.entries()) {
      const nav = $('.neighbors', story);
      setNeighbor(nav.firstElementChild, sorted[i-1]);
      setNeighbor(nav.lastElementChild, sorted[i+1]);
    }
  }
  function showSnippet(node, row, query) {
    const hit = Math.max(0, row.norm.indexOf(query));
    const from = Math.max(0, hit-30), to = hit+query.length+65;
    const mark = document.createElement('mark');
    mark.textContent = row.text.slice(hit, hit+query.length);
    node.replaceChildren((from ? '…' : '') + row.text.slice(from,hit), mark,
      row.text.slice(hit+query.length,to) + (to < row.text.length ? '…' : ''));
  }
  function filterEntries() {
    let count = 0;
    matchesById.clear();
    const query = normalize(input.value);
    for (const {entry,story,rows} of searchable) {
      const row = query ? rows.find(r => r.norm.includes(query)) : null;
      const matches = (!filter || entry.dataset.kind === filter) && (!savedOnly || saved.has(story.id)) && (!query || !!row);
      entry.hidden = !matches;
      if (!matches) continue;
      count++;
      const snippet = $('.snippet',entry);
      const link = $('.entry-main',entry);
      link.setAttribute('href', '#' + (row?.id || story.id));
      snippet.hidden = !row?.id;
      if (row?.id) {
        showSnippet(snippet,row,query);
        matchesById.set(row.id,row.el);
      }
    }
    for (const b of $$('[data-filter]')) b.setAttribute('aria-pressed', String(!savedOnly && b.dataset.filter === filter));
    $('.saved').setAttribute('aria-pressed',String(savedOnly));
    $('#count').textContent = (savedOnly ? '已收藏 · ' : '') + count + ' 篇';
    $('#empty').hidden = count > 0;
    if (!count) $('#empty p').textContent = savedOnly && !saved.size ? '还没有收藏。点击文章旁的书签即可收藏。' : '没有找到匹配的文章。';
  }

  function updateHistory() {
    const resume = $('.resume');
    const pos = positions[last];
    resume.hidden = !stories.has(last) || !pos || pos.percent >= 100 || !pos.id;
    if (!resume.hidden) {
      $('a',resume).setAttribute('href', '#' + pos.id);
      $('b',resume).textContent = articleTitle(stories.get(last));
      $('small',resume).textContent = pos.percent + '%';
    }
    for (const entry of entries) {
      const status = $('.read-state',entry);
      const p = positions[entry.dataset.entry];
      status.hidden = !p?.percent;
      status.textContent = p?.percent === 100 ? '已读' : (p?.percent || 0) + '%';
    }
  }

  function anchor() {
    if (!current || window.scrollY < 15) return null;
    const gap = headerGap();
    // While reading the title, preserve the scroll offset as-is. Anchoring
    // to the first paragraph here would jump past the entire header.
    if ($('.body',current).getBoundingClientRect().top > gap) return null;
    // The blocks are in reading order. Only measure a few as we scroll.
    let lo = 0, hi = units.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (units[mid].getBoundingClientRect().bottom <= gap) lo = mid + 1;
      else hi = mid;
    }
    const unit = units[lo];
    if (!unit) return null;
    const rect = unit.getBoundingClientRect();
    return { id:unit.id, fraction:clamp((gap-rect.top)/Math.max(rect.height,1),0,1), before:Math.max(0,rect.top-gap),
      expanded:!!$('.translation[open]',unit) };
  }
  function place(pos) {
    const el = pos && document.getElementById(pos.id);
    if (!el || !current?.contains(el)) { window.scrollTo(0,0); return; }
    const details = $('.translation', el);
    if (pos.expanded && details) details.open = true;
    const rect = el.getBoundingClientRect();
    window.scrollBy(0, rect.top - headerGap() + (pos.fraction || 0) * rect.height - (pos.before || 0));
  }
  function progress() {
    if (!current) return 0;
    const end = $('.body', current).getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    return clamp(window.scrollY / Math.max(end,1),0,1);
  }
  function record() {
    clearTimeout(positionTimer);
    if (!current || loading || previousPrint) return;
    const pct = progress();
    if (!pct && !window.scrollY) return;
    const pos = anchor();
    if (!pos && pct < 1) return;
    const percent = pct >= .999 ? 100 : clamp(Math.round(pct*100),1,99);
    if (percent < 100 && window.scrollY < 40) return;
    last = current.id;
    positions[last] = {...pos,percent};
    store.set('positions',positions);
    store.set('last',last);
  }
  function onScroll() {
    if (frame || loading) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (viewportWidth === innerWidth) viewportAnchor = anchor();
      $('#progress').style.transform = 'scaleX(' + progress() + ')';
      topButton.hidden = !current || window.scrollY < 600;
      if (chapters?.toc.open) markChapter();
      if (current) {
        clearTimeout(positionTimer);
        positionTimer = setTimeout(record, 200);
      }
    });
  }
  function typographySettings(shouldRestore = true) {
    const pos = shouldRestore && anchor();
    if (!['en','zh','both'].includes(mode)) mode = 'both';
    root.dataset.mode = mode;
    if (current) syncFigures(current);
    for (const el of $$('.modes button')) el.setAttribute('aria-pressed',String(el.dataset.mode === mode));
    size = Number.isFinite(size) ? clamp(size,16,26) : 19;
    root.style.setProperty('--size',size+'px');
    $('#size').textContent = size;
    $('[data-action=smaller]').disabled = size === 16;
    $('[data-action=larger]').disabled = size === 26;
    if (pos) place(pos);
    if (chapters) chapters.reveal = true;
    onScroll();
  }
  function panel(open) {
    typography.hidden = !open;
    $('[data-action=typography]').setAttribute('aria-expanded',String(open));
  }
  function flash(el, row) {
    clearTimeout(flashTimer);
    $('.spotlight')?.classList.remove('spotlight');
    $('.hit-line')?.classList.remove('hit-line');
    el.classList.add('spotlight');
    row?.classList.add('hit-line');
    flashTimer = setTimeout(() => {
      el.classList.remove('spotlight');
      row?.classList.remove('hit-line');
    }, 2600);
  }
  function route({resume=false} = {}) {
    const key = location.hash.slice(1);
    const target = resolveTarget(key);
    if (target && target.id !== key) changeHash('#' + target.id,true);
    const next = target?.closest('.story') || null;
    const previous = current;
    panel(false);
    if (previous && previous !== next) {
      record();
      previous.classList.remove('active');
    }
    if (!previous && next) directoryScroll = window.scrollY;
    loading = true;
    current = next;
    root.classList.toggle('reading', !!next);
    for (const modal of $$('dialog[open]')) modal.close();
    if (previous !== next) {
      units = next ? $$('.body .unit',next) : [];
      bindChapters();
    }
    updateSaved();
    if (!next) {
      document.title = title;
      updateHistory();
      filterEntries();
      if (key === 'library') $('#library').scrollIntoView();
      else if (key === 'home' || !previous) window.scrollTo(0,0);
      else window.scrollTo(0,directoryScroll);
    } else {
      syncFigures(next);
      next.classList.add('active');
      document.title = articleTitle(next) + ' · Claude 译读';
      next.focus({preventScroll:true});
      if (target !== next) {
        // A chapter link and "continue reading" can share a hash. Only the
        // latter should restore a fractional offset inside the heading.
        const savedPosition = resume && positions[next.id]?.id === target.id ? positions[next.id] : null;
        const match = savedPosition ? null : matchesById.get(target.id);
        const details = match?.closest('.translation');
        if (details) details.open = true;
        if (match?.lang && mode !== 'both' && !match.lang.startsWith(mode)) {
          mode = 'both'; typographySettings(false);
        }
        const ink = match?.closest('.ink');
        if (ink) {
          selectImage(target, 'text');
          // The line may be inside a horizontally scrollable chart or table.
          ink.scrollIntoView({block:'nearest',inline:'center'});
        }
        const row = ink || (details && (match.closest('dl > div') || match));
        if (row) window.scrollBy(0, row.getBoundingClientRect().top - headerGap());
        else place(savedPosition || {id:target.id});
        if (!savedPosition) flash(target,row);
      } else {
        const pos = positions[next.id];
        if (pos?.id && pos.percent < 100) place(pos);
        else window.scrollTo(0,0);
      }
    }
    viewportAnchor = anchor();
    loading = false;
    onScroll();
  }

  // Article and modal keep separate choices. The reading surface is never a
  // button, so selecting or copying a sentence cannot trigger zoom.
  function selectImage(container, version) {
    const original = version === 'original';
    const layout = $('.illustration',container);
    const img = $('img',container);
    for (const el of $$('[data-image]', container)) {
      el.setAttribute('aria-pressed', String(el.dataset.image === version));
    }
    layout.hidden = original;
    ($('.zoom',container) || img).hidden = !original;
    if (original && !img.hasAttribute('src')) img.src = $('[data-original]',container).dataset.original;
    if (container === viewer) resetZoom();
  }
  function syncFigures(story) {
    if (story.dataset.imageMode === mode) return;
    story.dataset.imageMode = mode;
    for (const el of $$('.illustration',story)) {
      const fig = el.closest('figure');
      selectImage(fig,'text');
    }
  }
  function setZoom(expanded) {
    viewer.classList.toggle('expanded',expanded);
    const typography = viewer.classList.contains('text-view');
    $('[data-action=zoom]').textContent = expanded
      ? (typography?'适应宽度':'适应窗口')
      : (typography?'放大阅读':'原始尺寸');
  }
  function resetZoom() {
    viewer.classList.toggle('text-view',!!$('.illustration:not([hidden])',viewer));
    setZoom(false);
    $('.stage',viewer).scrollTo(0,0);
  }
  function toggleZoom(event) {
    const stage = $('.stage',viewer);
    const item = $('.illustration:not([hidden])',stage) || $('img',stage);
    const before = item.getBoundingClientRect();
    const point = event?.target === item;
    const top = stage.getBoundingClientRect().top;
    const x = point ? (event.clientX-before.left)/before.width : 0;
    const y = point ? (event.clientY-before.top)/before.height : stage.scrollTop/Math.max(1,before.height);
    setZoom(!viewer.classList.contains('expanded'));
    stage.scrollTo(point ? item.offsetWidth*x-event.clientX : 0,
      item.offsetHeight*y-(point ? event.clientY-top : 0));
  }
  function showFigure(button) {
    const fig = button.closest('figure');
    const options = $('.figure-tools',fig)?.cloneNode(true);
    options?.querySelector('.open-image')?.remove();
    const layout = $('.illustration',fig)?.cloneNode(true);
    const img = $('.zoom img',fig).cloneNode();
    img.hidden = !!layout && !layout.hidden;
    img.loading = 'eager';
    img.removeAttribute('width');
    img.removeAttribute('height');
    $('.viewer-options',viewer).replaceChildren(...(options?[options]:[]));
    $('.stage',viewer).replaceChildren(...(layout?[layout,img]:[img]));
    $('.viewer-title',viewer).textContent = img.alt;
    viewer.showModal();
    resetZoom();
  }

  // Use explicit language tags, not innerText, so the result does not depend
  // on wrapping, CSS visibility, or the presence of the original-image tab.
  function figureText(layout) {
    const words = (node,glue) => {
      if (node.classList.contains('keep')) return node.textContent;
      return Array.from(node.children)
        .filter(el => mode === 'both' || el.lang.startsWith(mode))
        .map(el=>el.textContent).join(glue);
    };
    const cell = el => $$('.ink',el).map(item=>words(item,' / ')).join(' ').replace(/\s+/g,' ').trim();
    const lines = [];
    for (const el of $$('tr,.ink',layout)) {
      if (el.tagName === 'TR') lines.push(Array.from(el.cells,cell).join('\t'));
      else if (!el.closest('tr')) lines.push(words(el,'\n'));
    }
    return lines.filter(Boolean).join('\n');
  }
  async function exportFigure(button) {
    const fig = button.closest('figure,dialog');
    const layout = $('.illustration',fig);
    button.disabled = true;
    try {
      const blob = await renderFigurePng(layout,$('#illustration-styles').textContent);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = button.dataset.filename;
      link.href = url;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      say('已生成双语 PNG');
    } catch {
      say('此浏览器无法导出 PNG，可复制文字或打印为 PDF');
    } finally {
      button.disabled = false;
    }
  }
  // Keep the article's own outline as the source for both layouts. A long
  // list scrolls independently, so following a heading never moves the page.
  function bindChapters() {
    chapters?.active?.removeAttribute('aria-current');
    const toc = current && $('details.toc',current);
    const nav = toc && $('nav',toc);
    chapters = toc && {toc,nav,links:$$('a',nav),start:$('[data-action=beginning]',nav)};
    if (chapters) {
      chapters.targets = chapters.links.map(link => document.getElementById(link.hash.slice(1)));
      nav.scrollTop = 0;
    }
    chaptersButton.hidden = !chapters;
    layoutChapters();
  }

  function layoutChapters() {
    const pinned = !!chapters && wideReader.matches && !railClosed;
    root.classList.toggle('has-rail',pinned);
    if (!chapters) {
      chaptersButton.removeAttribute('aria-controls');
      chaptersButton.removeAttribute('aria-expanded');
      chaptersButton.removeAttribute('aria-haspopup');
      return;
    }
    const {toc} = chapters;
    if (outline.open) outline.close();
    toc.hidden = wideReader.matches && railClosed;
    toc.open = pinned;
    chapters.reveal = true;
    const label = wideReader.matches ? (pinned ? '收起本文目录' : '展开本文目录') : '本文目录';
    $('summary',toc).title = pinned ? '收起侧栏' : '本文目录';
    chaptersButton.title = label;
    chaptersButton.setAttribute('aria-label',label);
    chaptersButton.setAttribute('aria-controls',wideReader.matches ? toc.id : outline.id);
    if (wideReader.matches) {
      chaptersButton.setAttribute('aria-expanded',String(pinned));
      chaptersButton.removeAttribute('aria-haspopup');
    } else {
      chaptersButton.removeAttribute('aria-expanded');
      chaptersButton.setAttribute('aria-haspopup','dialog');
    }
  }

  function revealChapter(nav,item) {
    const top = item.offsetTop, bottom = top + item.offsetHeight;
    if (top < nav.scrollTop || bottom > nav.scrollTop + nav.clientHeight) {
      nav.scrollTop = top - (nav.clientHeight - item.offsetHeight) / 2;
    }
  }

  function markChapter() {
    const {nav,targets,links,start,active} = chapters;
    const line = headerGap() + 5;
    const atEnd = window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    const index = atEnd ? targets.length - 1 : targets.findLastIndex(h => h.getBoundingClientRect().top <= line);
    const item = links[index] || start;
    if (item !== active) {
      active?.removeAttribute('aria-current');
      item.setAttribute('aria-current','location');
      chapters.active = item;
    }
    if (root.classList.contains('has-rail') && (chapters.reveal || item !== active)) {
      revealChapter(nav,item);
      chapters.reveal = false;
    }
  }

  function showChapters() {
    if (!chapters) return;
    if (wideReader.matches) {
      const pos = anchor();
      railClosed = !railClosed;
      store.set('railClosed',railClosed);
      layoutChapters();
      if (pos) place(pos);
      chaptersButton.focus({preventScroll:true});
      onScroll();
      return;
    }
    markChapter();
    const list = chapters.nav.cloneNode(true);
    $('nav',outline).replaceWith(list);
    outline.showModal();
    revealChapter(list,$('[aria-current]',list));
  }
  function copyPrompt(button) {
    const lang = button.dataset.copy;
    const selector = lang === 'literal' ? '.literal' : '.'+lang+',.literal';
    const text = $$('.unit',button.closest('.prompt-set')).map(el => {
      const part = $(selector,el).cloneNode(true);
      $('.linknotes',part)?.remove();
      return part.textContent;
    }).join('\n\n');
    return copyText(text, {en:'已复制英文提示词', zh:'已复制中文提示词', literal:'已复制原文'}[lang]);
  }
  async function copyText(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      say(message);
    } catch {
      const field = $('textarea',manual);
      field.value = text;
      manual.showModal();
      field.focus();
      field.select();
    }
  }
  function resetDirectory() {
    savedOnly = false;
    filter = '';
    input.value = '';
    filterEntries();
  }
  function changeHash(hash, replace = false) {
    if (hash === location.hash) return;
    try {
      if (replace) history.replaceState(null,'',hash);
      else history.pushState(null,'',hash);
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
      // Some file viewers permit same-document fragments but restrict the History API.
      if (replace) location.replace(hash);
      else location.hash = hash;
    }
  }
  function go(hash, options) {
    changeHash(hash);
    route(options);
  }

  document.addEventListener('click',e => {
    if (!e.target.closest('.type-tools')) panel(false);
    if (e.target === outline || e.target === manual) { e.target.close(); return; }
    if (e.target.closest('.has-rail .toc summary')) {
      e.preventDefault();
      showChapters();
      return;
    }
    if (e.target.closest('#viewer .stage img')) { toggleZoom(e); return; }
    if (e.target === $('.stage',viewer)) { viewer.close(); return; }
    const a = e.target.closest('a[href^="#"]');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (a.classList.contains('brand') || a.classList.contains('navlink')) resetDirectory();
      if (a.closest('details.toc') && !wideReader.matches) chapters.toc.open = false;
      if (a.closest('#outline')) outline.close();
      go(a.hash,{resume:!!a.closest('.resume')});
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-copy')) copyPrompt(b);
    else if (b.matches('.copy-figure')) {
      copyText(figureText($('.illustration',b.closest('figure,dialog'))),'已复制图中文字');
    } else if (b.matches('.copy-code')) {
      copyText($('code',b.closest('.ink-snippet')).textContent,'已复制代码');
    } else if (b.matches('.save-image')) exportFigure(b);
    else if (b.hasAttribute('data-image')) selectImage(b.closest('figure,dialog'),b.dataset.image);
    else if (b.matches('.zoom,.open-image')) showFigure(b);
    else if (b.hasAttribute('data-save')) {
      const slug = b.dataset.save === 'current' ? current.id : b.dataset.save;
      if (saved.has(slug)) saved.delete(slug); else saved.add(slug);
      const ok = store.set('saved',Array.from(saved));
      updateSaved();
      filterEntries();
      say(ok ? (saved.has(slug) ? '已加入收藏' : '已取消收藏') : '浏览器存储不可用，收藏仅本次有效');
    } else if (b.hasAttribute('data-filter')) {
      filter = b.dataset.filter;
      savedOnly = false;
      filterEntries();
    } else if (b.hasAttribute('data-mode')) {
      mode = b.dataset.mode;
      store.set('mode',mode);
      typographySettings();
    } else {
      switch (b.dataset.action) {
        case 'theme':
          root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
          try { localStorage.setItem('yidu:theme',root.dataset.theme); } catch {}
          break;
        case 'typography': panel(typography.hidden); break;
        case 'chapters': showChapters(); break;
        case 'dismiss': b.closest('dialog').close(); break;
        case 'smaller': case 'larger':
          size += b.dataset.action === 'larger' ? 1 : -1;
          typographySettings();
          store.set('size',size);
          break;
        case 'print': panel(false); window.print(); break;
        case 'saved':
          savedOnly = !savedOnly; filter = ''; input.value = '';
          filterEntries();
          $('#library').scrollIntoView();
          break;
        case 'clear': resetDirectory(); break;
        case 'beginning':
        case 'top':
          if (outline.open) outline.close();
          if (!wideReader.matches && chapters) chapters.toc.open = false;
          changeHash('#' + current.id,true);
          window.scrollTo(0,0);
          onScroll();
          break;
        case 'close': viewer.close(); break;
        case 'zoom': toggleZoom(); break;
      }
    }
  });

  document.addEventListener('keydown',e => {
    if ($('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      panel(false);
      if (e.target === input) { input.value = ''; filterEntries(); input.blur(); }
    } else if (e.key === '/' && e.target !== input) {
      e.preventDefault();
      if (current) go('#library');
      $('#library').scrollIntoView();
      input.focus({preventScroll:true});
      input.select();
    } else if (e.key === 'Enter' && e.target === input && !e.isComposing) {
      $('.entry:not([hidden]) .entry-main')?.click();
    }
  });
  input.addEventListener('input', filterEntries);
  order.addEventListener('change', () => {
    sortDirectory();
    store.set('sortOrder', order.value);
  });
  viewer.addEventListener('close', () => {
    if(viewer.open)return;
    $('.stage',viewer).replaceChildren();
    $('.viewer-status',viewer).textContent = '';
    $('.viewer-options',viewer).replaceChildren();
  });
  document.addEventListener('toggle', onScroll, true);
  window.addEventListener('beforeprint', () => {
    if (!current || previousPrint) return;
    previousPrint = $$('.translation:not([open])', current);
    previousPrint.forEach(el => el.open = true);
    $$('img',current).forEach(img => img.loading = 'eager');
  });
  window.addEventListener('afterprint', () => {
    previousPrint?.forEach(el => el.open = false);
    previousPrint = null;
  });
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize',() => {
    // A resize event sees the new line wrapping. Restore the block that
    // was at the top *before* reflow, including when changing layouts.
    if (viewportWidth !== innerWidth) {
      viewportWidth = innerWidth;
      if (wasWide !== wideReader.matches) {
        wasWide = wideReader.matches;
        layoutChapters();
      }
      if (viewportAnchor) place(viewportAnchor);
    }
    if (chapters) chapters.reveal = true;
    onScroll();
  });
  window.addEventListener('pagehide', record);
  document.addEventListener('visibilitychange', () => { if (document.hidden) record(); });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('popstate',route);
  const savedOrder = store.get('sortOrder', 'collection');
  if (savedOrder === 'newest' || savedOrder === 'oldest') {
    order.value = savedOrder;
    sortDirectory();
  }
  typographySettings(false);
  route();
})();
