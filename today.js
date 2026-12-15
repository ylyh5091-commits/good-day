// Today's dates and weather. The location is asked for only when the button is pressed, and never leaves the phone.
const DAY = 86400000;

function lunarParts(date) {
  const format = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });
  if (format.resolvedOptions().calendar !== 'dangi') return null; // this browser lacks the calendar
  const part = (type) => format.formatToParts(date).find((p) => p.type === type).value;
  const month = part('month'); // a leap month reads like "4bis"
  return { leap: /bis/.test(month), month: parseInt(month, 10), day: Number(part('day')) };
}

// One warm line a day, in turn.
// In threes, love, health and warmth in turn: FEELINGS in mine.js follows this order.
const CHEERS = [
  '오늘도 와 주셔서 고마워요.\n보고 싶었어요.',
  '지금까지 참 애쓰셨어요.\n오늘은 쉬엄쉬엄하세요.',
  '천천히 가셔도 돼요.\n우리가 발맞춰 걸을게요.',
  '잘 지내시는 것만으로도\n가족에게 큰 힘이에요.',
  '밥은 드셨어요?\n따뜻한 국물 한 그릇 꼭 챙기세요.',
  '그때 잡아 주신 손,\n이제는 제가 잡아 드릴게요.',
  '부모님 웃음소리가\n우리 집 제일 좋은 소리예요.',
  '오늘은 좋아하는 노래\n한 곡 들어 보세요.',
  '모르는 건 몇 번이고 물어보세요.\n몇 번이고 알려 드릴게요.',
  '오늘 하루도 든든해요.\n곁에 계셔 주시니까요.',
  '아프면 참지 말고 말해 주세요.\n그래야 저희 마음도 놓여요.',
  '보고 싶은 사람에게\n먼저 전화 한 통 걸어 보세요.',
  '키워 주셔서 고맙습니다.\n오늘도 사랑해요.',
  '햇볕 좋은 시간에\n동네 한 바퀴 어떠세요?',
  '무슨 일이든 혼자 걱정 마세요.\n저희가 곁에 있어요.',
  '드시고 싶은 것 있으면\n언제든 말씀해 주세요.',
  '별일 없는 하루가\n제일 고마운 하루예요.',
  '뒤에는 늘 저희가 있어요.\n마음 푹 놓으세요.',
  '전화하실 때 미안해하지 마세요.\n목소리 들으면 참 좋아요.',
  '오늘은 누구보다 먼저\n나를 아껴 주세요.',
  '저희에게 큰 나무가 되어 주셨죠.\n이제는 저희에게 기대세요.',
  '어릴 때 해 주신 밥 냄새,\n지금도 그리워요.',
  '밥도 든든히, 옷도 든든히.\n마음까지 든든한 하루 되세요.',
  '힘드실 땐 힘들다고 하셔도 돼요.\n저희가 들어 드릴게요.',
];

function showToday(now = new Date()) {
  $('cheer').textContent = CHEERS[dayNumber(now) % CHEERS.length];
  $('solar').textContent = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'long' }).format(now);
  const lunar = lunarParts(now);
  $('lunar').textContent = lunar ? `음력 ${lunar.leap ? '윤' : ''}${lunar.month}월 ${lunar.day}일` : '';
  $('holiday').textContent = '';
  for (let days = 0; lunar && days < 300; days++) {
    const { leap, month, day } = lunarParts(new Date(now.getTime() + days * DAY));
    const name = leap ? '' : month === 1 && day === 1 ? '설날' : month === 8 && day === 15 ? '추석' : '';
    if (!name) continue;
    $('holiday').textContent = days === 0 ? `오늘은 ${name}이에요` : `${name}까지 ${days}일`;
    if (days === 0) $('cheer').textContent = name === '설날' ? '새해 복 많이 받으세요.\n올해도 건강하게 함께해요.' : '풍성한 한가위 보내세요.\n보름달처럼 환하게 웃으세요.';
    break;
  }
}

