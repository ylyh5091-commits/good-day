const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
};

// A link may name a tab (#vaccine) or one card in it (#vaccine-flu).
const [wantedTab, wantedCard] = location.hash.slice(1).split('-');
let current = TABS[wantedTab] ? wantedTab : 'benefit';

// Reads text aloud; pressing the same button again stops it.
const canSpeak = 'speechSynthesis' in window;
let speaking = null;
function read(button, text) {
  speechSynthesis.cancel();
  speaking = speaking === button ? null : button;
  if (speaking) {
    const words = new SpeechSynthesisUtterance(text);
    words.lang = 'ko-KR';
    words.rate = 0.85;
    words.onend = words.onerror = () => { if (speaking === button) { speaking = null; showSpeaking(); } };
    speechSynthesis.speak(words);
  }
  showSpeaking();
}
function showSpeaking() {
  for (const button of document.querySelectorAll('.read')) button.textContent = button === speaking ? '⏹ 멈추기' : '🔊 소리로 듣기';
}

async function send(text, hash, reply) {
  const url = location.href.split(/[?#]/)[0] + hash;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, text, url });
    } else {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      reply('복사했어요. 카톡에 붙여 넣으세요.');
    }
  } catch (err) {
    if (err.name !== 'AbortError') reply('보내지 못했어요. 다시 눌러 주세요.');
  }
}

function make(tag, className, text, parent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text.replace(/([만천]) (?=\d|원)/g, '$1\u00a0'); // keeps an amount on one line
  parent?.append(el);
  return el;
}
function makeButton(className, text, parent, action) {
  const button = make('button', className, text, parent);
  button.type = 'button';
  button.addEventListener('click', () => action(button));
  return button;
}

// Chrome and Samsung Internet offer to install the page; until then the written steps do the job.
let installEvent = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  for (const button of document.querySelectorAll('.install')) button.hidden = false;
});
async function install() {
  const event = installEvent;
  if (!event) return;
  installEvent = null; // the browser lets it be used once
  for (const button of document.querySelectorAll('.install')) button.hidden = true;
  await event.prompt();
}

let cameFrom = null;
function makeCard(id, rank) {
  const card = CARDS[id];
  const el = make('article', 'app');
  el.dataset.id = id;
  make('span', 'rank', String(rank), el);
  make('h2', '', card.title, el);
  make('p', 'use', card.key, el);
  if (card.steps) {
    const steps = make('ol', 'do', '', el);
    for (const step of card.steps) make('li', '', step, steps);
  }
  if (card.points) {
    const points = make('ul', 'points', '', el);
    for (const point of card.points) make('li', '', point, points);
  }
  if (card.from) make('p', 'maker', card.app ? card.from : `확인한 곳: ${card.from}`, el);

  const get = make('div', 'get', '', el);
  if (card.call) {
    const [number, who] = card.call;
    const link = make('a', 'dial', '', get);
    make('b', '', number, link);
    make('span', '', who, link);
    link.href = `tel:${number.replace(/-/g, '')}`;
  }
  if (card.app) {
    const link = make('a', '', '앱 받기', get);
    link.href = `https://play.google.com/store/apps/details?id=${card.app}`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', `${card.title} 앱 받기`);
  }
  if (card.install) makeButton('install', '지금 첫 화면에 놓기', get, install).hidden = !installEvent;
  if (canSpeak) {
    const words = [card.title, card.key, ...(card.steps ?? []), ...(card.points ?? [])].map((s) => s.replace(/[.]$/, '')).join('. ');
    makeButton('read', '🔊 소리로 듣기', get, (button) => read(button, words));
  }
  makeButton('stuck', '🙋 잘 안 돼요', get, () => {
    cameFrom = el;
    $('back').hidden = false;
    showGuide(id);
    $('help').scrollIntoView({ block: 'start' });
    $('help-title').focus({ preventScroll: true });
  });
  makeButton('give', '💚 이 내용 가족에게 보내기', get, (button) => {
    const lines = [`[${card.title}] ${card.key}`, ...(card.steps ?? []).map((s, i) => `${i + 1}. ${s}`), ...(card.points ?? []).map((s) => `- ${s}`)];
    if (card.call) lines.push(`전화 ${card.call[0]} (${card.call[1]})`);
    send(lines.join('\n'), `#${current}-${id}`, (text) => { button.textContent = text; });
  });
  if (card.app) make('p', 'steps', '다음 화면에서 ‘설치’를 누르세요', el);
  return el;
}

