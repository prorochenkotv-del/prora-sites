// Фішки: лінія-курс, «сайт збирається», до/після, калькулятор.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- Лінія-курс: слід від носа корабля через увесь сайт до точки в «Prora.» ---------- */
const giantDot = document.querySelector('.footer-giant .dot');
const hero = document.querySelector('.hero, .page-head');
if (giantDot && hero) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('fx-course');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  const nose = document.createElementNS(NS, 'circle');
  nose.setAttribute('r', '4');
  svg.append(path, nose);
  document.body.append(svg);
  root.classList.add('has-course');

  // samples: [довжина, x, y] — рахуємо самі, бо getPointAtLength на довгому шляху блокує сторінку на секунду
  let len = 0, samples = [], shown = 0, d = '', px = 0, py = 0;
  const pt = (x, y) => { const l = samples.length ? samples[samples.length - 1][0] + Math.hypot(x - px, y - py) : 0; samples.push([l, x, y]); px = x; py = y; };
  const M = (x, y) => { d = `M ${x} ${y}`; samples = []; pt(x, y); };
  const L = (x, y) => { d += ` L ${x} ${y}`; pt(x, y); };
  const C = (x1, y1, x2, y2, x, y) => {
    const x0 = px, y0 = py;
    d += ` C ${x1} ${y1} ${x2} ${y2} ${x} ${y}`;
    for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t; pt(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y); }
  };
  // Центр елемента без урахування анімацій (offset* ігнорують transform)
  const center = (el) => { let x = el.offsetWidth / 2, y = el.offsetHeight / 2; for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
  const abs = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, right: r.right, height: r.height }; };

  // Прямокутники вмісту (з запасом), які лінія має оминати
  const obstacles = (xs, from) => {
    const out = [], mx = 6, my = 10;
    // Міряємо без анімацій появи: вони тимчасово зсувають блоки
    root.classList.add('course-measure', 'course-still');
    const tags = /^(IMG|PICTURE|VIDEO|svg|CANVAS|BUTTON|INPUT|TEXTAREA|SELECT|IFRAME)$/;
    const push = (r, el) => { if (r.width < 1 || r.height < 1) return; out.push({ left: r.left - mx, right: r.right + mx, top: r.top + scrollY - my, bottom: r.bottom + scrollY + my }); };
    document.querySelectorAll('main *, footer *').forEach((el) => {
      if (el.closest('svg') && el.tagName !== 'svg') return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      let r = el.getBoundingClientRect();
      if (r.bottom + scrollY < from) return;
      // Липкий блок займає весь свій батьківський блок, поки сторінку гортають
      // Закріплений при гортанні блок: перетинати сторінку в ньому не можна, а йти краєм можна
      if (el.classList.contains('pin-spacer')) { out.push({ left: xs[0] + 8, right: xs[1] - 8, top: r.top + scrollY, bottom: r.bottom + scrollY }); return; }
      if (cs.position === 'sticky' && el.parentElement) { const p = el.parentElement.getBoundingClientRect(); r = new DOMRect(r.left, p.top, r.width, p.height); }
      const bg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent' || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) > 0;
      // Тло на всю ширину (темні секції, футер) не заважає, заважає лише вміст у ньому
      const wide = r.left <= xs[0] && r.right >= xs[1];
      if (tags.test(el.tagName) || (bg && !wide)) { push(r, el); return; }
      el.childNodes.forEach((n) => {
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        const rg = document.createRange(); rg.selectNodeContents(n);
        [...rg.getClientRects()].forEach((cr) => push(cr, el));
      });
    });
    root.classList.remove('course-measure'); void root.offsetWidth; root.classList.remove('course-still');
    return out;
  };

  const build = () => {
    const w = document.documentElement.clientWidth;
    svg.style.height = '0px';
    const H = document.documentElement.scrollHeight;
    svg.setAttribute('width', w); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
    svg.style.height = H + 'px';
    const gutter = parseFloat(getComputedStyle(document.querySelector('.wrap') || document.body).paddingLeft) || 16;
    const side = Math.max(7, (w - Math.min(w, 1360)) / 2 + gutter * 0.35);
    const xs = [side, w - side];
    const h = abs(hero);
    // Старт — точка в кінці заголовка першого екрана («…місяць-два.»), далі вниз до ближчого краю
    const hd = document.querySelector('.hero-title .dot'); let y0c = null;
    let s = 0, x = xs[0], y = h.bottom - h.height * 0.22;
    if (hd) {
      const [dx, dy] = center(hd);
      s = dx > w / 2 ? 1 : 0; x = xs[s];
      const yEnd = h.bottom - 10;
      // Поворот до краю вміщаємо над текстом під заголовком, якщо текст доходить до краю
      const lead = document.querySelector('.hero-lead');
      const lr = lead && abs(lead);
      const g = lr && lr.right > x - 12 && lr.top > dy ? Math.max(36, Math.min(110, lr.top - dy - 8)) : 110;
      M(dx, dy); C(dx, dy + g * 0.55, x, dy + g * 0.2, x, dy + g); y0c = dy + g;
      y = yEnd;
    } else {
      M(x, y - 20); L(x, y + 40); y += 40;
    }
    // Перешкоди: тексти, фото, кнопки, картки. Лінія не має їх перетинати
    const obs = obstacles(xs, Math.max(0, h.top));
    const onRail = (xr, y0, y1) => obs.find((r) => r.left <= xr && r.right >= xr && r.bottom > y0 && r.top < y1);
    // Вільні горизонтальні смуги, де лінію можна перевести на інший край
    if (y0c !== null) { const hit = obs.filter((r) => r.left <= x && r.right >= x && r.bottom > y0c + 4 && r.top < y).sort((p, q) => p.top - q.top)[0]; if (hit) y = Math.max(y0c, hit.top - 24); L(x, y); }
    const bands = [];
    let edge = y;
    [...obs].sort((p, q) => p.top - q.top).forEach((r) => { if (r.top - edge >= 40) bands.push([edge, r.top]); edge = Math.max(edge, r.bottom); });
    const gTop = abs(document.querySelector('.footer-giant')).top;
    // Переходимо на інший край раз на секцію (як і раніше) або коли край попереду зайнятий
    const tops = [...document.querySelectorAll('main > section, main > div, main > .section')].filter((el) => el.offsetHeight > 320).map((el) => abs(el).top);
    const used = new Set();
    bands.forEach(([b0, b1], i) => {
      if (b1 < y + 48 || b1 > gTop - 80) return; b0 = Math.max(b0, y);
      const nb = bands.slice(i + 1).find((q) => q[1] <= gTop - 80);
      const blockedAhead = onRail(xs[s], b0, nb ? nb[0] + 40 : gTop - 80);
      const sec = tops.findIndex((t) => b1 > t - 40 && b0 < t + 260);
      const wanted = sec >= 0 && !used.has(sec);
      if (!blockedAhead && !wanted) return;
      if (onRail(xs[1 - s], b1, nb ? nb[0] + 40 : gTop - 80) && !blockedAhead) return;
      if (sec >= 0) used.add(sec);
      const room = b1 - b0, dy = Math.min(140, Math.max(28, room - 24)), y1 = b0 + (room - dy) / 2;
      s = 1 - s; const nx = xs[s];
      L(x, y1); C(x, y1 + dy * 0.62, nx, y1 + dy * 0.38, nx, y1 + dy);
      x = nx; y = y1 + dy;
    });
    // Фінал: заходимо в точку великого «Prora.»
    // Позиція точки без урахування анімацій (offset* ігнорують transform)
    const [tx, ty] = center(giantDot);
    const y2 = Math.max(y + 20, gTop - 70);
    L(x, y2); C(x, gTop - 10, tx, gTop - 50, tx, Math.min(ty, gTop + 10)); L(tx, ty);
    path.setAttribute('d', d);
    len = samples[samples.length - 1][0];
    // pathLength вирівнює наш підрахунок довжини з браузерним для пунктиру
    path.setAttribute('pathLength', String(len));
    path.style.strokeDasharray = `${len} ${len}`;
    update(true);
  };

  // Кінчик лінії тримається на ~60% висоти екрана, внизу сторінки лінія доходить до точки
  const target = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= max - 4) return len;
    // На старті кінчик стоїть у точці заголовка і наздоганяє позицію на екрані, поки гортають
    const lag = samples.length ? Math.max(0, innerHeight * 0.62 - samples[0][2]) : 0;
    const yy = scrollY + innerHeight * 0.62 - Math.max(0, lag - scrollY);
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (samples[m][2] <= yy) lo = m; else hi = m - 1; }
    const A = samples[lo], B = samples[lo + 1];
    if (!A) return 0;
    if (!B || B[2] <= A[2]) return A[0];
    return A[0] + (B[0] - A[0]) * Math.min(1, (yy - A[2]) / (B[2] - A[2]));
  };
  const update = (now) => {
    if (!len) return;
    const t = reduce ? len : target();
    const prev = shown;
    if (now || reduce) shown = t; else shown += (t - shown) * 0.12;
    // Лінія стоїть на місці: нічого не перемальовуємо
    if (!now && Math.abs(shown - prev) < 0.05) return;
    path.style.strokeDashoffset = String(len - shown);
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (samples[m][0] <= shown) lo = m; else hi = m - 1; }
    const a = samples[lo], b = samples[Math.min(lo + 1, samples.length - 1)], k = b[0] > a[0] ? (shown - a[0]) / (b[0] - a[0]) : 0;
    nose.setAttribute('cx', a[1] + (b[1] - a[1]) * k); nose.setAttribute('cy', a[2] + (b[2] - a[2]) * k);
    const landed = shown >= len - 2;
    root.classList.toggle('course-landed', landed);
    nose.style.opacity = landed || shown < 2 ? '0' : '1';
  };
  gsap.ticker.add(() => update(false));
  // Перебудова важка (обмір усієї сторінки), тому кілька запитів підряд зливаємо в один
  let timer = 0;
  const firstAt = performance.now() + (reduce ? 0 : root.classList.contains('seen') ? 1400 : 2900);
  const schedule = () => { clearTimeout(timer); timer = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(build, { timeout: 1500 }) : build()), Math.max(150, firstAt - performance.now())); };
  ScrollTrigger.addEventListener('refresh', schedule);
  window.addEventListener('load', schedule);
  schedule();
}

