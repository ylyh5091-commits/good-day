// What people set up for themselves: family phone numbers and today's medicine. Both stay on this phone.
const savedList = (key) => { const list = store.get(key, []); return Array.isArray(list) ? list : []; };

// Closing a long form would leave the reader further down the page, so go back to what they just set up.
function backTo(id) {
  $(id).scrollIntoView({ block: 'center' });
  $(id).querySelector('a, button').focus({ preventScroll: true });
}
const keepSaved = () => navigator.storage?.persist?.().catch(() => {}); // asks the phone not to clear these by itself

// KakaoTalk's own browser keeps these apart from the home-screen app, so a mark made there would be missed.
const IN_KAKAO = /KAKAOTALK/i.test(navigator.userAgent);
// On an iPhone, Safari and the home-screen app do not share what is saved either.
const IN_SAFARI = IPHONE && !IN_KAKAO && navigator.standalone === false;
function warnPlace(form) {
  if (IN_KAKAO) make('p', 'wrong', '지금은 카카오톡 안에서 열렸어요. 여기서 넣으면 첫 화면의 앱에는 안 보여요. 첫 화면의 ‘든든한 하루’를 열고 넣으세요.', form);
  else if (IN_SAFARI) make('p', 'wrong', '먼저 이 화면을 첫 화면에 놓고, 거기서 열어 넣으세요. 여기서 넣으면 첫 화면의 앱에는 안 보일 수 있어요. 놓는 방법은 아래 ‘휴대폰’ 버튼 안에 있어요.', form);
}

function makeField(form, label, type, value) {
  const wrap = make('label', '', label, form);
  const input = make('input', '', '', wrap);
  input.type = type;
  input.value = value;
  input.autocomplete = 'off';
  return input;
}

// Family: one tap opens the phone's own call screen.
const FAMILY_MOST = 3;
let family = savedList('daily-family');
function saveFamily(list) {
  family = list;
  store.set('daily-family', list);
  keepSaved();
  showFamily();
  backTo('family');
  $('family-note').textContent = savedList('daily-family').length === list.length ? '' : '이 휴대폰에 저장하지 못했어요. 가족에게 보여 주세요.';
}
function showFamily() {
  $('family').replaceChildren(...family.map(({ name, phone }) => {
    const link = make('a', 'kin');
    link.href = `tel:${phone}`;
    make('b', '', `📞 ${name}`, link);
    return link;
  }));
  const title = make('h2', '', family.length ? '언제든 곁에 있어요' : '이제 가까이 두세요');
  if (!family.length) title.prepend(make('b', '', '든든한 가족, '));
  $('family').prepend(title);
  makeButton('set', family.length ? '전화번호 고치기' : '📞 가족 전화번호 넣기', $('family'), editFamily);
}
function editFamily() {
  const box = $('family');
  box.replaceChildren();
  const form = make('form', 'guide', '', box);
  make('h3', '', '자주 거는 번호를 넣어 두세요', form);
  make('p', '', `${FAMILY_MOST}명까지 넣을 수 있어요. 번호는 이 휴대폰에만 저장돼요.`, form);
  warnPlace(form);
  const rows = Array.from({ length: FAMILY_MOST }, (_, i) => {
    const one = make('fieldset', '', '', form);
    make('legend', '', `${i + 1}번째`, one);
    const name = makeField(one, '이름', 'text', family[i]?.name ?? '');
    name.maxLength = 10;
    name.placeholder = '예: 큰딸';
    return { name, phone: makeField(one, '전화번호', 'tel', family[i]?.phone ?? '') };
  });
  make('p', '', '지우고 싶으면 그 칸의 글씨를 모두 지우세요.', form);
  const wrong = make('p', 'wrong', '', form);
  wrong.setAttribute('role', 'alert');
  make('button', 'ok', '저장하기', form).type = 'submit';
  makeButton('', '그만두기', form, () => { showFamily(); backTo('family'); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const list = [];
    for (const { name, phone } of rows) {
      const number = phone.value.replace(/[^\d+]/g, '');
      if (!number && !name.value.trim()) continue;
      const right = number.startsWith('010') ? number.length === 11 : /^(0\d{8,11}|\+\d{8,15})$/.test(number);
      if (!right || number.lastIndexOf('+') > 0) {
        wrong.textContent = number.startsWith('010') ? `010 번호는 숫자가 11개예요. 지금은 ${number.length}개예요. 다시 봐 주세요.` : '전화번호를 다시 봐 주세요. 010이나 지역번호부터 모두 넣어야 해요.';
        phone.focus();
        return;
      }
      list.push({ name: name.value.trim() || '가족', phone: number });
    }
    const lost = family.filter((one) => !list.some((kept) => kept.phone === one.phone)).map((one) => one.name);
    if (lost.length && !confirm(`${lost.join(', ')} 번호가 지워지거나 바뀌어요. 이대로 저장할까요?`)) return;
    saveFamily(list);
  });
}

