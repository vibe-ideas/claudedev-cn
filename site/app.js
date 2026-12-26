(() => {
  'use strict';
  const $ = (s, node = document) => node.querySelector(s);
  const $$ = (s, node = document) => Array.from(node.querySelectorAll(s));
  const root = document.documentElement;
  const viewer = $('#viewer');
  const input = $('#query');
  const typography = $('#type-panel');
  const topButton = $('[data-action="top"]');
  const chaptersButton = $('[data-action="chapters"]');
  const outline = $('#outline');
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
  let last = store.get('last','');
  let size = store.get('size', 19);
  let mode = store.get('mode', 'both');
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
    $('#feedback').textContent = text;
    notifyTimer = setTimeout(() => $('#feedback').textContent = '', 1800);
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
    const fragments = [$('.entry-text',entry),$('.author',entry),$('time', entry),$('.kind',entry),
      ...$$('.body .unit .en, .body .unit .zh, .body .literal, .body dt, .body dd, .body .translation summary',story)];
    return {entry, story, rows:fragments.map(el => {
      const text = ($('.linknotes',el) ? el.firstChild.nodeValue : el.textContent).replace(/\s+/g,' ').trim();
      return {el, id:el.closest('.unit')?.id, text, norm:normalize(text)};
    })};
  });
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
    const unit = $$('.unit',current).find(u => u.getBoundingClientRect().bottom > gap);
    if (!unit) return null;
    const rect = unit.getBoundingClientRect();
    return { id:unit.id, fraction:clamp((gap-rect.top)/Math.max(rect.height,1),0,1),
      expanded:!!$('.translation[open]',unit) };
  }
  function place(pos) {
    const el = pos && document.getElementById(pos.id);
    if (!el || !current?.contains(el)) { window.scrollTo(0,0); return; }
    const details = $('.translation', el);
    if (pos.expanded && details) details.open = true;
    const rect = el.getBoundingClientRect();
    window.scrollBy(0, rect.top - headerGap() + (pos.fraction || 0) * rect.height);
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
      $('#progress').style.transform = 'scaleX(' + progress() + ')';
      topButton.hidden = !current || window.scrollY < 600;
      chaptersButton.hidden = topButton.hidden || !$('.toc',current);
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
  function route() {
    const key = location.hash.slice(1);
    const target = document.getElementById(key);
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
        const match = matchesById.get(target.id);
        const details = match?.closest('.translation');
        if (details) details.open = true;
        if (match?.lang && mode !== 'both' && !match.lang.startsWith(mode)) {
          mode = 'both'; typographySettings(false);
        }
        const fromResume = !$('.resume').hidden && $('.resume a').hash === location.hash && !match;
        const row = details && (match.closest('dl > div') || match);
        if (row) window.scrollBy(0, row.getBoundingClientRect().top - headerGap());
        else place(fromResume ? positions[next.id] : {id:target.id});
        if (!fromResume) flash(target,row);
      } else {
        const pos = positions[next.id];
        if (pos?.id && pos.percent < 100) place(pos);
        else window.scrollTo(0,0);
      }
    }
    loading = false;
    onScroll();
  }

  // Only one bitmap is mounted per figure. Keep the modal's temporary choice independent
  // of the article so comparing a tall image with the original cannot move the reader.
  function selectImage(container, version) {
    const group = $('.figure-tools',container);
    const img = $('img',container);
    const choice = $('[data-image="'+version+'"]',group);
    const src = choice.dataset.original || $('.save-image',group).getAttribute('href');
    const [width,height] = choice.dataset.size.split(',');
    for(const el of $$('[data-image]',group))el.setAttribute('aria-pressed',String(el===choice));
    img.width = Number(width);
    img.height = Number(height);
    if(img.getAttribute('src')!==src) img.setAttribute('src',src);
    if(container===viewer) resetZoom();
  }
  function syncFigures(story) {
    if(story.dataset.imageMode===mode)return;
    story.dataset.imageMode=mode;
    for(const group of $$('.figure-tools',story)){
      selectImage(group.closest('figure'), mode==='en'?'original':'bilingual');
    }
  }
  function setZoom(expanded) {
    viewer.classList.toggle('expanded',expanded);
    const plate = viewer.classList.contains('plate-view');
    $('[data-action=zoom]').textContent = expanded
      ? (plate?'适应宽度':'适应窗口')
      : (plate && window.innerWidth<=700?'放大阅读':'原始尺寸');
  }
  function resetZoom() {
    const plate=!!$('[data-image="bilingual"][aria-pressed=true]',viewer);
    $('.save-tip',viewer).hidden=true;
    viewer.classList.toggle('plate-view',plate);
    setZoom(plate && window.innerWidth<=700);
    $('.stage',viewer).scrollTo(0,0);
  }
  function toggleZoom(event) {
    const stage=$('.stage',viewer);
    const img=$('img',stage);
    const before=img.getBoundingClientRect();
    const point=event?.target===img;
    const top=stage.getBoundingClientRect().top;
    const x=point ? (event.clientX-before.left)/before.width : 0;
    const y=point ? (event.clientY-before.top)/before.height : stage.scrollTop/Math.max(1,before.height);
    setZoom(!viewer.classList.contains('expanded'));
    stage.scrollTo(point ? img.offsetWidth*x-event.clientX : 0,
      img.offsetHeight*y-(point ? event.clientY-top : 0));
  }
  function showFigure(button) {
    const fig=button.closest('figure');
    const tools=$('.figure-tools',fig);
    const img=$('img',fig);
    const full=$('.stage img',viewer);
    const options=tools?.cloneNode(true);
    options?.querySelector('.open-image')?.remove();
    $('.viewer-options',viewer).replaceChildren(...(options?[options]:[]));
    full.alt=img.alt;
    full.src=img.src;
    full.removeAttribute('width');
    full.removeAttribute('height');
    $('.viewer-title',viewer).textContent=img.alt;
    viewer.showModal();
    resetZoom();
  }
  // Some browsers navigate away instead of honoring download for adjacent file:
  // URLs. Open a full-quality PNG in place so the reader keeps their position.
  function localSave(link) {
    if (!viewer.contains(link)) showFigure(link);
    selectImage(viewer,'bilingual');
    $('.save-tip',viewer).hidden=false;
  }
  function showChapters() {
    const nav = $('.toc nav', current);
    if (!nav) return;
    const list = nav.cloneNode(true);
    $('nav',outline).replaceWith(list);
    const gap = headerGap() + 5;
    const here = $$('a',list).reverse().find(a => document.getElementById(a.hash.slice(1)).getBoundingClientRect().top <= gap);
    here?.setAttribute('aria-current','location');
    outline.showModal();
    list.scrollTop = here ? here.offsetTop - list.clientHeight/3 : 0;
  }
  async function copyPrompt(button) {
    const lang = button.dataset.copy;
    const selector = lang === 'literal' ? '.literal' : '.'+lang+',.literal';
    const text = $$('.unit',button.closest('.prompt-set')).map(el => {
      const part = $(selector,el).cloneNode(true);
      $('.linknotes',part)?.remove();
      return part.textContent;
    }).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      say({en:'已复制英文提示词', zh:'已复制中文提示词', literal:'已复制原文'}[lang]);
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
  function go(hash) {
    changeHash(hash);
    route();
  }

  document.addEventListener('click',e => {
    if (!e.target.closest('.type-tools')) panel(false);
    if (e.target === outline || e.target === manual) { e.target.close(); return; }
    if (e.target.closest('#viewer .stage img')) { toggleZoom(e); return; }
    if (e.target === $('.stage',viewer)) { viewer.close(); return; }
    const save=e.target.closest('.save-image');
    if (save?.protocol==='file:' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      localSave(save);
      return;
    }
    const a = e.target.closest('a[href^="#"]');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (a.classList.contains('brand') || a.classList.contains('navlink')) resetDirectory();
      if (a.closest('details.toc')) a.closest('details.toc').open = false;
      if (a.closest('#outline')) outline.close();
      go(a.hash);
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-copy')) copyPrompt(b);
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
        case 'top':
          changeHash('#' + current.id,true);
          window.scrollTo(0,0);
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
  viewer.addEventListener('close', () => {
    if(viewer.open)return;
    $('.stage img',viewer).removeAttribute('src');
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
  window.addEventListener('resize',onScroll);
  window.addEventListener('pagehide', record);
  document.addEventListener('visibilitychange', () => { if (document.hidden) record(); });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('popstate',route);
  typographySettings(false);
  route();
})();
