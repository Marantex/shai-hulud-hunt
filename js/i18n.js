(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  let lang = 'ru';
  try {
    if (localStorage.getItem('sw2-lang') === 'en') lang = 'en';
  } catch (e) { }

  const RU = {
    'Score': 'Очки',
    'Wave': 'Волна',
    'Hunt': 'Охота',
    'Best': 'Рекорд',
    'Hunger': 'Голод',
    'Boost': 'Разгон',
    'Spice Fortress': 'Спайсовая крепость',
    'The Spice Fortress': 'Спайсовая крепость',
    'Toggle sound': 'Звук',
    'Pause': 'Пауза',
    'Toggle full screen': 'Во весь экран',
    'Arrows / WASD — steer · Space — boost': 'Стрелки / WASD — движение · Пробел — разгон',
    'P / Esc — pause · F — FPS · M — sound': 'P / Esc — пауза · F — FPS · M — звук',
    'Left thumb — drag to steer': 'Левый палец — ведите, чтобы рулить',
    'Right thumb — hold to boost': 'Правый палец — держите для разгона',
    '❚❚ button — pause': 'Кнопка ❚❚ — пауза',
    'Burst from the sand to devour prey above': 'Вырывайтесь из песка и пожирайте добычу',
    'Avoid mines and bombs · keep your hunger fed': 'Избегайте мин и бомб · не голодайте',
    "Fill each wave's hunt quota · conquer 10 waves": 'Выполняйте план охоты · пройдите 10 волн',
    'Records': 'Рекорды',
    'pts': 'очк.',
    'combo': 'комбо',
    'wave': 'волна',
    'Begin the hunt': 'Начать охоту',
    'The desert has claimed its own': 'Пустыня забрала своё',
    'Top combo': 'Лучшее комбо',
    'New record!': 'Новый рекорд!',
    'Hunt again': 'Охотиться снова',
    'The desert bows to Shai-Hulud': 'Пустыня склоняется перед Шай-Хулудом',
    'Ten waves survived. The invaders flee, the spice is yours — you rule Arrakis.': 'Десять волн позади. Захватчики бегут, спайс ваш — вы правите Арракисом.',
    'Survival bonus': 'Бонус за выживание',
    'Paused': 'Пауза',
    'Press P or click to resume': 'Нажмите P или кликните, чтобы продолжить',
    'Tap to resume': 'Коснитесь, чтобы продолжить',
    'Choose an evolution': 'Выберите эволюцию',
    'cleared': 'пройдена',
    'Press': 'Клавиша',
    'Boss': 'Босс',
    'Rotate your device': 'Поверните устройство',
    'Shai-Hulud plays best in landscape': 'Шай-Хулуду лучше в горизонтальном режиме',
    'Play in portrait': 'Играть вертикально',
    'Victory!': 'Победа!',
    'Escort launched': 'Эскорт в воздухе',
    '+1 life': '+1 жизнь',
    'Shield absorbed the hit': 'Щит принял удар',
    'Boost into its engines from below': 'Бейте в двигатели снизу на разгоне',
    'Sandstorm!': 'Песчаная буря!',
    'Prey is slowed · points ×1.5': 'Добыча замедлена · очки ×1,5',
    'The storm has passed': 'Буря утихла',
    'Frenzy is over': 'Ярость прошла',
    'Spice hoard': 'Жила спайса',
    'Ancient Bone': 'Древняя кость',
    'Spice Frenzy!': 'Спайс-ярость!',
    'Endless boost · points ×2': 'Бесконечный разгон · очки ×2',
    'Sand Shield · blocks one hit': 'Песчаный щит · держит один удар',
    'Tremor! Prey is frozen in fear': 'Дрожь земли! Добыча оцепенела',
    'Shockwave ready · surface to unleash': 'Ударная волна · вынырните!',
    'Shockwave!': 'Ударная волна!',
    'destroyed': 'уничтожено',
    'Rigged!': 'Заминировано!',
    'Combo': 'Комбо',
    'Height': 'Высота',
    'Storm': 'Буря',
    'Tank crushed!': 'Танк раздавлен!',
    'Probe': 'Зонд',
    'Armor! Boost to crush tanks': 'Броня! Давите танки на разгоне',
    'Drilled!': 'Под буром!',
    'Starving!': 'Голод!',
    'Hunt complete!': 'Охота выполнена!',
    'Hunter tanks are coming': 'Идут танки-охотники',
    'Seismic probes deployed': 'Установлены сейсмозонды',
    'Mortar barrage!': 'Миномётный обстрел!',
    'Drill incoming!': 'Бур идёт!',
    'Engine destroyed!': 'Двигатель уничтожен!',
    'Engine hit!': 'Попадание в двигатель!',
    'The fortress burns! Bite the bridge!': 'Крепость горит! Кусайте мостик!',
    'Too slow! Boost into the engines': 'Слишком медленно! Бейте в двигатели на разгоне',
    'Fortress destroyed!': 'Крепость уничтожена!',
    'Bridge hit!': 'Попадание в мостик!',
    'Double!': 'Дубль!',
    'Triple!': 'Трипл!',
    'Feast!': 'Пир!',
    'Close call': 'На волоске',
    'Big air': 'Высокий прыжок',
    'Wall bounce': 'Отскок от стены',
    'Deep Lungs': 'Глубокие лёгкие',
    'Boost lasts 35% longer': 'Разгон длится на 35% дольше',
    'Iron Gut': 'Железный желудок',
    'Hunger drains 25% slower': 'Голод растёт на 25% медленнее',
    'Spring Coil': 'Пружина',
    'Leap 15% higher': 'Прыжок на 15% выше',
    'Glutton': 'Обжора',
    'Prey feeds you 30% more': 'Добыча насыщает на 30% больше',
    'Regrowth': 'Регенерация',
    'Regrow a lost segment: +1 life': 'Отрастить сегмент: +1 жизнь',
    'STATIC': 'ПОМЕХИ'
  };

  const KEYS = Object.keys(RU).sort((a, b) => b.length - a.length);
  
  function esc(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  
  const RX = KEYS.map(k => new RegExp('(^|[^A-Za-z])' + esc(k) + '(?![A-Za-z])', 'g'));

  function t(s) {
    if (lang === 'en' || typeof s !== 'string') return s;
    if (RU[s] !== undefined) return RU[s];
    for (let i = 0; i < RX.length; i++) {
      s = s.replace(RX[i], (m, pre) => pre + RU[KEYS[i]]);
    }
    return s;
  }

  function apply() {
    const orig = apply.orig || (apply.orig = new WeakMap());
    
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while (node = walker.nextNode()) {
      const parent = node.parentNode;
      if (!parent) continue;
      const nodeName = parent.nodeName;
      if (nodeName === 'SCRIPT' || nodeName === 'STYLE') continue;
      if (node.nodeValue.trim() === '') continue;
      
      if (!orig.has(node)) {
        orig.set(node, node.nodeValue);
      }
      
      const src = orig.get(node);
      const m = src.match(/^(\s*)([\s\S]*?)(\s*)$/);
      node.nodeValue = m[1] + t(m[2]) + m[3];
    }
    
    const ariaEls = document.querySelectorAll('[aria-label]');
    for (let i = 0; i < ariaEls.length; i++) {
      const el = ariaEls[i];
      if (!el.dataset.ariaEn) {
        el.dataset.ariaEn = el.getAttribute('aria-label');
      }
      el.setAttribute('aria-label', t(el.dataset.ariaEn));
    }
    
    document.documentElement.lang = lang;
    
    const btn = document.getElementById('lang-btn');
    if (btn) {
      btn.textContent = lang === 'en' ? 'Русский' : 'English';
    }
  }

  function getLang() {
    return lang;
  }

  function setLang(l) {
    lang = l === 'ru' ? 'ru' : 'en';
    try {
      localStorage.setItem('sw2-lang', lang);
    } catch (e) { }
    apply();
  }

  SW.i18n = {
    t: t,
    setLang: setLang,
    getLang: getLang,
    apply: apply
  };

  apply();
  
  const btn = document.getElementById('lang-btn');
  if (btn) {
    btn.addEventListener('click', function () {
      setLang(lang === 'en' ? 'ru' : 'en');
    });
  }
})();