// Fills a box with numbered steps and a button that reads them aloud.
function fillSteps(box, title, steps) {
  box.replaceChildren();
  make('h3', '', title, box);
  const list = make('ol', 'do', '', box);
  for (const step of steps) make('li', '', step, list);
  if (canSpeak) makeButton('read', '🔊 소리로 듣기', box, (button) => read(button, [title, ...steps.map((s, i) => `${i + 1}번. ${s}`)].join('. ')));
}
function showGuide(id) {
  fillSteps($('guide'), `‘${CARDS[id].title}’, 이렇게 해 보세요`, guideFor(id));
  $('guide').hidden = false;
}

function showHelp(tab) {
  $('guide').hidden = true;
  const items = HELP[tab === 'apps' ? 'apps' : 'other'].map(([question, answer]) => {
    const item = make('details');
    item.name = 'help'; // opening one closes the others
    make('summary', '', question, item);
    make('p', '', answer, item);
    if (canSpeak) makeButton('read', '🔊 소리로 듣기', item, (button) => read(button, answer));
    return item;
  });
  $('questions').replaceChildren(...items);
  $('back').hidden = true;
}

function show(tab) {
  current = tab;
  speaking = null;
  if (canSpeak) speechSynthesis.cancel();
  for (const button of document.querySelectorAll('[role=tab]')) {
    const on = button.id === `tab-${tab}`;
    button.setAttribute('aria-selected', on);
    button.tabIndex = on ? 0 : -1;
  }
  $('panel').setAttribute('aria-labelledby', `tab-${tab}`);
  const { lead, cards } = TABS[tab];
  $('status').textContent = lead;
  $('lead').replaceChildren(makeCard(cards[0], 1));
  $('list').replaceChildren(...cards.slice(1).map((id, i) => {
    const li = document.createElement('li');
    li.style.setProperty('--share', `${Math.round(((cards.length - 1 - i) / cards.length) * 100)}%`);
    li.append(makeCard(id, i + 2));
    return li;
  }));
  showHelp(tab);
  history.replaceState(null, '', `#${tab}`);
}

const tabs = document.querySelector('.tabs');
for (const [id, tab] of Object.entries(TABS)) {
  const button = makeButton('', '', tabs, () => show(id));
  make('span', 'icon', tab.icon, button).setAttribute('aria-hidden', 'true');
  make('span', '', tab.name, button);
  button.id = `tab-${id}`;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', 'panel');
}
tabs.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const ids = Object.keys(TABS);
  show(ids[(ids.indexOf(current) + step + ids.length) % ids.length]);
  $(`tab-${current}`).focus();
});

function setSize(large) {
  document.documentElement.classList.toggle('large', large);
  $('size').setAttribute('aria-pressed', large);
  $('size').textContent = large ? '글자 작게' : '글자 크게';
}
$('size').addEventListener('click', () => {
  const large = !document.documentElement.classList.contains('large');
  setSize(large);
  store.set('daily-large', large);
});

$('back').addEventListener('click', () => {
  $('back').hidden = true;
  cameFrom?.scrollIntoView({ block: 'start' });
});
$('ask').addEventListener('click', () => {
  const what = $('back').hidden || !cameFrom ? '휴대폰 쓰는 것' : `‘${CARDS[cameFrom.dataset.id].title}’`;
  send(`${what} 좀 도와줘.`, `#${current}`, (text) => { $('asked').textContent = text; });
});
$('share').addEventListener('click', () => send(`${$('cheer').textContent}\n\n날씨와 혜택, 건강 정보를 큰 글씨로 보세요.`, '', (text) => { $('reply').textContent = text; }));

if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) $('iphone').hidden = false;
if (new Date() >= new Date(`${CHECK_AGAIN}T00:00+09:00`)) $('old').hidden = false;

function showFirst(open) {
  $('first').hidden = !open;
  $('start').setAttribute('aria-expanded', open);
  if (open && !$('first').childElementCount) {
    fillSteps($('first'), '이렇게 쓰시면 돼요', FIRST_TIME);
    makeButton('ok', '알겠어요', $('first'), () => {
      store.set('daily-known', true);
      $('start').hidden = true;
      showFirst(false);
    });
  }
}
$('start').addEventListener('click', () => showFirst($('first').hidden));
$('again').addEventListener('click', () => {
  $('start').hidden = false;
  showFirst(true);
  $('start').scrollIntoView();
});
$('start').hidden = store.get('daily-known', false);

setSize(store.get('daily-large', false));
show(current);
if (TABS[current].cards.includes(wantedCard)) document.querySelector(`.app[data-id="${wantedCard}"]`).scrollIntoView();

navigator.serviceWorker?.register('sw.js').catch((err) => console.warn(err));
