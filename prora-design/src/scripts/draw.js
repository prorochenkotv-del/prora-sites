// «Ручка»: позначки промальовуються, коли зʼявляються на екрані.
const items = document.querySelectorAll('.draw');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce || !('IntersectionObserver' in window)) items.forEach((el) => el.classList.add('drawn'));
else {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('drawn');
    io.unobserve(en.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  items.forEach((el) => io.observe(el));
}