const REGIONS = {
  '서울·인천·경기': { 서울: [37.57, 126.98], 인천: [37.46, 126.71], 수원: [37.28, 127.03], 성남: [37.44, 127.14], 용인: [37.24, 127.18], 고양: [37.66, 126.83], 파주: [37.76, 126.77], 의정부: [37.74, 127.05], 평택: [36.99, 127.09], 이천: [37.28, 127.44] },
  강원: { 춘천: [37.88, 127.73], 원주: [37.35, 127.95], 강릉: [37.75, 128.87], 속초: [38.21, 128.59], 동해: [37.54, 129.11], 태백: [37.16, 128.99] },
  '대전·세종·충청': { 대전: [36.35, 127.38], 세종: [36.48, 127.29], 청주: [36.64, 127.49], 충주: [36.98, 127.93], 제천: [37.13, 128.19], 천안: [36.81, 127.15], 서산: [36.78, 126.45], 보령: [36.35, 126.6], 논산: [36.2, 127.08] },
  '광주·전라': { 광주: [35.15, 126.92], 전주: [35.82, 127.15], 군산: [35.98, 126.71], 정읍: [35.6, 126.92], 남원: [35.42, 127.39], 목포: [34.81, 126.39], 순천: [34.95, 127.49], 여수: [34.76, 127.66], 해남: [34.57, 126.6] },
  '대구·경북': { 대구: [35.87, 128.6], 포항: [36.03, 129.36], 경주: [35.84, 129.21], 구미: [36.11, 128.34], 안동: [36.57, 128.73], 영주: [36.82, 128.63], 울진: [36.99, 129.4] },
  '부산·울산·경남': { 부산: [35.18, 129.08], 울산: [35.54, 129.31], 창원: [35.23, 128.68], 진주: [35.18, 128.11], 통영: [34.85, 128.43], 거창: [35.69, 127.91] },
  제주: { 제주: [33.51, 126.52], 서귀포: [33.25, 126.56] },
};
const CITIES = Object.assign({}, ...Object.values(REGIONS));

// The listed city closest to a position, or null when it is far from all of them (abroad).
function nearestCity(lat, lon) {
  const away = ([y, x]) => Math.hypot((lat - y) * 111, (lon - x) * 89); // km, near enough at this latitude
  const [name, spot] = Object.entries(CITIES).reduce((best, one) => (away(one[1]) < away(best[1]) ? one : best));
  return away(spot) < 150 ? name : null;
}

const RAYS = Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M-2.5-15.5 0${i % 2 ? -21 : -25} 2.5-15.5Q0-14.5-2.5-15.5z"/>`).join('');
const SUN = `<defs><radialGradient id="sun-glow"><stop offset="0.45" stop-color="#ffe27a" stop-opacity="0.75"/><stop offset="1" stop-color="#ffd257" stop-opacity="0"/></radialGradient>
  <radialGradient id="sun-body" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#fff3a6"/><stop offset="0.55" stop-color="#ffd02e"/><stop offset="1" stop-color="#ff9f1a"/></radialGradient></defs>
  <g class="sun" transform="translate(32 32)"><circle class="glow" r="30" fill="url(#sun-glow)"/><g class="rays" fill="#ffc02e">${RAYS}</g><circle r="13.5" fill="url(#sun-body)"/>
  <g fill="#ff8f5a" opacity="0.6"><circle cx="-7.6" cy="3" r="2.2"/><circle cx="7.6" cy="3" r="2.2"/></g><g fill="#6b3a00"><circle class="eye" cx="-4.4" cy="-1.5" r="1.5"/><circle class="eye" cx="4.4" cy="-1.5" r="1.5"/></g><path fill="none" stroke="#6b3a00" stroke-width="1.7" d="M-4.6 3.4Q0 8 4.6 3.4"/></g>`;
const MOON = `<defs><linearGradient id="moon-body" x2="1" y2="1"><stop offset="0" stop-color="#fff8d6"/><stop offset="1" stop-color="#f7c95c"/></linearGradient></defs>
  <path fill="url(#moon-body)" d="M41 46A19 19 0 0 1 30 12a20 20 0 1 0 20 28 19 19 0 0 1-9 6z"/><g fill="#fff3bf"><path class="star" d="M46 10l1.6 4.4L52 16l-4.4 1.6L46 22l-1.6-4.4L40 16l4.4-1.6z"/><path class="star late" d="M55 26l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z"/></g>`;
const CLOUD = `<defs><linearGradient id="cloud-body" x2="0" y2="1"><stop offset="0.3" stop-color="#fff"/><stop offset="1" stop-color="#cfdcec"/></linearGradient></defs>
  <path class="cloud" fill="url(#cloud-body)" d="M20 50a10 10 0 0 1-1-20 14 14 0 0 1 27-2 11 11 0 0 1 0 22z"/>`;
