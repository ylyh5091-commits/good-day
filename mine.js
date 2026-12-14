// What people set up for themselves: family phone numbers and today's medicine. Both stay on this phone.
const savedList = (key) => { const list = store.get(key, []); return Array.isArray(list) ? list : []; };

// Closing a long form would leave the reader further down the page, so go back to what they just set up.
function backTo(id) {
  $(id).scrollIntoView({ block: 'center' });
  $(id).querySelector('a, button').focus({ preventScroll: true });
}
const keepSaved = () => navigator.storage?.persist?.().catch(() => {}); // asks the phone not to clear these by itself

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
  makeButton('set', family.length ? '전화번호 고치기' : '📞 가족 전화번호 넣기', $('family'), editFamily);
}
function editFamily() {
  const box = $('family');
  box.replaceChildren();
  const form = make('form', 'guide', '', box);
  make('h3', '', '자주 거는 번호를 넣어 두세요', form);
  make('p', '', `${FAMILY_MOST}명까지 넣을 수 있어요. 번호는 이 휴대폰에만 저장돼요.`, form);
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
      if (!/^(0\d{8,11}|\+\d{8,15})$/.test(number)) {
        wrong.textContent = '전화번호를 다시 봐 주세요. 010부터 모두 넣어야 해요.';
        phone.focus();
        return;
      }
      list.push({ name: name.value.trim() || '가족', phone: number });
    }
    saveFamily(list);
  });
}

// Medicine: only the times someone chose are shown, and the marks clear themselves for the next day.
const TIMES = ['아침', '점심', '저녁', '자기 전'];
let pillTimes = savedList('daily-pill-times').filter((time) => TIMES.includes(time));
const pillDay = () => dayNumber(new Date(Date.now() - 3 * 3600000)); // a pill after midnight still belongs to the evening before
let taken = store.get('daily-pills', null);
function takenToday() {
  if (taken?.day !== pillDay()) taken = { day: pillDay(), at: {} };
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
  make('p', '', '드신 뒤에 눌러 두세요.', box);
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
  document.querySelector(`#pills [data-time="${time}"]`).focus({ preventScroll: true });
}
function editPills() {
  const box = $('pills');
  box.replaceChildren();
  const form = make('form', 'guide', '', box);
  make('h3', '', '약은 언제 드세요?', form);
  make('p', '', '드시는 때를 모두 누르세요. 소리로 알려 드리지는 않아요.', form);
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

// A link to one card opens it once everything above it is in place, and again after the weather has pushed it down.
if (TABS[current].cards.includes(wantedCard)) {
  let moved = false;
  for (const name of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(name, () => { moved = true; }, { once: true, passive: true });
  openCard(wantedCard);
  firstWeather.then(() => { if (!moved) openCard(wantedCard); });
}