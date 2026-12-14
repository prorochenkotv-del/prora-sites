import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

// Ритм анимаций (см. DESIGN.md): крупное медленно, мелкое быстрее
const BIG = 1.2;
const SMALL = 0.6;

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(pointer: fine)').matches;
const root = document.documentElement;
root.classList.add('js-ready'); // скрипт запустився — запобіжник у Base.astro не потрібен
const seen = root.classList.contains('seen');
const store = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

/* ---------- Плавная прокрутка ---------- */
let lenis = null;
if (!reduce) {
  lenis = window.lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Шапка: фон после прокрутки, прячется при скролле вниз ---------- */
const header = document.querySelector('.header');
let lastY = 0;
const onScroll = () => {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 20);
  header.classList.toggle('hidden', y > 300 && y > lastY && !root.classList.contains('menu-open'));
  lastY = y;
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });

/* ---------- Переходы между страницами: шторка ---------- */
const curtain = document.querySelector('.curtain');
// Шторка заїжджає справа і їде вліво (обрав Єгор 2026-10-15)
const trMode = 'side';
// CSS задає шторці translateY(100%); переводимо в відсотки GSAP, щоб не змішувались пікселі і відсотки
gsap.set(curtain, { x: 0, y: 0, xPercent: 0, yPercent: seen ? 0 : 100 });
const axis = () => (trMode === 'side' ? 'xPercent' : 'yPercent');
const other = () => (trMode === 'side' ? 'yPercent' : 'xPercent');
// Надпис Prora їде разом зі шторкою і не зникає, щоб між сторінками нічого не блимало
function curtainIn() {
  return gsap.timeline()
    .set(curtain, { [axis()]: 100, [other()]: 0, pointerEvents: 'auto', visibility: 'visible' })
    .to(curtain, { [axis()]: 0, duration: 0.55, ease: 'power3.inOut' });
}
function curtainOut() {
  return gsap.timeline()
    .set(curtain, { [other()]: 0 })
    .to(curtain, { [axis()]: -100, duration: 0.7, ease: 'power3.inOut' })
    .set(curtain, { xPercent: 0, yPercent: 100, pointerEvents: 'none', visibility: 'hidden' });
}
function isInternal(a) {
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (url.pathname === location.pathname && url.hash) return false;
  return true;
}
if (!reduce) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!isInternal(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    store('prora-seen', '1');
    curtainIn().eventCallback('onComplete', () => (location.href = a.href));
  });
}
// Кнопка «назад» в браузере: страница могла остаться под шторкой
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    gsap.set(curtain, { xPercent: 0, yPercent: 100, pointerEvents: 'none', visibility: 'hidden' });
    setMenu(false);
  }
});

/* ---------- Появление первого экрана ---------- */
function heroIn(tl) {
  const has = (sel) => document.querySelector(sel);
  if (!has('.hero-title, .page-title')) return;
  tl.from('.hero-title .line > span, .page-title .line > span', { yPercent: 115, duration: BIG + 0.2, stagger: 0.12, ease: 'power4.out' }, '-=0.5');
  if (has('[data-fade]')) tl.from('[data-fade]', { opacity: 0, y: 24, duration: BIG, stagger: 0.08, ease: 'power3.out' }, '-=1');
  if (has('.wake')) tl.from('.wake', { opacity: 0, duration: 1.6 }, '<');
}

const intro = gsap.timeline();
if (reduce) {
  document.querySelector('.loader')?.remove();
  curtain.remove();
} else if (seen) {
  // Пришли с другой страницы: шторка уезжает вверх или влево
  gsap.set(curtain, { xPercent: 0, yPercent: 0 });
  intro.add(curtainOut());
  heroIn(intro);
} else {
  // Первый визит: заставка Prora
  const loader = document.querySelector('.loader');
  const num = loader.querySelector('.loader-num');
  const count = { v: 0 };
  store('prora-seen', '1');
  intro
    .from('.loader-word span, .loader-word .dot', { yPercent: 120, duration: 0.7, stagger: 0.05, ease: 'power4.out' })
    .to(count, { v: 100, duration: 0.9, ease: 'power2.inOut', onUpdate: () => (num.textContent = Math.round(count.v)) }, 0)
    .to('.loader-word span, .loader-word .dot', { yPercent: -120, duration: 0.5, stagger: 0.03, ease: 'power3.in' }, '+=0.05')
    .to(loader, { [axis()]: -100, duration: 0.9, ease: 'power4.inOut' }, '-=0.2')
    .set(loader, { display: 'none' });
  heroIn(intro);
}