const small = (shape) => `<g transform="translate(25 -8) scale(0.7)">${shape}</g>`;
const high = (shape) => `<g transform="translate(0 -10)">${shape}</g>`;
const fall = (name, path) => `<g class="${name}">${[20, 32, 44].map((x) => `<path d="M${x} 46${path}"/>`).join('')}</g>`;
const SKY = {
  clear: (day) => (day ? SUN : MOON),
  partly: (day) => small(day ? SUN : MOON) + CLOUD,
  cloudy: () => CLOUD,
  fog: () => high(CLOUD) + '<path class="fog" d="M12 48h40M18 56h28"/>',
  rain: () => high(CLOUD) + fall('rain', 'l-3 9'),
  snow: () => high(CLOUD) + fall('snow', 'v0.1'),
  storm: () => high(CLOUD) + '<path class="bolt" d="M34 38 25 50h7l-3 11 11-14h-7l4-9z"/>',
};

// WMO weather codes
function kindOf(code) {
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code <= 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return 'rain';
}

// One line that helps before going out; the most urgent thing wins.
function tipFor(w) {
  const now = kindOf(w.current.weather_code);
  if (now === 'storm') return '천둥번개가 쳐요. 실내가 안전해요';
  if (now === 'rain') return '지금 비가 와요. 우산 챙기세요';
  if (now === 'snow') return '지금 눈이 와요. 길 미끄럼 조심하세요';

  const from = w.hourly.time.findIndex((t) => t > w.current.time);
  const wet = w.hourly.precipitation_probability.findIndex((p, i) => i >= from && i < from + 12 && p >= 50);
  if (from >= 0 && wet >= 0) {
    const hour = Number(w.hourly.time[wet].slice(11, 13));
    const when = `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}시쯤`;
    const kind = kindOf(w.hourly.weather_code[wet]);
    const what = kind === 'snow' ? '눈' : kind !== 'rain' && w.hourly.temperature_2m[wet] <= 2 ? '비나 눈' : '비';
    return `${when} ${what} 올 수 있어요. 우산 챙기세요`;
  }
  const [max, min] = [w.daily.temperature_2m_max[0], w.daily.temperature_2m_min[0]];
  if (min <= -10) return '많이 추워요. 단단히 입으세요';
  if (max >= 33) return '무척 더워요. 물 자주 드세요';
  if (now === 'fog') return '안개가 꼈어요. 운전 조심하세요';
  if (max - min >= 12) return '일교차가 커요. 겉옷 챙기세요';
  if (min <= 0) return '쌀쌀해요. 따뜻하게 입으세요';
  return now === 'cloudy' ? '흐리지만 비 걱정은 없어요' : '나들이하기 좋은 하늘이에요';
}

// What to wear for the hours ahead, by the temperature it feels like (a bit warmer than young people dress).
const CLOTHES = [
  [28, '👕', '얇은 반소매에 챙 넓은 모자를 쓰세요'],
  [23, '👕', '반소매나 얇은 긴소매가 좋아요'],
  [20, '👔', '긴소매 하나면 딱 좋아요'],
  [17, '👔', '긴소매에 얇은 겉옷을 챙기세요'],
  [12, '🧥', '도톰한 겉옷이 좋아요'],
  [9, '🧥', '두툼한 점퍼에 긴 바지를 입으세요'],
  [5, '🧥', '내복에 두꺼운 외투를 입으세요'],
  [-5, '🧣', '내복에 패딩, 목도리까지 하세요'],
  [-Infinity, '🧤', '패딩에 모자, 장갑, 목도리까지 꼭 하세요'],
];
function wearFor(w) {
  const { time, apparent_temperature: feels, precipitation_probability: chance, weather_code: codes } = w.hourly;
  const [today, tomorrow] = w.daily.time;
  const hour = Number(w.current.time.slice(11, 13));
  const late = hour >= 20; // nobody dresses for tonight any more
  const day = late ? tomorrow : today;
  const from = late ? 8 : Math.max(hour, 8);
  const until = late ? 18 : Math.max(18, Math.min(hour + 3, 21));
  const hours = time.map((t, i) => i).filter((i) => time[i].slice(0, 10) === day && Number(time[i].slice(11, 13)) >= from && Number(time[i].slice(11, 13)) <= until);
  const felt = hours.map((i) => feels[i]);
  const low = Math.min(...felt);
  const high = Math.max(...felt);
  const [, icon, words] = CLOTHES.find(([least]) => (low + high) / 2 >= least);
  const wet = hours.some((i) => chance[i] >= 50);
  const snow = hours.some((i) => chance[i] >= 50 && kindOf(codes[i]) === 'snow');
  const extra = snow ? '신발은 바닥이 안 미끄러운 걸로요.'
    : wet ? '젖어도 괜찮은 신발을 신으세요.'
      : high - low >= 8 ? '낮에는 더우니 벗기 쉽게 입으세요.' : '';
  return { icon, text: `${late ? '내일은 ' : ''}${words}.${extra ? ` ${extra}` : ''}` };
}