/* ---------- Сайт збирається на очах: програється сам, коли блок на екрані ---------- */
document.querySelectorAll('.fx-build').forEach((sec) => {
  const browser = sec.querySelector('.fx-browser');
  const items = [...sec.querySelectorAll('.fx-steps li')];
  const now = sec.querySelector('.fx-now');
  const STEP = 1500, HOLD = 3200;
  // У першому екрані чекаємо, поки зʼявиться заголовок
  const hero = sec.classList.contains('hero-build');
  const startAt = performance.now() + (hero ? (root.classList.contains('seen') ? 900 : 2400) : 0);
  let i = 0, timer = null, visible = false;
  const set = (k) => {
    i = k;
    browser.dataset.step = String(k);
    items.forEach((li, n) => { li.classList.toggle('on', n <= k); li.classList.remove('cur'); });
    const last = k === items.length - 1;
    if (!last) { void items[k].offsetWidth; items[k].style.setProperty('--dur', STEP + 'ms'); items[k].classList.add('cur'); }
    now.textContent = items[k].textContent;
  };
  const tick = () => {
    clearTimeout(timer);
    if (!visible || reduce) return;
    const last = i === items.length - 1;
    timer = setTimeout(() => { set(last ? 0 : i + 1); tick(); }, (last ? HOLD : i === 0 && hero ? 900 : STEP) + Math.max(0, startAt - performance.now()));
  };
  items.forEach((li, n) => li.addEventListener('click', () => { set(n); tick(); }));
  set(reduce ? items.length - 1 : 0);
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was) { if (i === items.length - 1 && !reduce) set(0); tick(); }
    browser.classList.toggle('idle', !visible);
    if (!visible) clearTimeout(timer);
  }, { threshold: hero ? 0.2 : 0.45 }).observe(browser);
});

