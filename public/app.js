const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const root = document.documentElement;
const field = $('#query');
const form = $('#search-form');
const suggestions = $('#suggestions');
const engines = $('#engines');
const engineButton = $('#engine');
const personal = $('#personal');
const catalog = $('#catalog');
const sections = all('#catalog section');
const sites = new Map();
let mode = 'home';
let noticeTimer;

function notify(message) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = message;
  noticeTimer = setTimeout(() => $('#notice').textContent = '', 2100);
}

function read(key) {
  try { return localStorage.getItem('gateway:' + key); } catch { return null; }
}

function store(key, value) {
  try { localStorage.setItem('gateway:' + key, value); }
  catch { notify('浏览器未允许存储，本次更改仅在当前页有效'); }
}

function restore(key) {
  try {
    return [...new Set(JSON.parse(read(key)))].filter(url => sites.has(url));
  } catch { return []; }
}

// Use the static directory as the source for search, favorites and history.
function normalize(value) {
  return value.toLowerCase().normalize('NFKC').replace(/\s+/g, '');
}

for (const card of all('#catalog article')) {
  const link = card.querySelector('a');
  const name = card.querySelector('h3').textContent;
  const category = card.closest('section').querySelector('h2').textContent;
  const keywords = [name, card.dataset.keywords, link.hostname, category, card.querySelector('p').textContent];
  if (category === 'AI 工具' || keywords[1]?.includes('AI')) keywords.push('人工智能');
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'save';
  save.innerHTML = icon('star');
  card.append(save);
  sites.set(link.href, { card, name, category, url: link.href, keywords: normalize(keywords.join('|')) });
}
let favorites = restore('favorites');
let recent = restore('recent');
let matches = [];

function markFavorites() {
  for (const { card, name, url } of sites.values()) {
    const button = card.querySelector('.save');
    const saved = favorites.includes(url);
    button.setAttribute('aria-pressed', saved);
    button.title = (saved ? '取消收藏 ' : '收藏 ') + name;
    button.setAttribute('aria-label', button.title);
  }
  $('#fav-total').textContent = favorites.length || '';
}

function renderPersonal() {
  catalog.hidden = mode !== 'home';
  personal.hidden = !catalog.hidden;
  if (personal.hidden) return;
  const [symbol, title, urls, empty] = {
    favorites: ['star', '我的收藏', favorites, '点击网站卡片上的星标，将常用网站收藏到这里。'],
    recent: ['history', '最近访问', recent, '你从这里打开的网站会显示在此处，最多保留 32 条。'],
    results: ['search', '搜索结果', matches.map(site => site.url), '没有找到相关网站，换个关键词试试。']
  }[mode];
  $('#personal h2').innerHTML = icon(symbol) + title;
  $('#personal .cards').replaceChildren(...urls.map(url => sites.get(url).card.cloneNode(true)));
  $('#clear').hidden = mode !== 'recent' || !urls.length;
  $('#empty').hidden = urls.length !== 0;
  $('#empty p').textContent = empty;
}

document.addEventListener('click', event => {
  const save = event.target.closest('.save');
  if (!save) return;
  const url = save.parentElement.querySelector('a').href;
  const removing = favorites.includes(url);
  favorites = removing ? favorites.filter(item => item !== url) : [url, ...favorites];
  notify(removing ? '已取消收藏' : '已加入我的收藏');
  store('favorites', JSON.stringify(favorites));
  markFavorites();
  if (mode === 'favorites') renderPersonal();
  else if (mode !== 'home') save.replaceWith(sites.get(url).card.querySelector('button').cloneNode(true));
});

function recordVisit(event) {
  if (event.button > 1) return;
  const url = event.target.closest('article a, #suggestions a')?.href;
  if (!sites.has(url)) return;
  recent = [url, ...recent.filter(item => item !== url)].slice(0, 32);
  store('recent', JSON.stringify(recent));
  if (mode === 'recent') setTimeout(renderPersonal, 0);
}
document.addEventListener('click', recordVisit);
document.addEventListener('auxclick', recordVisit);
$('#clear').onclick = () => {
  if (!confirm('清空当前浏览器中的最近访问记录？')) return;
  recent = [];
  store('recent', '[]');
  renderPersonal();
};

