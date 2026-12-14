import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(pointer: fine)').matches;
const root = document.documentElement;
root.classList.add('js');

/* ---------- Нова сторінка завжди відкривається зверху ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
ScrollTrigger.clearScrollMemory('manual');
const anchored = () => location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
let touched = false;
['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((t) => window.addEventListener(t, () => { touched = true; }, { once: true, passive: true }));
const toTop = () => { if (touched || anchored()) return; window.scrollTo(0, 0); root.scrollTop = 0; document.body.scrollTop = 0; lenis?.scrollTo(0, { immediate: true, force: true }); };

/* ---------- Плавная прокрутка ---------- */
let lenis = null;
// Плавна прокрутка тільки з мишею: на телефоні рідна прокрутка швидша і звичніша
// Бібліотека довантажується окремо, щоб не гальмувати перший екран
if (!reduce && fine) {
  import('lenis').then(({ default: Lenis }) => {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', navBg);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  });
}
toTop();
requestAnimationFrame(toTop);
window.addEventListener('load', () => { toTop(); setTimeout(toTop, 120); ScrollTrigger.refresh(); });
document.fonts?.ready.then(toTop);
window.addEventListener('pageshow', (e) => { if (e.persisted) toTop(); });

/* ---------- Меню отримує темний фон після початку прокрутки ---------- */
const navEl = document.querySelector('.nav');
const navBg = () => navEl.classList.toggle('scrolled', (lenis ? lenis.scroll : window.scrollY) > 20);
window.addEventListener('scroll', navBg, { passive: true });
navBg();

/* ---------- Мобильное меню ---------- */
const burger = document.querySelector('.burger');
const menu = document.getElementById('menu');
function setMenu(open) {
  root.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
  menu.setAttribute('aria-hidden', String(!open));
  menu.querySelectorAll('a').forEach((a) => (a.tabIndex = open ? 0 : -1));
  if (lenis) open ? lenis.stop() : lenis.start();
}
burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Переходы по якорям ---------- */
document.querySelectorAll('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  })
);

/* ---------- Нижняя кнопка на телефоне: видна сразу, прячется только у формы ---------- */
const sticky = document.querySelector('.sticky-cta');
sticky.classList.add('show');
new IntersectionObserver((es) => es.forEach((e) => sticky.classList.toggle('show', !e.isIntersecting)))
  .observe(document.getElementById('book'));

/* ---------- Заставка и первый экран ---------- */
// Заставка тільки на головній і тільки при першому відкритті за сесію
let seenLoader = false;
try { seenLoader = sessionStorage.getItem('dm-loader') === '1'; sessionStorage.setItem('dm-loader', '1'); } catch (e) {}
const loader = document.querySelector('.loader');
const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
if (reduce || seenLoader) loader?.remove();
if (!reduce) {
  if (loader && !seenLoader) {
    intro
      .from('.loader-word span', { yPercent: 110, duration: 0.5, stagger: 0.025 })
      .from('.loader-sub', { opacity: 0, duration: 0.3 }, '-=0.3')
      .to(loader, { yPercent: -100, duration: 0.6, ease: 'power4.inOut', delay: 0.1 })
      .set(loader, { display: 'none' });
  }
  if (document.querySelector('.hero h1')) {
    intro
      .from('.hero h1 .line > span', { yPercent: 110, duration: 1.2, stagger: 0.14 }, loader && !seenLoader ? '-=0.35' : 0.15)
      .from('[data-fade]', { opacity: 0, y: 24, duration: 1, stagger: 0.08 }, '-=0.8');
    if (document.querySelector('.hero-photo img')) intro.from('.hero-photo img', { scale: 1.25, duration: 1.8 }, '<');
    // Фото-доказ: падає на стіл, «бац» печатка, потім бірка
    const ev = document.querySelector('[data-evidence]');
    if (ev) {
      intro
        .from(ev, { y: -120, rotation: -16, scale: 1.1, opacity: 0, duration: 1.1, ease: 'power3.out' }, '<0.1')
        .from(ev.querySelector('.stamp'), { scale: 2.6, opacity: 0, duration: 0.2, ease: 'power4.in' }, '-=0.45')
        .to(ev, { x: 5, duration: 0.04, yoyo: true, repeat: 3, ease: 'none' })
        .set(ev, { x: 0 })
        .from(ev.querySelector('.ev-tag'), { rotation: -70, opacity: 0, duration: 1.2, ease: 'elastic.out(1, 0.4)' }, '+=0.05');
    }
  }
}

/* ---------- «Дрожащие» буквы: слово перебирает символы и собирается ---------- */
const word = document.querySelector('[data-scramble]');
if (word && !reduce) {
  const final = word.textContent;
  const pool = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЮЯабвгдежзийклмнопрстуфхцчшщюяєіїґ?!#%';
  document.fonts.ready.then(() => { word.style.width = `${word.getBoundingClientRect().width}px`; });
  const scramble = (time = 0.9) => {
    const st = { p: 0 };
    gsap.to(st, {
      p: 1, duration: time, ease: 'none',
      onUpdate: () => {
        word.textContent = [...final].map((ch, i) => (i / final.length < st.p ? ch : pool[(Math.random() * pool.length) | 0])).join('');
      },
      onComplete: () => { word.textContent = final; },
    });
  };
  intro.call(() => scramble(1), null, '-=0.6');
  // Время от времени слово «вздрагивает», будто кто-то врёт
  const twitch = () => { scramble(0.5); gsap.delayedCall(4 + Math.random() * 3, twitch); };
  gsap.delayedCall(5, twitch);
  word.addEventListener('pointerenter', () => scramble(0.6));
}

/* ---------- Прожектор за курсором ---------- */
const hero = document.querySelector('[data-spot]');
if (hero && fine && !reduce) {
  const spot = { x: 0.7, y: 0.4 };
  const set = () => {
    hero.style.setProperty('--sx', `${spot.x * 100}%`);
    hero.style.setProperty('--sy', `${spot.y * 100}%`);
  };
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    gsap.to(spot, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, duration: 0.8, ease: 'power3.out', onUpdate: set });
  });
}