// Medicine: only the times someone chose are shown, and the marks clear themselves for the next day.
const TIMES = ['아침', '점심', '저녁', '자기 전'];
let pillTimes = savedList('daily-pill-times').filter((time) => TIMES.includes(time));
const pillDay = () => dayNumber(new Date(Date.now() - 3 * 3600000)); // a pill after midnight still belongs to the evening before
let taken = store.get('daily-pills', null);
function takenToday() {
  if (taken?.day !== pillDay() || !taken.at) taken = { day: pillDay(), at: {} };
  return taken.at;
}
function showPills() {
  const box = $('pills');
  box.replaceChildren();
  if (!pillTimes.length) {
    makeButton('set', '💊 약 드신 것 표시하기', box, editPills);
    return;
  }
  make('h2', '', '💊 오늘 약 드셨어요?', box);
  make('p', '', '드신 뒤에 눌러 두세요. 잘못 누르셨으면 한 번 더 누르세요.', box);
  const at = takenToday();
  const row = make('div', 'times', '', box);
  for (const time of pillTimes) {
    const button = makeButton('', '', row, () => mark(time));
    button.dataset.time = time;
    button.setAttribute('aria-pressed', Boolean(at[time]));
    make('b', '', time, button);
    make('span', '', at[time] ? `✓ ${at[time]}에 드셨어요` : '아직 표시 안 했어요', button);
  }
  make('p', '', '깜빡하셨어도 한꺼번에 두 번 치를 드시지 마세요. 어떻게 할지는 약국에 물어보세요.', box);
  makeButton('set', '약 시간 고치기', box, editPills);
}
function mark(time) {
  const at = takenToday();
  // Undoing by accident could lead to a second dose, so it asks first.
  if (at[time] && !confirm(`${time} 약을 드셨다고 표시돼 있어요. 잘못 누르셨던 건가요?\n‘확인’을 누르면 표시가 지워져요.`)) return;
  if (at[time]) delete at[time];
  else at[time] = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' }).format(new Date());
  store.set('daily-pills', taken);
  showPills();
  if (JSON.stringify(store.get('daily-pills', null)) !== JSON.stringify(taken)) {
    const note = make('p', 'wrong', '이 휴대폰에 저장하지 못했어요. 앱을 닫으면 표시가 사라지니, 종이에 적어 두세요.', null);
    note.setAttribute('role', 'alert');
    $('pills').querySelector('.times').after(note);
  }
  document.querySelector(`#pills [data-time="${time}"]`).focus({ preventScroll: true });
}
function editPills() {
  const box = $('pills');
  box.replaceChildren();
  const form = make('form', 'guide', '', box);
  make('h3', '', '약은 언제 드세요?', form);
  make('p', '', '드시는 때를 모두 누르세요. 소리로 알려 드리지는 않아요.', form);
  warnPlace(form);
  const checks = TIMES.map((time) => {
    const label = make('label', 'check', '', form);
    const input = make('input', '', '', label);
    input.type = 'checkbox';
    input.checked = pillTimes.includes(time);
    make('span', '', time, label);
    return input;
  });
  make('button', 'ok', '저장하기', form).type = 'submit';
  makeButton('', '그만두기', form, () => { showPills(); backTo('pills'); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    pillTimes = TIMES.filter((_, i) => checks[i].checked);
    store.set('daily-pill-times', pillTimes);
    keepSaved();
    showPills();
    backTo('pills');
  });
}

showFamily();
showPills();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !$('pills').querySelector('form')) showPills(); // yesterday's marks must not look like today's
});