/* ---------- До і після: повзунок ---------- */
document.querySelectorAll('.fx-cmp').forEach((box) => {
  const range = box.querySelector('input');
  const setP = (p) => { p = Math.max(0, Math.min(100, p)); box.style.setProperty('--p', p + '%'); range.value = String(Math.round(p)); };
  range.addEventListener('input', () => setP(+range.value));
  let drag = false;
  const at = (e) => { const r = box.getBoundingClientRect(); setP(((e.clientX - r.left) / r.width) * 100); };
  box.addEventListener('pointerdown', (e) => { drag = true; box.setPointerCapture(e.pointerId); at(e); hint?.kill(); });
  box.addEventListener('pointermove', (e) => { if (drag) at(e); });
  box.addEventListener('pointerup', () => (drag = false));
  box.addEventListener('pointercancel', () => (drag = false));
  // Підказка: повзунок сам гойднеться один раз, коли блок зʼявиться
  const o = { p: 50 };
  let hint = null;
  if (!reduce) {
    ScrollTrigger.create({
      trigger: box, start: 'top 70%', once: true,
      onEnter: () => { hint = gsap.timeline().to(o, { p: 22, duration: 1.1, ease: 'power3.inOut' }).to(o, { p: 72, duration: 1.4, ease: 'power3.inOut' }).to(o, { p: 50, duration: 1, ease: 'power3.inOut' }); hint.eventCallback('onUpdate', () => setP(o.p)); },
    });
  }
});