function switchSetting(selector, value, attr) {
  root.dataset[attr] = value;
  for (const button of all(selector)) {
    const choice = button.dataset.mode || button.dataset.layout;
    button.setAttribute('aria-pressed', choice === value);
    button.onclick = () => {
      switchSetting(selector, choice, attr);
      store(attr, choice);
    };
  }
}
switchSetting('[data-mode]', root.dataset.theme, 'theme');
switchSetting('[data-layout]', read('view') === 'list' ? 'list' : 'grid', 'view');

const mobile = matchMedia('(max-width: 940px)');
function drawer(open) {
  document.body.classList.toggle('drawer', open);
  $('#shade').hidden = !open;
  $('#open-menu').setAttribute('aria-expanded', open);
  $('main').inert = $('.mobile-bar').inert = open;
  if (open) $('#close-menu').focus();
  else if (mobile.matches && $('#sidebar').contains(document.activeElement)) $('#open-menu').focus({ preventScroll: true });
}
$('#open-menu').onclick = () => drawer(true);
$('#close-menu').onclick = $('#shade').onclick = () => drawer(false);
mobile.addEventListener('change', () => drawer(false));

const aliases = { community: 'social', news: 'reading', fun: 'video' };
const navLinks = all('nav a');
let active = '';
function highlight() {
  $('#to-top').hidden = scrollY < 420;
  let id = mode;
  if (mode === 'home') {
    const edge = mobile.matches ? 100 : 60;
    for (const section of sections) {
      if (section.getBoundingClientRect().top > edge) break;
      id = section.id;
    }
    if (scrollY + innerHeight >= root.scrollHeight - 2) id = sections.at(-1).id;
  }
  if (active === id) return;
  active = id;
  for (const link of navLinks) {
    if (link.hash === '#' + id) {
      link.setAttribute('aria-current', 'page');
      if (!mobile.matches) {
        const nav = link.parentElement;
        if (link.offsetTop + link.clientHeight > nav.scrollTop + nav.clientHeight) nav.scrollTop = link.offsetTop;
        if (link.offsetTop < nav.scrollTop) nav.scrollTop = link.offsetTop;
      }
    } else link.removeAttribute('aria-current');
  }
}

function navigate() {
  const hash = location.hash.slice(1);
  const id = Object.hasOwn(aliases, hash) ? aliases[hash] : hash;
  if (document.body.classList.contains('drawer')) drawer(false);
  closePopups();
  mode = ['favorites', 'recent', 'results'].includes(id) ? id : 'home';
  if (mode === 'results') {
    field.value = history.state?.searchTerm || '';
    if (field.value.trim()) matches = findSites();
    else mode = 'home';
  }
  if (mode !== 'results') field.value = '';
  renderPersonal();
  const section = sections.find(item => item.id === id);
  if (section) section.scrollIntoView();
  else window.scrollTo(0, 0);
  highlight();
}
function go(hash) {
  if (location.hash === hash) navigate();
  else location.hash = hash;
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    event.preventDefault();
    go(link.hash);
  }
});
window.addEventListener('hashchange', navigate);
window.addEventListener('storage', event => {
  if (event.key === 'gateway:favorites' || event.key === 'gateway:recent' || event.key === null) {
    favorites = restore('favorites');
    recent = restore('recent');
    markFavorites();
    renderPersonal();
  }
});
window.addEventListener('scroll', highlight, { passive: true });