// The welcome: a greeting for the hour, and a pot that gains one flower on each day someone opens the app.
// Days away take nothing back. Seven flowers fill the pot, then a new colour starts.
const SPOTS = [[60, 30], [34, 40], [86, 40], [47, 58], [74, 58], [20, 64], [100, 64]];
const BLOOMS = [ // petal tip, petal, shade near the heart
  ['#ffc1dc', '#f2558f', '#b81e5f'], ['#fff0a3', '#ffb81c', '#e07a00'], ['#dccbff', '#9a6ce8', '#6231b5'], ['#ffd0b8', '#ff6f4d', '#cf3417'],
];
const BLOOMING = [ // under the pot, one for each number of open flowers: always what is blooming now
  '사랑이 피어나요', '웃음이 피어나요', '건강이 피어나요', '기쁨이 피어나요',
  '행복이 피어나요', '희망이 피어나요', '사랑도 건강도 활짝!',
];

function greetingFor(hour) {
  if (hour >= 5 && hour < 11) return '좋은 아침이에요';
  if (hour >= 11 && hour < 17) return '어서 오세요, 반가워요';
  if (hour >= 17 && hour < 21) return '편안한 저녁이에요';
  return '포근한 밤 보내세요';
}
const ring = (count, shape, from = 0) => Array.from({ length: count }, (_, i) => shape.replace('/>', ` transform="rotate(${from + i * 360 / count})"/>`)).join('');
function drawFlowers(days) {
  const open = (days - 1) % SPOTS.length + 1;
  const [tip, petal, shade] = BLOOMS[Math.floor((days - 1) / SPOTS.length) % BLOOMS.length];
  const size = 1.3 - open * 0.04; // a lone flower stands a little larger
  const head = `${ring(9, '<path fill="url(#petal-back)" d="M0 0C-6.5-5-5.5-14.5 0-15.5 5.5-14.5 6.5-5 0 0z"/>', 20)}${ring(9, '<path fill="url(#petal-front)" d="M0 0C-5-4-4.4-11 0-12 4.4-11 5-4 0 0z"/>')}
    <circle r="4.6" fill="#8a4b12"/><circle r="3.9" fill="#ffd23f"/>${ring(7, '<circle cy="-2.4" r="0.7" fill="#c47a10"/>')}`;
  const bud = `<path fill="${petal}" d="M0 3C-5 0-4-7 0-10 4-7 5 0 0 3z"/><path fill="${tip}" d="M0 2C-2-1-1.6-6 0-9 1.6-6 2-1 0 2z"/><path fill="#4f9a3d" d="M0 5C-6 3-5.5-2-4-4-2.5-1-1 0 0 1 1 0 2.5-1 4-4 5.5-2 6 3 0 5z"/>`;
  // Drawn from the back row to the front, each stalk swaying at its own pace.
  const stalks = [...SPOTS.keys()].sort((a, b) => SPOTS[a][1] - SPOTS[b][1]).map((i) => {
    const [x, y] = SPOTS[i];
    const side = x < 60 ? -1 : 1;
    const middle = [(60 + 3 * x) / 4, (92 + 2 * 84 + y) / 4 + 2];
    return `<g class="stalk" style="animation-duration:${3.2 + i * 0.37}s;animation-delay:${-i * 0.9}s"><path class="stem" d="M60 94Q${x} 84 ${x} ${y}"/>
      <path class="leaf" transform="translate(${middle[0]} ${middle[1]}) scale(${side} 1) rotate(-12)" d="M0 0C3-7 11-8 16-5 12 1 5 3 0 0z"/>
      <g transform="translate(${x} ${y}) scale(${i < open ? size : 1})">${i < open ? `<g class="bloom${i === open - 1 ? ' newest' : ''}">${head}</g>` : bud}</g></g>`;
  }).join('');
  const wing = '<path d="M0 0C-3-9-12-10-11-3-11 1-4 2 0 0zM0 0C-8 1-9 8-4 8-1 8 0 4 0 0z"/>';
  $('flower').innerHTML = `<svg viewBox="0 0 120 126" aria-hidden="true"><defs>
      <radialGradient id="petal-front" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="12"><stop offset="0.25" stop-color="${shade}"/><stop offset="0.6" stop-color="${petal}"/><stop offset="1" stop-color="${tip}"/></radialGradient>
      <radialGradient id="petal-back" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="16"><stop offset="0.4" stop-color="${shade}"/><stop offset="1" stop-color="${petal}"/></radialGradient>
      <linearGradient id="loose" x1="0.5" y1="1" x2="0.5" y2="0"><stop offset="0" stop-color="${shade}"/><stop offset="0.35" stop-color="${petal}"/><stop offset="1" stop-color="${tip}"/></linearGradient>
      <linearGradient id="clay"><stop offset="0" stop-color="#e8946a"/><stop offset="0.5" stop-color="#cf7247"/><stop offset="1" stop-color="#a9532f"/></linearGradient></defs>
    ${stalks}<path fill="url(#clay)" d="M38 96h44l-5 28H43z"/><path fill="#8f4526" opacity="0.35" d="M39 100h42l-1 4H40z"/><rect fill="url(#clay)" x="33" y="90" width="54" height="10" rx="3"/>
    <g class="fly"><g class="wings" fill="#ffb02e" stroke="#7a4a00" stroke-width="0.8">${wing}<g transform="scale(-1 1)">${wing}</g></g><path d="M0-4V6" stroke="#4a2c00" stroke-width="1.8" stroke-linecap="round"/></g></svg><span class="tap">눌러 보세요</span>`;
  return open;
}
// Petals lift off the flower and ride a light breeze across the card, behind the words and fainter there; nothing falls.
const PETALS = [ // an open one with a notched edge, and one seen from the side with its rim curled over
  '<path fill="url(#loose)" d="M0 11C-7 7-10-2-7-8-5-11.5-1.5-10.5 0-7.5 1.5-10.5 5-11.5 7-8 10-2 7 7 0 11z"/><path fill="none" stroke="#fff" stroke-opacity="0.45" stroke-width="0.7" stroke-linecap="round" d="M0 8Q-1.5 1-4-5M0 8V-3M0 8Q1.5 1 4-5"/>',
  '<path fill="url(#loose)" d="M-1 11C-9 5-8-6 0-11 5-6 7 4-1 11z"/><path fill="#fff" fill-opacity="0.4" d="M0-11C5-6 7 4-1 11 3 3 3-5 0-11z"/>',
];
function floatPetals() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { offsetLeft: left, offsetTop: top, offsetWidth: width } = $('flower');
  const far = $('hello').offsetWidth - left - width / 2;
  for (let i = 0; i < 14; i++) {
    const petal = make('i', 'petal', '', $('hello'));
    const size = 15 + i * 5 % 4 * 3;
    petal.innerHTML = `<svg viewBox="-11 -12 22 24" style="animation-duration:${1.3 + i % 4 * 0.25}s;animation-delay:${-i * 0.3}s">${PETALS[i % 3 ? 0 : 1]}</svg>`;
    petal.setAttribute('aria-hidden', 'true');
    petal.style.cssText = `width:${size}px;left:${left + (width - size) / 2}px;top:${top + width * 0.7}px`;
    const x = (i * 5 % 14) / 13 * (far + 30) - 45;
    const y = -width * (0.3 + (i * 9 % 14) / 13 * 0.65);
    const sway = i % 2 ? 9 : -9;
    const at = (part, lift, turn, size) => `translate(${x * part}px, ${y * lift + (part && part < 1 ? sway : 0)}px) rotate(${i * 47 + turn * (i % 2 ? 1 : -1)}deg) scale(${size})`;
    petal.animate([
      { transform: at(0, 0, 0, 0.3), opacity: 0 },
      { transform: at(0.2, 0.5, 35, 1), opacity: 0.85, offset: 0.2 },
      { transform: at(0.6, 0.75, 80, 1.15), opacity: x > width / 2 ? 0.22 : 0.7, offset: 0.6 },
      { transform: at(1, 1, 130, 0.8), opacity: 0 },
    ], { duration: 2800 + i % 5 * 250, delay: i * 55, easing: 'cubic-bezier(0.25, 0.6, 0.45, 1)', fill: 'both' }).onfinish = () => petal.remove();
  }
}
// A touched flower springs back and sends up love, health or warmth, whichever its words are about.
const FEELINGS = [
  { sign: '💗', words: '사랑을 보내요', glow: '255, 105, 160' },
  { sign: '🍀', words: '건강하시길 항상 바라요', glow: '90, 190, 90' },
  { sign: '☀️', words: '따뜻하게 안아 드려요', glow: '255, 170, 40' },
];
function answerTouch({ sign, words, glow }) {
  $('visits').textContent = `${sign} ${words}`;
  $('flower').querySelector('.tap').textContent = '한 번 더 톡!';
  $('flower').classList.add('touched');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $('flower').querySelector('svg').animate([{ transform: 'none' }, { transform: 'scale(1.08, 0.88)' }, { transform: 'scale(0.95, 1.08) rotate(-3deg)' }, { transform: 'scale(1.02, 0.98) rotate(2deg)' }, { transform: 'none' }], { duration: 650, easing: 'ease-out' });
  $('cheer').animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
  $('hello').animate([0.6, 0].map((strength) => ({ boxShadow: `0 4px 0 var(--under-soft), inset 0 0 36px 10px rgba(${glow}, ${strength})` })), { duration: 1600, easing: 'ease-out' });
  const { offsetLeft: left, offsetTop: top, offsetWidth: width } = $('flower');
  for (let i = 0; i < 9; i++) {
    const heart = make('i', 'heart', sign, $('hello'));
    heart.setAttribute('aria-hidden', 'true');
    heart.style.cssText = `left:${left + width / 2 - 9}px;top:${top + width * 0.55}px`;
    const x = (i - 4) * 10;
    const y = 16 - (i * 4 % 9) * 8;
    heart.animate([{ transform: 'scale(0.3)', opacity: 1 }, { transform: `translate(${x * 0.8}px, ${y}px) scale(1.15)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x}px, ${y - 14}px) scale(0.9)`, opacity: 0 }], { duration: 1100 + i * 50, easing: 'ease-out', fill: 'both' }).onfinish = () => heart.remove();
  }
}
// Room for the longest line, so the phone buttons below stay put while someone taps through them.
for (const words of CHEERS) make('p', 'room', words, $('words')).setAttribute('aria-hidden', 'true');