/* ---------- Кнопки, которые тянутся к курсору ---------- */
if (fine && !reduce) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' }));
  });
}

/* ---------- Анимации при прокрутке ---------- */
if (!reduce) {
  // Заголовки секций проявляются построчно
  document.querySelectorAll('h2.split').forEach((h) => {
    gsap.from(h, { yPercent: 30, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });

  // Блоки поднимаются по очереди
  ScrollTrigger.batch('[data-rise]', {
    start: 'top 90%',
    onEnter: (els) => gsap.from(els, { y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }),
  });

  // Фото А: «Проявка» — темно-червоний кадр повільно проявляється при прокрутці
  document.querySelectorAll('[data-develop]').forEach((fig) => {
    const img = fig.querySelector('img');
    const st = { trigger: fig, start: 'top 92%', end: 'center 55%', scrub: 1 };
    gsap.fromTo(fig, { '--dev': 0.95 }, { '--dev': 0, ease: 'none', scrollTrigger: st });
    // На телефоні без розмиття: фільтр, що змінюється на кожен кадр, гальмує прокрутку
    if (fine) gsap.fromTo(img, { filter: 'grayscale(1) contrast(1.2) brightness(.15) blur(8px)', scale: 1.12 },
      { filter: 'grayscale(1) contrast(1.2) brightness(.8) blur(0px)', scale: 1, ease: 'none', scrollTrigger: { ...st } });
    else gsap.fromTo(img, { scale: 1.12, opacity: 0.35 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { ...st } });
  });

  // Фото Б: «Прожектор» — світло розкривається колом, як «місто прокидається»
  document.querySelectorAll('[data-spotlight]').forEach((fig) => {
    gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 80%' }, delay: fig.closest('.hero') ? 0.6 : 0 })
      .set(fig, { '--glow': 1 })
      .fromTo(fig, { clipPath: 'circle(0% at 50% 40%)' }, { clipPath: 'circle(8% at 50% 40%)', duration: 0.5, ease: 'power2.out' })
      .to(fig, { clipPath: 'circle(80% at 50% 40%)', duration: 1.8, ease: 'power3.inOut' }, '+=0.35')
      .from(fig.querySelector('img'), { scale: 1.2, duration: 2.2, ease: 'power3.out' }, '<')
      .to(fig, { '--glow': 0, duration: 1.2 }, '-=1');
  });

  // Фото раскрываются как занавес
  document.querySelectorAll('.reveal-img').forEach((fig) => {
    gsap.from(fig, { clipPath: 'inset(100% 0 0 0)', duration: 1.5, ease: 'power4.inOut', scrollTrigger: { trigger: fig, start: 'top 85%' } });
    gsap.from(fig.querySelector('img'), { scale: 1.3, duration: 1.9, ease: 'power3.out', scrollTrigger: { trigger: fig, start: 'top 85%' } });
  });

  // Манифест закрашивается словами по мере прокрутки
  const scrub = document.querySelector('.scrub');
  if (scrub) {
    scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
    gsap.fromTo(scrub.children, { opacity: 0.14 }, {
      opacity: 1, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: scrub, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  }

  // Газетна вирізка лягає на стіл
  document.querySelectorAll('[data-clip]').forEach((el) =>
    gsap.from(el, { y: 90, rotation: 14, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
  );

  // Досьє: дані друкуються, як на машинці
  const dossier = document.querySelector('[data-dossier]');
  if (dossier) {
    const dds = [...dossier.querySelectorAll('dd')];
    const texts = dds.map((d) => d.textContent);
    dds.forEach((d) => { d.textContent = '\u00a0'; });
    const tl = gsap.timeline({ scrollTrigger: { trigger: dossier, start: 'top 70%' } });
    tl.from(dossier, { y: 60, opacity: 0, duration: 1, ease: 'power3.out' });
    dds.forEach((d, i) => {
      const st = { n: 0 };
      tl.to(st, {
        n: texts[i].length, duration: texts[i].length * 0.045, ease: 'none',
        onStart: () => d.classList.add('typing'),
        onUpdate: () => { d.textContent = texts[i].slice(0, Math.round(st.n)) || '\u00a0'; },
        onComplete: () => { d.textContent = texts[i]; d.classList.remove('typing'); },
      }, i ? '+=0.12' : '-=0.3');
    });
    tl.from(dossier.querySelector('.dossier-stamp'), { scale: 2.4, opacity: 0, duration: 0.3, ease: 'power4.in' }, '+=0.2')
      .to(dossier, { x: 4, duration: 0.05, yoyo: true, repeat: 3, ease: 'none' })
      .set(dossier, { x: 0 });
  }

  // Фішки казино: по черзі виїжджають на «стіл», розкладаються навколо нього і далі повільно їдуть по колу.
  // Текст завжди рівний і їде під своєю фішкою.
  const table = document.querySelector('[data-table]');
  if (table) {
    const items = [...table.querySelectorAll('.chip-item')];
    const R = () => parseFloat(getComputedStyle(table).getPropertyValue('--R'));
    const orbit = { o: 0 };
    const angles = items.map((it) => ({ fin: parseFloat(it.style.getPropertyValue('--a')), a: 0 }));
    const putAll = () => {
      const r = R();
      items.forEach((it, i) => {
        const rad = ((angles[i].a + orbit.o) * Math.PI) / 180;
        gsap.set(it, { x: Math.cos(rad) * r, y: Math.sin(rad) * r });
      });
    };
    items.forEach((it, i) => { gsap.set(it, { transform: 'none' }); angles[i].a = angles[i].fin - 400; });
    putAll();
    const end = 2.9;
    const tl = gsap.timeline({ scrollTrigger: { trigger: table, start: 'top 65%' } });
    tl.from(table.querySelector('.table-ring'), { scale: 0.5, opacity: 0, duration: 0.7, ease: 'power3.out' });
    items.forEach((it, i) => {
      const t0 = 0.4 + i * 0.45;
      tl.from(it.querySelectorAll('.chip, h3'), { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(2)' }, t0)
        .to(angles[i], { a: angles[i].fin, duration: end - t0, ease: 'power2.out', onUpdate: putAll }, t0)
        .from(it.querySelector('.chip'), { rotation: -540, duration: end - t0, ease: 'power2.out' }, t0);
    });
    tl.from([...items.map((it) => it.querySelector('p')), ...document.querySelectorAll('.chip-notes li')], { opacity: 0, y: 12, duration: 0.6, stagger: 0.12, ease: 'power2.out' }, end + 0.05);
    // Після зупинки: повільне коло (один оберт за хвилину) і повільне обертання самих фішок
    const drift = gsap.timeline({ paused: true, repeat: -1 })
      .to(orbit, { o: 360, duration: 60, ease: 'none', onUpdate: putAll }, 0)
      .to(items.map((it) => it.querySelector('.chip')), { rotation: '+=360', duration: 20, ease: 'none', repeat: 2 }, 0);
    tl.call(() => drift.play(), null, end + 0.6);
    ScrollTrigger.create({ trigger: table, start: 'top bottom', end: 'bottom top', onToggle: (st) => { if (tl.progress() === 1) st.isActive ? drift.play() : drift.pause(); } });
    window.addEventListener('resize', putAll);
  }

  // Вечір: карти роздаються з двох боків
  document.querySelectorAll('.deal-card').forEach((c, i) => {
    const side = i % 2 ? 1 : -1;
    gsap.from(c, { x: () => side * window.innerWidth * 0.6, rotation: side * 28, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 88%' } });
  });

  // Сенсація: газета прилітає з обертанням, як у старому кіно
  const paper = document.querySelector('[data-paper]');
  if (paper) {
    gsap.timeline({ scrollTrigger: { trigger: paper.parentElement, start: 'top 60%' } })
      .fromTo(paper, { scale: 0.06, rotation: 1077, opacity: 0 }, { scale: 1, rotation: -3, opacity: 1, duration: 1.6, ease: 'power3.out' })
      .from(paper.querySelector('.paper-head'), { scale: 1.3, duration: 0.5, ease: 'back.out(3)' }, '-=0.35');
  }

  // Чек друкується
  const bill = document.querySelector('[data-bill]');
  if (bill) {
    gsap.timeline({ scrollTrigger: { trigger: bill, start: 'top 75%' } })
      .from(bill.querySelector('.bill-shadow'), { yPercent: -101, duration: 1.8, ease: 'steps(14)' })
      .from(bill.querySelectorAll('.bill-rows li, .bill-total'), { opacity: 0, duration: 0.3, stagger: 0.15 }, '-=1.2');
  }

  // Корпоратив: квиток-запрошення вилітає і лягає на стіл
  const ticket = document.querySelector('[data-ticket]');
  if (ticket) gsap.from(ticket, { y: 120, rotation: 8, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: ticket, start: 'top 85%' } });

  // Тімбілдинг: пункти розбору відмічаються галочками по черзі
  const debrief = document.querySelector('[data-debrief]');
  if (debrief) {
    gsap.timeline({ scrollTrigger: { trigger: debrief, start: 'top 75%' } })
      .from(debrief, { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out' })
      .from(debrief.querySelectorAll('.tick'), { '--tk': 0, duration: 0.35, stagger: 0.3, ease: 'back.out(3)' }, '-=0.2');
  }

  // Карты ролей раздаются веером
  if (document.querySelector('.cards')) gsap.from('.card', {
    y: 120, rotation: (i) => (i - 2) * 8, opacity: 0, duration: 1.2, stagger: 0.09, ease: 'power3.out',
    scrollTrigger: { trigger: '.cards', start: 'top 85%' },
  });

  // Линия шагов прорисовывается
  if (document.querySelector('.steps')) gsap.from('.steps', { '--line': 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 85%', end: 'bottom 85%', scrub: true } });

  // Огромное слово в первом экране уезжает при прокрутке
  if (document.querySelector('.hero-bg')) gsap.to('.hero-bg', { xPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // Логотип в подвале проявляется
  if (document.querySelector('.footer-word')) gsap.from('.footer-word', { yPercent: 60, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: '.footer', start: 'top 95%' } });
}

/* ---------- Дошка детектива: червона нитка між записками ---------- */
const board = document.querySelector('[data-board]');
if (board) {
  const path = board.querySelector('.board-string path');
  const notes = [...board.querySelectorAll('.note')];
  let len = 0, progress = reduce ? 1 : 0;
  const draw = () => {
    // Центр кнопки з урахуванням нахилу записки
    const pts = notes.map((n) => {
      const pin = n.querySelector('.pin');
      const w = n.offsetWidth, h = n.offsetHeight;
      const a = (parseFloat(getComputedStyle(n).getPropertyValue('--r')) * Math.PI) / 180;
      const dx = pin.offsetLeft + pin.offsetWidth / 2 - w / 2, dy = pin.offsetTop + pin.offsetHeight / 2 - h / 2;
      return [n.offsetLeft + w / 2 + dx * Math.cos(a) - dy * Math.sin(a), n.offsetTop + h / 2 + dx * Math.sin(a) + dy * Math.cos(a)];
    });
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      d += ` Q${(x0 + x1) / 2},${Math.max(y0, y1) + 22} ${x1},${y1}`;
    }
    path.setAttribute('d', d);
    len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len * (1 - progress);
  };
  draw();
  document.fonts.ready.then(draw);
  window.addEventListener('resize', draw);
  if (!reduce) {
    gsap.from(notes, { y: -50, opacity: 0, duration: 0.9, stagger: 0.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: board, start: 'top 80%' } });
    ScrollTrigger.create({
      trigger: board, start: 'top 85%', end: matchMedia('(max-width: 1000px)').matches ? 'bottom 70%' : 'center 60%', scrub: 1,
      onUpdate: (st) => { progress = st.progress; path.style.strokeDashoffset = len * (1 - progress); },
    });
  }
}

/* ---------- Лупа: шукаємо Артура серед гравців ---------- */
const loupe = document.querySelector('[data-loupe]');
if (loupe) {
  const img = loupe.querySelector('img');
  const lens = loupe.querySelector('.lens');
  const target = { x: 0.55, y: 0.355 }; // де сидить Артур на фото
  const zoom = 2.2;
  const pos = { x: 0.2, y: 0.6 };
  const place = () => {
    const w = loupe.clientWidth, h = loupe.clientHeight, lw = lens.offsetWidth;
    lens.style.left = `${pos.x * w}px`;
    lens.style.top = `${pos.y * h}px`;
    lens.style.backgroundImage = `url(${img.currentSrc || img.src})`;
    lens.style.backgroundSize = `${w * zoom}px ${h * zoom}px`;
    lens.style.backgroundPosition = `${lw / 2 - pos.x * w * zoom}px ${lw / 2 - pos.y * h * zoom}px`;
    loupe.classList.toggle('is-found', Math.hypot((pos.x - target.x) * w, (pos.y - target.y) * h) < lw * 0.3);
  };
  place();
  window.addEventListener('resize', place);
  let wander = null;
  if (reduce) { pos.x = target.x; pos.y = target.y; place(); }
  else {
    // Сама шукає: кілька хибних місць, потім знаходить Артура і зупиняється
    wander = gsap.timeline({ repeat: -1, repeatDelay: 0.4, delay: 1.2, defaults: { duration: 1.2, ease: 'power2.inOut', onUpdate: place } })
      .to(pos, { x: 0.25, y: 0.42 })
      .to(pos, { x: 0.78, y: 0.4 }, '+=0.3')
      .to(pos, { x: 0.36, y: 0.62 }, '+=0.3')
      .to(pos, { x: target.x, y: target.y }, '+=0.3')
      .to(pos, { x: target.x, y: target.y, duration: 2.6 });
    if (fine) {
      loupe.addEventListener('pointermove', (e) => {
        wander?.kill(); wander = null;
        const r = loupe.getBoundingClientRect();
        gsap.to(pos, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, duration: 0.35, ease: 'power3.out', onUpdate: place });
      });
    }
  }
}

/* ---------- Кіноплівка: фото на весь екран ---------- */
const lb = document.querySelector('.lb');
if (lb) {
  const frames = [...document.querySelectorAll('.frame:not([aria-hidden])')];
  const big = lb.querySelector('.lb-img');
  const cap = lb.querySelector('.lb-cap');
  let cur = 0;
  const show = (i) => {
    cur = (i + frames.length) % frames.length;
    const src = frames[cur].querySelector('img').getAttribute('src');
    const text = frames[cur].querySelector('.frame-cap').textContent;
    big.style.opacity = '0';
    setTimeout(() => { big.src = src; big.alt = text; cap.textContent = text; big.style.opacity = '1'; }, 180);
  };
  const open = (i) => { show(i); lb.showModal(); root.classList.add('lb-open'); lenis?.stop(); };
  const close = () => lb.close();
  lb.addEventListener('close', () => { root.classList.remove('lb-open'); lenis?.start(); if (!document.activeElement?.matches(':focus-visible')) document.activeElement?.blur(); });
  document.querySelectorAll('.frame').forEach((f) => f.addEventListener('click', () => open(Number(f.dataset.i))));
  lb.querySelector('.lb-prev').addEventListener('click', () => show(cur - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(cur + 1));
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  // Свайп пальцем
  let x0 = null;
  lb.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  lb.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  });
}

/* ---------- Карты ролей переворачиваются ---------- */
document.querySelectorAll('.card').forEach((c) => {
  c.addEventListener('click', () => c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'));
});

/* ---------- Форма заявки ---------- */
const form = document.getElementById('lead');
// На сторінці формату форма одразу знає, який формат обрано
const pageFormat = document.querySelector('.hero [data-format]');
if (pageFormat) form.elements.namedItem('format').value = pageFormat.dataset.format;
document.querySelectorAll('[data-format]').forEach((a) =>
  a.addEventListener('click', () => { form.elements.namedItem('format').value = a.dataset.format; })
);
form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const msg = form.querySelector('.form-msg');
  const data = Object.fromEntries(new FormData(form));
  // Гостей «від … до …»: іноді точну кількість ще не знають
  const gf = (data.guests_from || '').trim(), gt = (data.guests_to || '').trim();
  data.guests = gf && gt ? (gf === gt ? gf : `${gf}–${gt}`) : gf ? `від ${gf}` : gt ? `до ${gt}` : '';
  delete data.guests_from; delete data.guests_to;
  if (!data.name?.trim() || !data.contact?.trim()) { msg.textContent = 'Вкажіть, будь ласка, імʼя та контакт.'; return; }
  const btn = form.querySelector('button');
  btn.disabled = true; msg.textContent = 'Надсилаємо…';
  try {
    const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error();
    form.reset(); msg.textContent = 'Дякую! Напишу вам у Telegram найближчим часом.';
  } catch {
    const text = encodeURIComponent(`Привіт! Хочу забронювати гру: ${data.format}, ${data.date || 'дата ще не відома'}, гостей: ${data.guests || '?'}. ${data.name}, ${data.contact}`);
    msg.innerHTML = `Не вдалося надіслати автоматично. <a href="https://t.me/cptLong?text=${text}" target="_blank" rel="noopener">Надіслати заявку в Telegram →</a>`;
  } finally { btn.disabled = false; }
});