/* ---------- Калькулятор: речення з перемикачами і лічильник-барабан ---------- */
document.querySelectorAll('.fx-calc').forEach((calc) => {
  const data = JSON.parse(calc.dataset.prices);
  const picks = calc.querySelectorAll('.fx-pick');
  const state = { f: 0, l: 0 };
  const wheels = calc.querySelectorAll('.fx-odo .fx-d');
  const time = calc.querySelector('.fx-time');
  const go = calc.querySelector('.fx-go');

  const render = (first) => {
    const fmt = data.formats[state.f], lv = data.levels[state.l];
    const price = fmt.prices[state.l];
    const digits = String(price).padStart(wheels.length, ' ').split('');
    wheels.forEach((wh, i) => {
      const ch = digits[i];
      wh.classList.toggle('off', ch === ' ');
      const n = ch === ' ' ? 0 : +ch;
      wh.firstElementChild.style.transitionDelay = first ? '0s' : `${(wheels.length - i) * 0.07}s`;
      wh.firstElementChild.style.transform = `translateY(${-n * 10}%)`;
    });
    calc.querySelector('.fx-odo').setAttribute('aria-label', `$${price}`);
    calc.querySelector('.fx-odo').classList.toggle('k', price >= 1000);
    time.textContent = fmt.time;
    go.href = `/contact/?package=${encodeURIComponent(fmt.name)}&level=${encodeURIComponent(lv.name)}#form`;
  };

  picks.forEach((btn) => {
    const k = btn.dataset.k;
    const list = k === 'f' ? data.formats.map((x) => x.word) : data.levels.map((x) => x.word);
    btn.addEventListener('click', () => {
      state[k] = (state[k] + 1) % list.length;
      const span = btn.querySelector('span');
      if (reduce) { span.textContent = list[state[k]]; render(); return; }
      gsap.timeline()
        .to(span, { opacity: 0, filter: 'blur(8px)', duration: 0.22, ease: 'power2.in' })
        .add(() => { span.textContent = list[state[k]]; render(); })
        .to(span, { opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power3.out' });
    });
  });
  render(true);
});

/* ---------- Превʼю 26.10: плашки-чаші заливаються фарбою, коли зʼявляються ---------- */
{
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lab-in'); io.unobserve(e.target); } }), { threshold: 0.9 });
  document.querySelectorAll('.label').forEach((l) => io.observe(l));
}

/* ---------- Низ сайту, варіант А: живий час Києва ---------- */
document.querySelectorAll('.fa-time').forEach((el) => {
  const st = el.parentElement.querySelector('.fa-status');
  const fmt = new Intl.DateTimeFormat('uk-UA', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit', hour12: false });
  const upd = () => {
    const t = fmt.format(new Date());
    el.textContent = t;
    const h = parseInt(t, 10);
    st.textContent = h >= 9 && h < 21 ? ' — на звʼязку, відповімо сьогодні' : ' — відповімо зранку';
  };
  upd();
  setInterval(upd, 30000);
});

/* ---------- Низ сайту, варіант Б: бриф одразу йде заявкою ---------- */
document.querySelectorAll('.fb').forEach((f) => {
  const st = f.querySelector('.fb-status');
  f.querySelector('.fb-no').textContent = new Date().toLocaleDateString('uk-UA');
  // Поле росте разом із текстом
  f.querySelectorAll('.fb-text input').forEach((i) => i.addEventListener('input', () => { i.classList.remove('bad'); i.size = Math.max(i.value.length + 1, i.placeholder.length - 1, 4); }));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const need = ['name', 'business', 'contact'].filter((k) => !String(d[k] || '').trim());
    need.forEach((k) => f.elements[k].classList.add('bad'));
    if (need.length) { st.className = 'fb-status err'; st.textContent = 'Допишіть імʼя, бізнес і як з вами звʼязатися.'; f.elements[need[0]].focus(); return; }
    const btn = f.querySelector('button');
    btn.disabled = true;
    try {
      const res = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: d.name, contact: d.contact, business: d.business, package: 'Бриф з низу сайту', comment: d.comment || '', website: d.website || '' }) });
      if (!res.ok) throw new Error(String(res.status));
      st.className = 'fb-status ok'; st.textContent = 'Бриф у нас! Відповімо протягом дня.';
      f.reset();
    } catch (err) {
      st.className = 'fb-status err'; st.textContent = 'Не вдалося надіслати. Подзвоніть нам, номер нижче.';
    } finally {
      btn.disabled = false;
    }
  });
});