/* ---------- Кильватерные линии в первом экране ---------- */
const canvas = document.querySelector('.wake');
if (canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, visible = true;
  // На телефоні курсора немає: «ніс» стоїть у вільному місці над заголовком
  const my = fine ? 0.42 : 0.14;
  const mouse = { x: 0.68, y: my, tx: 0.68, ty: my };
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  if (fine) window.addEventListener('pointermove', (e) => { mouse.tx = e.clientX / w; mouse.ty = e.clientY / h; });
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(canvas);

  const LINES = w < 700 ? 22 : 34;
  // Кольори ліній беремо з CSS-змінних, щоб вони мінялися разом з палітрою
  const toRgb = (c) => { const m = c.trim().match(/^#([0-9a-f]{6})$/i); if (!m) return null; const n = parseInt(m[1], 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}`; };
  let accent = '255,74,28', ink = '16,17,20';
  const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    accent = toRgb(cs.getPropertyValue('--signal')) || accent;
    ink = toRgb(cs.getPropertyValue('--ink')) || ink;
  };
  readColors();
  new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ['data-style', 'data-color', 'data-text', 'data-bg'] });
  const draw = (t) => {
    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;
    ctx.clearRect(0, 0, w, h);
    const bx = mouse.x * w, by = mouse.y * h;
    for (let i = 0; i < LINES; i++) {
      const y0 = (i + 0.5) * (h / LINES);
      const dy = y0 - by;
      const near = Math.exp(-Math.abs(dy) / (h * 0.22));
      ctx.beginPath();
      for (let x = -10; x <= w + 10; x += 12) {
        // «нос корабля»: за точкой курсора линии расходятся клином
        const behind = Math.max(0, bx - x) / w;
        const wedge = Math.sign(dy || 1) * behind * 120 * near;
        const wave = Math.sin(x * 0.012 + t * 0.0009 + i * 0.5) * 4 * (0.4 + near);
        const y = y0 + wedge + wave;
        x === -10 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      const a = 0.07 + near * 0.16;
      ctx.strokeStyle = i === Math.round(LINES * mouse.y) ? `rgba(${accent},${0.5 + near * 0.3})` : `rgba(${ink},${a})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };
  if (reduce) draw(0);
  else gsap.ticker.add((time) => { if (visible) draw(time * 1000); });
}

/* ---------- Построчное появление заголовков секций ---------- */
if (!reduce) {
  document.querySelectorAll('.reveal-lines').forEach((el) => {
    // Делим заголовок на слова, чтобы они поднимались волной
    const words = [];
    el.childNodes.forEach((node) => {
      if (node.nodeType === 3) node.textContent.split(/(\s+)/).forEach((p) => words.push(p.trim() ? p : ' '));
      else words.push(node.outerHTML);
    });
    el.innerHTML = words.map((p) => (p === ' ' ? ' ' : `<span class="line" style="display:inline-block"><span>${p}</span></span>`)).join('');
    gsap.from(el.querySelectorAll('.line > span'), {
      yPercent: 110, duration: BIG, stagger: 0.05, ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });

  /* Появление блоков */
  gsap.utils.toArray('.flip, .work-card, .work-empty, .price, .price-mini-item, .svc, .compare-row, .steps-v li, .value, .faq details, .num, .extras div, .about-portrait, .m-format, .opt, .plan, .pilot, .term, .incl li, .contact-row').forEach((el) => {
    gsap.from(el, { opacity: 0, y: 40, duration: BIG, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });

  /* Манифест закрашивается словами при прокрутке */
  const words = gsap.utils.toArray('.manifesto .w');
  if (words.length) {
    gsap.to(words, {
      color: '#101114', stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '.manifesto', start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  }

  /* Процесс: горизонтальная прокрутка на компьютере */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const track = document.querySelector('.process-track');
    if (!track) return;
    const dist = () => track.scrollWidth - window.innerWidth;
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.process', start: 'top top', end: () => `+=${dist()}`, pin: '.process-pin', scrub: 1, invalidateOnRefresh: true },
    });
  });

  /* Огромное Prora в подвале */
  gsap.from('.footer-giant span', {
    yPercent: 100, duration: BIG + 0.2, stagger: 0.08, ease: 'power4.out',
    scrollTrigger: { trigger: '.footer-giant', start: 'top 95%' },
  });

  /* Фото обложки кейса: медленный параллакс */
  gsap.utils.toArray('.case-cover img').forEach((img) => {
    gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

/* ---------- Счётчики ---------- */
document.querySelectorAll('[data-count]').forEach((el) => {
  const to = Number(el.dataset.count);
  if (reduce || to === 0) { el.textContent = to; return; }
  el.textContent = 0;
  const o = { v: 0 };
  ScrollTrigger.create({
    trigger: el, start: 'top 90%', once: true,
    onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) }),
  });
});

/* ---------- Карточки-перевёртыши: тап на телефоне ---------- */
document.querySelectorAll('.flip').forEach((card) =>
  card.addEventListener('click', () => card.classList.toggle('flipped'))
);

/* ---------- Магнитные кнопки (только мышь) ---------- */
if (fine && !reduce) {
  document.querySelectorAll('.magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      gsap.to(btn, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: SMALL, ease: 'power3.out' });
    });
    btn.addEventListener('pointerleave', () => gsap.to(btn, { x: 0, y: 0, duration: BIG, ease: 'elastic.out(1, 0.4)' }));
  });
}

/* ---------- FAQ: плавное раскрытие ---------- */
document.querySelectorAll('.faq details').forEach((d) => {
  const body = d.querySelector('.faq-body');
  d.querySelector('summary').addEventListener('click', (e) => {
    if (reduce) return;
    e.preventDefault();
    if (d.open) {
      gsap.to(body, { height: 0, duration: SMALL, ease: 'power3.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'height' }); ScrollTrigger.refresh(); } });
    } else {
      d.open = true;
      gsap.from(body, { height: 0, duration: SMALL + 0.2, ease: 'power3.out', onComplete: () => ScrollTrigger.refresh() });
    }
  });
});

/* ---------- Форма заявки ---------- */
const form = document.getElementById('lead');
if (form) {
  const status = form.querySelector('.form-status');
  const pkg = new URLSearchParams(location.search).get('package');
  const match = pkg && [...form.querySelectorAll('input[name="package"]')].find((r) => r.value === pkg);
  if (match) match.checked = true;
  const level = new URLSearchParams(location.search).get('level');
  if (level) form.querySelector('input[name="level"]').value = level;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    let bad = false;
    let first = null;
    ['name', 'contact'].forEach((n) => {
      const input = form.querySelector(`[name="${n}"]`);
      const empty = !String(data[n] || '').trim();
      input.closest('.field').classList.toggle('invalid', empty);
      input.setAttribute('aria-invalid', String(empty));
      if (empty && !first) first = input;
      bad ||= empty;
    });
    if (bad) { first.focus(); status.className = 'form-status err'; status.textContent = 'Вкажіть імʼя і як з вами звʼязатися.'; return; }

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.className = 'form-status'; status.textContent = 'Надсилаємо…';
    try {
      const res = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout?.(15000) });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      status.className = 'form-status ok'; status.textContent = 'Дякуємо! Відповімо протягом дня.';
    } catch (err) {
      status.className = 'form-status err';
      const alt = document.querySelector('.menu-foot a');
      status.innerHTML = 'Не вдалося надіслати. Звʼяжіться з нами напряму: <a class="link-under" href="' + alt.href + '">' + alt.textContent + '</a>.';
    } finally {
      btn.disabled = false;
    }
  });
}

/* Шрифты подгрузились — пересчитать позиции анимаций */
document.fonts?.ready.then(() => ScrollTrigger.refresh());
