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
    read.words = words; // held on to: some phones drop a voice nobody keeps, and the button would stay on "stop"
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
      // One piece of text: some iPhone apps keep only the link when the two are handed over apart.
      await navigator.share({ title: document.title, text: `${text}\n${url}` });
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

const koreanDate = (text) => { const [year, month, day] = text.split('-').map(Number); return `${year}년 ${month}월 ${day}일`; };
const isOld = (card, now = new Date()) => Boolean(card.again) && now >= new Date(`${card.again}T00:00+09:00`);
const OLD = '그사이 바뀌었을 수 있어요. 먼저 물어보고 확인하세요.';

// A card shows one strong line and its main button; the rest waits behind one tap.
let cameFrom = null;
function makeCard(id) {
  const card = CARDS[id];
  const el = make('article', 'app');
  el.dataset.id = id;
  make('h2', '', card.title, el);
  make('p', 'use', card.key, el);
  const old = isOld(card) ? `${koreanDate(card.on)}에 확인한 내용이에요. ${OLD}` : '';
  if (old) make('p', 'notice', old, el);
  const main = make('div', 'get', '', el);
  const short = card.open || (!card.steps && card.points?.length === 1); // nothing worth hiding
  const closed = short ? '소리로 듣기와 도움' : card.steps ? '따라 하는 방법 보기' : '자세히 보기';
  const more = make('details', 'more-info');
  const label = make('summary', '', closed, more);
  more.addEventListener('toggle', () => { label.textContent = more.open ? '접기' : closed; });
  const text = short ? el : more;
  if (card.steps) {
    const steps = make('ol', 'do', '', text);
    for (const step of card.steps) make('li', '', step, steps);
  }
  if (card.points) {
    const points = make('ul', 'points', '', text);
    for (const point of card.points) make('li', '', point, points);
  }
  if (card.from) make('p', 'maker', card.app ? card.from : `확인한 곳: ${card.from}`, more);
  make('p', 'maker checked', `확인한 날: ${koreanDate(card.on)}`, more);
  if (short) main.before(el.querySelector('.points'));
  el.append(more);
  const get = make('div', 'get', '', more);
  if (card.call) {
    const [number, who] = card.call;
    const link = make('a', 'dial', '', main);
    make('b', '', number, link);
    make('span', '', who, link);
    link.href = `tel:${number.replace(/-/g, '')}`;
  }
  if (card.app) {
    const link = make('a', '', '앱 받기', main);
    link.href = onPhone(`https://apps.apple.com/kr/app/id${card.ios}`, `https://play.google.com/store/apps/details?id=${card.app}`);
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', `${card.title} 앱 받기`);
  }
  if (card.install) makeButton('install', '지금 첫 화면에 놓기', main, install).hidden = !installEvent;
  if (canSpeak) {
    const words = [card.title, card.key, old, ...(card.steps ?? []), ...(card.points ?? [])].filter(Boolean).map((s) => s.replace(/[.]$/, '')).join('. ');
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
    // The reader's phone may be the other kind, so these go as a link that shows the right steps there.
    if (card.iphone && !card.app) {
      send(`[${card.title}]\n휴대폰마다 방법이 달라요. 아래 주소를 누르면 쓰시는 휴대폰에 맞게 알려 드려요.`, `#${current}-${id}`, (text) => { button.textContent = text; });
      return;
    }
    const lines = [`[${card.title}] ${card.key}`, ...(card.steps ?? []).map((s, i) => `${i + 1}. ${s}`), ...(card.points ?? []).map((s) => `- ${s}`)];
    if (old) lines.push(old);
    if (card.call) lines.push(`전화 ${card.call[0]} (${card.call[1]})`);
    send(lines.join('\n'), `#${current}-${id}`, (text) => { button.textContent = text; });
  });
  if (card.app) make('p', 'steps', onPhone('다음 화면에서 ‘받기’를 누르세요', '다음 화면에서 ‘설치’를 누르세요'), main);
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
  showSpeaking(); // the weather's button stays on screen, so it must stop saying "stop"
  for (const button of document.querySelectorAll('[role=tab]')) {
    const on = button.id === `tab-${tab}`;
    button.setAttribute('aria-selected', on);
    button.tabIndex = on ? 0 : -1;
  }
  $('panel').setAttribute('aria-labelledby', `tab-${tab}`);
  const { lead, cards } = TABS[tab];
  $('status').textContent = lead;
  $('lead').replaceChildren(makeCard(cards[0]));
  $('list').replaceChildren(...cards.slice(1).map((id) => {
    const li = document.createElement('li');
    li.append(makeCard(id));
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
for (const [button, reply] of [['share-top', 'reply-top'], ['share', 'reply']]) {
  $(button).addEventListener('click', () => send(`${$('cheer').textContent}\n\n날씨와 혜택, 건강 정보를 큰 글씨로 보세요.`, '', (text) => { $(reply).textContent = text; }));
}

$('checked').textContent = koreanDate(Object.values(CARDS).map((card) => card.on).sort().pop());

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

function openCard(id) {
  const card = document.querySelector(`.app[data-id="${id}"]`);
  card.querySelector('details').open = true;
  card.scrollIntoView();
}

// Up to two things whose last day is near; each one leaves by itself when its day has passed.
const dayNumber = (date) => Math.floor((date.getTime() + 9 * 3600000) / 86400000); // days counted in Korean time
function showSoon(now = new Date()) {
  const today = dayNumber(now);
  const day = (text) => dayNumber(new Date(`${text}T00:00+09:00`));
  const items = SOON.filter(({ from, until }) => day(from) <= today && today <= day(until)).slice(0, 2);
  $('soon').hidden = !items.length;
  $('soon-list').replaceChildren(...items.map(({ until, text, note, tab, card }) => {
    const left = day(until) - today;
    const [, month, date] = until.split('-').map(Number);
    const button = makeButton('', '', null, () => { show(tab); openCard(card); });
    make('b', '', text, button);
    make('span', '', note ?? `${month}월 ${date}일까지 · ${left ? `${left}일 남았어요` : '오늘이 마지막이에요'}`, button);
    return button;
  }));
}

document.addEventListener('touchstart', () => {}, { passive: true }); // iPhones show a button being pressed only with this
setSize(store.get('daily-large', false));
showSoon();
show(current);

navigator.serviceWorker?.register('sw.js').catch((err) => console.warn(err));