function welcome(now = new Date()) {
  const today = dayNumber(now);
  const before = store.get('daily-visits', null);
  const known = before && Number.isInteger(before.days) && before.days > 0;
  const isNew = !known || before.last !== today;
  const days = known ? before.days + (isNew ? 1 : 0) : 1;
  if (isNew) store.set('daily-visits', { last: today, days });
  $('greeting').textContent = greetingFor(Math.floor((now.getTime() / 3600000 + 9) % 24));
  const open = drawFlowers(days);
  $('visits').textContent = `${days === 1 ? '첫 꽃' : open === 1 ? '새 꽃' : `꽃 ${open}송이`} · ${BLOOMING[open - 1]}`;
  $('bloomed').hidden = open !== SPOTS.length; // only on the day the pot is full
  $('bloomed').textContent = '🌸 가족에게 꽃 소식 보내기';
  $('bloomed').onclick = () => send('꽃이 다 피었어요.\n오늘도 잘 지내고 있어요.', '', (text) => { $('bloomed').textContent = text; });
  if (isNew) floatPetals();
  let line = CHEERS.indexOf($('cheer').textContent); // -1 on a holiday, which has its own words
  $('flower').onclick = () => {
    line = (line + 1) % CHEERS.length;
    $('cheer').textContent = CHEERS[line];
    for (const old of document.querySelectorAll('.petal, .heart')) old.remove();
    floatPetals();
    answerTouch(FEELINGS[line % FEELINGS.length]);
  };
}
welcome();
document.addEventListener('visibilitychange', () => { if (!document.hidden) $('greeting').textContent = greetingFor(Math.floor((Date.now() / 3600000 + 9) % 24)); });

// A link to one card opens it once everything above it is in place, and again after the weather has pushed it down.
if (TABS[current].cards.includes(wantedCard)) {
  let moved = false;
  for (const name of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(name, () => { moved = true; }, { once: true, passive: true });
  openCard(wantedCard);
  firstWeather.then(() => { if (!moved) openCard(wantedCard); });
}