const providers = [
  { title: 'Google', image: 'google-icon', action: 'https://www.google.com/search' },
  { title: 'Bing', image: 'bing', action: 'https://www.bing.com/search' },
  { title: 'DuckDuckGo', image: 'duckduckgo', action: 'https://duckduckgo.com/' },
  { title: '站内搜索', image: 'planet' }
];
let engine;
function closePopups() {
  engines.hidden = suggestions.hidden = true;
  engineButton.setAttribute('aria-expanded', 'false');
}
function selectEngine(item) {
  engine = item;
  const image = engineButton.querySelector('img');
  image.src = item.action ? 'assets/icons/' + item.image + '.svg' : 'assets/planet.svg';
  image.alt = item.title;
  engineButton.setAttribute('aria-label', '切换搜索引擎，当前为' + item.title);
  field.placeholder = item.action ? '搜本站或用 ' + item.title + ' 搜索' : '搜索网站名、分类或关键词';
  form.action = item.action || '#results';
  for (const option of engines.children) option.setAttribute('aria-pressed', option.textContent === item.title);
  closePopups();
}
for (const item of providers) {
  const option = document.createElement('button');
  option.innerHTML = `<img alt="" src="${item.action ? 'assets/icons/' : 'assets/'}${item.image}.svg">${item.title}${icon('check')}`;
  option.onclick = () => {
    selectEngine(item);
    store('engine', item.title);
    field.focus();
  };
  engines.append(option);
}
selectEngine(providers.find(item => item.title === read('engine')) || providers[0]);
engineButton.onclick = () => {
  suggestions.hidden = true;
  engines.hidden = !engines.hidden;
  engineButton.setAttribute('aria-expanded', !engines.hidden);
  if (!engines.hidden) engines.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
};

function findSites() {
  const term = normalize(field.value);
  return [...sites.values()].filter(item =>
    term === 'ai' ? item.keywords.includes('人工智能') : item.keywords.includes(term))
    .sort((a, b) => Number(normalize(b.name).startsWith(term)) - Number(normalize(a.name).startsWith(term)));
}
function showResults() {
  field.blur();
  const state = { searchTerm: field.value.trim() };
  if (location.hash === '#results') history.replaceState(state, '', '#results');
  else history.pushState(state, '', '#results');
  navigate();
}
function suggest() {
  closePopups();
  if (!field.value.trim()) return;
  const found = findSites();
  suggestions.replaceChildren();
  for (const item of found.slice(0, 5)) {
    const link = item.card.querySelector('a').cloneNode(false);
    const tag = document.createElement('small');
    tag.textContent = item.category;
    link.append(item.card.querySelector('img').cloneNode(), item.name, tag);
    suggestions.append(link);
  }
  const results = document.createElement('button');
  results.innerHTML = icon('search') + (found.length ? '查看全部站内结果（' + found.length + '）' : '站内未找到匹配网站');
  results.onclick = showResults;
  suggestions.append(results);
  suggestions.hidden = false;
}
field.addEventListener('input', suggest);
field.addEventListener('focus', suggest);
field.addEventListener('click', suggest);
form.onsubmit = event => {
  field.value = field.value.trim();
  closePopups();
  if (!field.value || !engine.action) {
    event.preventDefault();
    if (field.value) showResults();
    else field.focus();
  }
};
function focusSearch() {
  window.scrollTo(0, 0);
  field.focus({ preventScroll: true });
  field.select();
}
$('#quick-find').onclick = focusSearch;
document.addEventListener('click', event => {
  if (!event.target.closest('.search-area') || event.target.closest('#suggestions a')) closePopups();
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.search-area')) closePopups();
});
document.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Escape') {
    if (!$('#shade').hidden) drawer(false);
    else {
      if (!engines.hidden) engineButton.focus();
      if (!suggestions.hidden) field.focus();
      closePopups();
    }
  }
  if (event.key === '/' && event.target !== field && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    if (!$('#shade').hidden) drawer(false);
    focusSearch();
  }
  if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !event.target.closest('.search-area')) return;
  const popup = !engines.hidden ? engines : suggestions;
  if (popup.hidden) return;
  event.preventDefault();
  const options = [...popup.children];
  const start = event.target === field && event.key === 'ArrowUp' ? 0 : options.indexOf(event.target);
  const next = start + (event.key === 'ArrowDown' ? 1 : -1);
  options[(next + options.length) % options.length].focus();
});

markFavorites();
root.classList.add('ready');
if (location.hash) navigate();
else highlight();