const SKY_NAMES = { clear: '맑음', partly: '구름 조금', cloudy: '흐림', fog: '안개', rain: '비', snow: '눈', storm: '천둥번개' };
const weather = { city: '서울', shown: '', at: 0 };

async function loadWeather() {
  const { city } = weather;
  if (weather.shown === city && Date.now() - weather.at < 15 * 60000) return;
  const [latitude, longitude] = CITIES[city];
  const query = new URLSearchParams({
    latitude, longitude, timezone: 'Asia/Seoul', forecast_days: 2,
    current: 'temperature_2m,weather_code,is_day',
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min,weather_code',
  });
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const w = await res.json();
    if (city !== weather.city) return; // another city was picked meanwhile
    const degrees = (t) => `${Math.round(t) || 0}°`; // "|| 0" turns -0 into 0
    const { temperature_2m_min: min, temperature_2m_max: max, weather_code: codes } = w.daily;
    const now = kindOf(w.current.weather_code);
    $('sky').innerHTML = SKY[now](w.current.is_day === 1);
    $('temp').textContent = degrees(w.current.temperature_2m);
    $('range').textContent = `${SKY_NAMES[now]}\n최고 ${degrees(max[0])}\n최저 ${degrees(min[0])}`;
    $('advice').textContent = tipFor(w);
    const wear = wearFor(w);
    $('wear-icon').textContent = wear.icon;
    $('wear').textContent = wear.text;
    $('tomorrow').textContent = `내일은 ${SKY_NAMES[kindOf(codes[1])]}, 최고 ${degrees(max[1])}`;
    Object.assign(weather, { shown: city, at: Date.now() });
  } catch (err) {
    console.error(err);
    if (city !== weather.city) return;
    if (weather.shown) {
      weather.city = weather.shown; // keep what is on screen true to its label
      $('city').value = weather.shown;
    }
    $('advice').textContent = '날씨를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.';
  }
}

if (CITIES[store.get('daily-city', '')]) weather.city = store.get('daily-city', '');
$('city').append(...Object.entries(REGIONS).map(([region, cities]) => {
  const group = document.createElement('optgroup');
  group.label = region;
  group.append(...Object.keys(cities).map((name) => new Option(name)));
  return group;
}));
$('city').value = weather.city;
function pickCity(name) {
  weather.city = name;
  $('city').value = name;
  store.set('daily-city', name);
  loadWeather();
}
$('city').addEventListener('change', () => {
  $('place').textContent = '';
  pickCity($('city').value);
});
if (navigator.geolocation) {
  $('here').hidden = false;
  $('here').addEventListener('click', () => {
    $('place').textContent = '어디 계신지 찾고 있어요. ‘허용’을 눌러 주세요.';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const name = nearestCity(coords.latitude, coords.longitude);
      $('place').textContent = name ? `가장 가까운 ${name} 날씨예요.` : '가까운 지역을 못 찾았어요. 지역 이름을 눌러 골라 주세요.';
      if (name) pickCity(name);
    }, () => {
      $('place').textContent = '괜찮아요. 위의 지역 이름을 눌러 직접 골라 주세요.';
    }, { timeout: 15000, maximumAge: 600000 });
  });
}
const openedOn = dayNumber(new Date());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (dayNumber(new Date()) !== openedOn) location.reload(); // left open overnight: dates and last days start afresh
  else loadWeather();
});
if ('speechSynthesis' in window) {
  $('hear').hidden = false;
  $('hear').addEventListener('click', () => {
    const parts = ['greeting', 'solar', 'lunar', 'holiday'].map((id) => $(id).textContent);
    if (weather.shown) parts.push(`${weather.shown} 지금 기온 ${$('temp').textContent.replace('-', '영하 ').replace('°', '도')}`);
    parts.push($('advice').textContent, $('wear').textContent);
    for (const item of $('soon-list').children) parts.push(...[...item.children].map((el) => el.textContent.replace(' ·', ',')));
    parts.push($('cheer').textContent.replace('\n', ' '));
    read($('hear'), parts.filter(Boolean).map((s) => s.replace(/[.]$/, '')).join('. '));
  });
}
showToday();
const firstWeather = loadWeather();
