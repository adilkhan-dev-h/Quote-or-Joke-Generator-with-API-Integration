(() => {
  'use strict';

  /* ================= Настройки API / API settings ================= */
  // Цитаты / Quotes: DummyJSON (free, no key)
  const QUOTE_RANDOM_URL = 'https://dummyjson.com/quotes/random';
  const QUOTE_ALL_URL    = 'https://dummyjson.com/quotes?limit=0';
  // Перевод на русский / Translation: MyMemory (free, no key)
  const TRANSLATE_URL    = 'https://api.mymemory.translated.net/get';

  // Запасные цитаты / Fallback quotes (if the API is unreachable)
  const FALLBACK_QUOTES = [
    { id: 'f1', text: 'The only impossible journey is the one you never begin.', ru: 'Единственное невозможное путешествие — то, которое вы никогда не начинаете.', author: 'Tony Robbins' },
    { id: 'f2', text: 'The best way to predict the future is to create it.', ru: 'Лучший способ предсказать будущее — создать его.', author: 'Peter Drucker' },
    { id: 'f3', text: 'It always seems impossible until it is done.', ru: 'Всё кажется невозможным, пока это не сделано.', author: 'Nelson Mandela' },
    { id: 'f4', text: 'Whether you think you can or you think you can\u2019t, you\u2019re right.', ru: 'Думаете ли вы, что можете, или думаете, что не можете, — вы правы.', author: 'Henry Ford' },
    { id: 'f5', text: 'Stay hungry, stay foolish.', ru: 'Оставайтесь голодными, оставайтесь безрассудными.', author: 'Steve Jobs' },
    { id: 'f6', text: 'Setting goals is the first step in turning the invisible into the visible.', ru: 'Постановка целей — первый шаг к тому, чтобы сделать невидимое видимым.', author: 'Tony Robbins' }
  ];

  /* ================= Тексты интерфейса / UI strings ================= */
  const I18N = {
    ru: {
      docTitle: 'Генератор цитат',
      title: 'Генератор цитат',
      favorites: 'Избранное',
      openFavorites: 'Открыть избранное',
      newQuote: 'Новая цитата',
      copy: 'Копировать',
      copied: 'Скопировано!',
      favAdd: 'В избранное',
      favSaved: 'В избранном',
      hint: 'Нажмите на кнопку, чтобы получить новую цитату.<br>Нажмите на имя автора — и будут появляться только его цитаты.',
      allAuthors: 'Все авторы ✕',
      allAuthorsAria: 'Показывать цитаты всех авторов',
      close: 'Закрыть',
      loading: 'Загрузка…',
      filterText: n => `Цитаты автора: ${n}`,
      authorTitle: n => `Показывать только цитаты автора: ${n}`,
      authorTitleShort: 'Показывать только цитаты этого автора',
      panelTitle: n => `Избранное (${n})`,
      empty: 'Пока ничего нет. Нажмите на сердечко, чтобы сохранить цитату.',
      copyAria: 'Копировать',
      removeFav: 'Убрать из избранного',
      showOnMain: 'Показать на главной карточке',
      toastAdded: 'Добавлено в избранное',
      toastRemoved: 'Удалено из избранного',
      toastCopied: 'Цитата скопирована',
      toastItemCopied: 'Скопировано',
      toastCopyFail: 'Не удалось скопировать',
      noteApi: 'Не удалось связаться с API цитат. Показана сохранённая цитата.',
      noteAuthorOne: 'У этого автора в базе только одна цитата.',
      noteAuthorNone: 'Цитат этого автора не нашлось.',
      noteTranslate: 'Не удалось перевести цитату — показан оригинал.',
      open: '\u00AB', close_q: '\u00BB'
    },
    en: {
      docTitle: 'Quote Generator',
      title: 'Quote Generator',
      favorites: 'Favorites',
      openFavorites: 'Open favorites',
      newQuote: 'New Quote',
      copy: 'Copy',
      copied: 'Copied!',
      favAdd: 'Favorite',
      favSaved: 'Saved',
      hint: 'Click the button to generate a new quote.<br>Click an author\u2019s name to see only their quotes.',
      allAuthors: 'All authors ✕',
      allAuthorsAria: 'Show quotes by all authors',
      close: 'Close',
      loading: 'Loading…',
      filterText: n => `Quotes by ${n}`,
      authorTitle: n => `Show only quotes by ${n}`,
      authorTitleShort: 'Show only quotes by this author',
      panelTitle: n => `Favorites (${n})`,
      empty: 'Nothing here yet. Press the heart button to save a quote.',
      copyAria: 'Copy',
      removeFav: 'Remove from favorites',
      showOnMain: 'Show on the main card',
      toastAdded: 'Added to favorites',
      toastRemoved: 'Removed from favorites',
      toastCopied: 'Quote copied',
      toastItemCopied: 'Copied',
      toastCopyFail: 'Could not copy',
      noteApi: 'Could not reach the quotes API. Showing a saved quote.',
      noteAuthorOne: 'This author has only one quote in the database.',
      noteAuthorNone: 'No quotes found for this author.',
      noteTranslate: '',
      open: '\u201C', close_q: '\u201D'
    }
  };

  /* ================= Состояние / State ================= */
  const $ = id => document.getElementById(id);
  const els = {
    text: $('text'), author: $('author'),
    filter: $('filter'), filterText: $('filterText'), filterReset: $('filterReset'),
    newBtn: $('newBtn'), copyBtn: $('copyBtn'), favBtn: $('favBtn'), favLabel: $('favLabel'),
    note: $('note'), favCount: $('favCount'),
    langRu: $('langRu'), langEn: $('langEn'),
    overlay: $('overlay'), panel: $('panel'), panelTitle: $('panelTitle'), panelBody: $('panelBody'),
    toast: $('toast')
  };

  let lang = loadLang();
  let current = null;       // { key, text (English), ru (Russian or null), author }
  let allQuotes = null;     // full quote list (loaded once)
  let authorFilter = null;  // when set, only this author's quotes are shown
  let panelOpen = false;
  let favorites = loadFavorites();

  const t = key => I18N[lang][key];

  /* ================= Вспомогательные функции / Helpers ================= */
  function loadLang() {
    try { return localStorage.getItem('qg_lang') === 'en' ? 'en' : 'ru'; }
    catch { return 'ru'; }
  }
  function loadFavorites() {
    try { return JSON.parse(localStorage.getItem('qg_favorites')) || []; }
    catch { return []; }
  }
  function saveFavorites() {
    try { localStorage.setItem('qg_favorites', JSON.stringify(favorites)); } catch {}
  }
  const isFav = key => favorites.some(f => f.key === key);
  const shownText = item => (lang === 'ru' && item.ru) ? item.ru : item.text;
  const quoted = item => `${t('open')}${shownText(item)}${t('close_q')}`;
  const formatForCopy = item => `${quoted(item)} \u2014 ${item.author}`;

  async function fetchJSON(url, timeout = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally { clearTimeout(timer); }
  }

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
    children.forEach(c => node.append(c));
    return node;
  }

  const ICONS = {
    copy:  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
  };

  let toastTimer;
  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1800);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Запасной способ для старых браузеров и страниц file://
      const ta = el('textarea', { style: 'position:fixed;opacity:0' });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      return ok;
    }
  }

  /* ================= Получение данных / Data ================= */
  const normalizeQuote = q => ({ key: 'quote:' + q.id, text: q.text, ru: q.ru || null, author: q.author });

  async function loadAllQuotes() {
    if (allQuotes) return allQuotes;
    try {
      const data = await fetchJSON(QUOTE_ALL_URL);
      allQuotes = data.quotes.map(q => normalizeQuote({ id: q.id, text: q.quote, author: q.author }));
    } catch {
      allQuotes = FALLBACK_QUOTES.map(normalizeQuote);
    }
    return allQuotes;
  }

  async function getRandomQuote() {
    try {
      const data = await fetchJSON(QUOTE_RANDOM_URL);
      return normalizeQuote({ id: data.id, text: data.quote, author: data.author });
    } catch {
      els.note.textContent = t('noteApi');
      return normalizeQuote(FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)]);
    }
  }

  async function getAuthorQuote(name) {
    const list = (await loadAllQuotes()).filter(q => q.author === name);
    if (!list.length) {
      els.note.textContent = t('noteAuthorNone');
      return getRandomQuote();
    }
    if (list.length === 1) {
      els.note.textContent = t('noteAuthorOne');
      return list[0];
    }
    const others = list.filter(q => !current || q.key !== current.key);
    return others[Math.floor(Math.random() * others.length)];
  }

  async function translateToRu(text) {
    try {
      const url = `${TRANSLATE_URL}?q=${encodeURIComponent(text)}&langpair=en|ru`;
      const data = await fetchJSON(url, 6000);
      const out = data && data.responseData && data.responseData.translatedText;
      if (Number(data.responseStatus) === 200 && out && !/MYMEMORY WARNING/i.test(out)) return out;
    } catch {}
    return null;
  }

  // Переводим только когда выбран русский / translate only in Russian mode
  async function ensureTranslation(item) {
    if (lang !== 'ru' || item.ru) return;
    item.ru = await translateToRu(item.text);
    if (!item.ru && !els.note.textContent) els.note.textContent = t('noteTranslate');
  }

  /* ================= Главная карточка / Main card ================= */
  function showItem(item) {
    current = item;
    els.text.textContent = quoted(item);
    els.author.textContent = '';
    els.author.append(el('button', {
      class: 'author-btn',
      title: t('authorTitle')(item.author),
      text: '\u2014 ' + item.author,
      onclick: () => setAuthorFilter(item.author)
    }));
    updateFavButton();
  }

  async function generate() {
    els.newBtn.disabled = true;
    els.text.classList.add('fading');
    els.note.textContent = '';

    const item = authorFilter ? await getAuthorQuote(authorFilter) : await getRandomQuote();
    await ensureTranslation(item);

    await new Promise(r => setTimeout(r, 150));
    showItem(item);
    els.text.classList.remove('fading');
    els.newBtn.disabled = false;
  }

  function setAuthorFilter(name) {
    authorFilter = name;
    els.filterText.textContent = t('filterText')(name);
    els.filter.hidden = false;
    generate();
  }

  function resetAuthorFilter() {
    authorFilter = null;
    els.filter.hidden = true;
    generate();
  }

  /* ================= Избранное / Favorites ================= */
  function updateFavButton() {
    const on = current && isFav(current.key);
    els.favBtn.classList.toggle('is-fav', !!on);
    els.favBtn.setAttribute('aria-pressed', !!on);
    els.favLabel.textContent = on ? t('favSaved') : t('favAdd');
  }

  function toggleFavorite(item) {
    if (isFav(item.key)) {
      favorites = favorites.filter(f => f.key !== item.key);
      toast(t('toastRemoved'));
    } else {
      favorites.unshift({ key: item.key, text: item.text, ru: item.ru, author: item.author });
      toast(t('toastAdded'));
    }
    saveFavorites();
    els.favCount.textContent = favorites.length;
    updateFavButton();
    if (panelOpen) renderPanel();
  }

  /* ================= Панель избранного / Favorites panel ================= */
  function openPanel() {
    panelOpen = true;
    renderPanel();
    els.overlay.classList.add('open');
    els.panel.classList.add('open');
    els.panel.setAttribute('aria-hidden', 'false');
  }
  function closePanel() {
    panelOpen = false;
    els.overlay.classList.remove('open');
    els.panel.classList.remove('open');
    els.panel.setAttribute('aria-hidden', 'true');
  }

  function renderPanel() {
    els.panelTitle.textContent = t('panelTitle')(favorites.length);
    els.panelBody.replaceChildren();

    if (!favorites.length) {
      els.panelBody.append(el('div', { class: 'empty', text: t('empty') }));
      return;
    }

    favorites.forEach(item => {
      const copyBtn = el('button', { class: 'icon-btn', 'aria-label': t('copyAria'), title: t('copyAria') });
      copyBtn.innerHTML = ICONS.copy;
      copyBtn.addEventListener('click', async () => {
        const ok = await copyText(formatForCopy(item));
        if (!ok) return toast(t('toastCopyFail'));
        copyBtn.innerHTML = ICONS.check;
        copyBtn.classList.add('copied');
        toast(t('toastItemCopied'));
        setTimeout(() => { copyBtn.innerHTML = ICONS.copy; copyBtn.classList.remove('copied'); }, 1500);
      });

      const favBtn = el('button', { class: 'icon-btn is-fav', 'aria-label': t('removeFav'), title: t('removeFav') });
      favBtn.innerHTML = ICONS.heart;
      favBtn.addEventListener('click', () => toggleFavorite(item));

      const authorNode = el('span', { class: 'item-author' }, [
        el('button', {
          text: '\u2014 ' + item.author,
          title: t('authorTitleShort'),
          onclick: () => { closePanel(); setAuthorFilter(item.author); }
        })
      ]);

      const textNode = el('p', {
        class: 'item-text',
        title: t('showOnMain'),
        text: quoted(item),
        onclick: () => { showItem(item); closePanel(); }
      });

      els.panelBody.append(
        el('div', { class: 'item' }, [
          textNode,
          el('div', { class: 'item-foot' }, [authorNode, el('div', { class: 'item-tools' }, [copyBtn, favBtn])])
        ])
      );
    });
  }

  /* ================= Язык / Language ================= */
  function applyStaticText() {
    document.documentElement.lang = lang;
    document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach(n => { n.innerHTML = t(n.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-aria]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
    els.langRu.setAttribute('aria-pressed', lang === 'ru');
    els.langEn.setAttribute('aria-pressed', lang === 'en');
    if (authorFilter) els.filterText.textContent = t('filterText')(authorFilter);
    updateFavButton();
  }

  async function setLang(next) {
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem('qg_lang', lang); } catch {}
    els.note.textContent = '';
    applyStaticText();
    if (panelOpen) renderPanel();
    if (current) {
      showItem(current);
      if (lang === 'ru' && !current.ru) {
        const item = current;
        await ensureTranslation(item);
        if (current === item && lang === 'ru') showItem(item);
      }
    }
  }

  /* ================= События / Events ================= */
  els.newBtn.addEventListener('click', generate);
  els.filterReset.addEventListener('click', resetAuthorFilter);
  els.favBtn.addEventListener('click', () => current && toggleFavorite(current));
  els.copyBtn.addEventListener('click', async () => {
    if (!current) return;
    const ok = await copyText(formatForCopy(current));
    if (!ok) return toast(t('toastCopyFail'));
    const label = els.copyBtn.querySelector('span');
    els.copyBtn.classList.add('copied');
    label.textContent = t('copied');
    toast(t('toastCopied'));
    setTimeout(() => { els.copyBtn.classList.remove('copied'); label.textContent = t('copy'); }, 1500);
  });
  els.langRu.addEventListener('click', () => setLang('ru'));
  els.langEn.addEventListener('click', () => setLang('en'));
  $('openFavs').addEventListener('click', openPanel);
  $('closePanel').addEventListener('click', closePanel);
  els.overlay.addEventListener('click', closePanel);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });

  /* ================= Запуск / Start ================= */
  els.favCount.textContent = favorites.length;
  els.text.textContent = t('loading');
  applyStaticText();
  generate();
})();