/* ---------- Низ сайту, варіант В: підпис «Почати з демо» під точкою, точка теж веде на демо ---------- */
{
  const go = document.querySelector('.fc-go');
  const gd = document.querySelector('.footer-giant .dot');
  if (go && gd) {
    const place = () => {
      if (!/c$/.test(root.dataset.foot || '')) return;
      const box = go.offsetParent;
      if (!box) return;
      // Міряємо без анімацій появи (offset* не враховують transform)
      let x = 0, y = 0;
      for (let n = gd; n && n !== box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
      go.style.left = (x + gd.offsetWidth) + 'px';
      go.style.top = (y + gd.offsetHeight + 10) + 'px';
    };
    addEventListener('resize', place);
    new MutationObserver(() => { place(); ScrollTrigger.refresh(); }).observe(root, { attributes: true, attributeFilter: ['data-foot'] });
    addEventListener('load', place);
    place();
    gd.addEventListener('click', () => { if (/c$/.test(root.dataset.foot || '')) location.href = go.href; });
  }
}

/* ---------- Вода в плашках хлюпається, лише поки плашку видно ---------- */
{
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('lab-live', e.isIntersecting)));
  document.querySelectorAll('.label').forEach((l) => io.observe(l));
}

/* ---------- Пізні шрифти: рукопис і меню — коли сторінка вже показалась ---------- */
{
  const fl = () => document.documentElement.classList.add('fl');
  const go = () => (window.requestIdleCallback ? requestIdleCallback(fl, { timeout: 1500 }) : setTimeout(fl, 200));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  document.addEventListener('pointerdown', fl, { once: true });
}
