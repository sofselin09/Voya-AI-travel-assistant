/* Voya interaction layer: independent of Figma-generated geometry. */
document.documentElement.classList.add('js');
const desktop = document.querySelector('.desktop');
const mobile = document.querySelector('.mobile');
const widthQuery = matchMedia('(max-width: 767px)');
// Fit the whole Figma scene inside the available browser viewport.
// Use a uniform scale; only the scene canvas grows to fill the viewport.
function resize() {
  const isMobile = widthQuery.matches;
  const baseWidth = isMobile ? 390 : 1440;
  const baseHeight = isMobile ? 841.375 : 1024;
  const root = document.documentElement;
  const viewportWidth = root.clientWidth;
  const viewportHeight = window.visualViewport && Math.abs(window.visualViewport.scale - 1) < 0.01
    ? Math.min(window.innerHeight, window.visualViewport.height)
    : window.innerHeight;
  const scale = Math.min(viewportWidth / baseWidth, viewportHeight / baseHeight);
  if (scale > 0) {
    root.style.setProperty('--scale', String(scale));
    root.style.setProperty('--scene-width', (viewportWidth / scale) + 'px');
    root.style.setProperty('--extra', Math.max(0, (viewportWidth / scale - baseWidth) / 2) + 'px');
  }
}
// Center the original design inside each full-bleed scene.
for (const scene of document.querySelectorAll('.scene')) {
  const content = document.createElement('div');
  content.className = 'scene-content';
  content.append(...scene.childNodes);
  scene.append(content);
}
resize();
window.addEventListener('resize', resize, {passive: true});
window.visualViewport?.addEventListener('resize', resize, {passive: true});
widthQuery.addEventListener('change', resize);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const carousels = document.querySelectorAll('.desktop-carousel,.mobile-carousel');
// Launch the app-switcher when a meaningful portion of the screens is visible.
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting && entry.intersectionRatio >= .35) {
      entry.target.classList.add('revealed');
    } else if (!entry.isIntersecting) {
      // Reset only once completely off-screen, so the entrance can replay.
      entry.target.classList.remove('revealed', 'interacted');
    }
  }
}, {threshold: [0, .35]});
for (const carousel of carousels) {
  if (reduced.matches) carousel.classList.add('revealed');
  else observer.observe(carousel);
}
reduced.addEventListener('change', () => {
  for (const carousel of carousels) {
    if (reduced.matches) {
      carousel.classList.add('revealed');
      observer.unobserve(carousel);
    } else {
      observer.observe(carousel);
    }
  }
});
const mobilePhones = [...document.querySelectorAll('.mobile-phone')];
const dots = [...document.querySelectorAll('.carousel-dots button')];
let current = 2;
function selectPhone(index) {
  current = (index + 5) % 5;
  for (const [i, phone] of mobilePhones.entries()) {
    const n = ((i - current + 7) % 5) - 2;
    phone.style.setProperty('--offset', n * 105 + 'px');
    phone.style.setProperty('--depth', -Math.abs(n) * 56 + 'px');
    phone.style.setProperty('--angle', -n * 28 + 'deg');
    phone.style.setProperty('--order', 5 - Math.abs(n));
    phone.style.setProperty('--intro-delay', (Math.abs(n) * 120 + (n > 0 ? 100 : 0)) + 'ms');
    phone.setAttribute('aria-pressed', i === current);
  }
  dots.forEach((d, i) => d.setAttribute('aria-pressed', i === current));
}
selectPhone(2);
for (const button of [...mobilePhones, ...dots]) {
  button.addEventListener('click', () => {
    document.querySelector('.mobile-carousel').classList.add('interacted', 'revealed');
    selectPhone(Number(button.dataset.index));
  });
}
const mobileCarousel = document.querySelector('.mobile-carousel');
let touchX = null;
mobileCarousel.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, {passive:true});
mobileCarousel.addEventListener('touchend', e => {
  if(touchX === null) return;
  const delta = e.changedTouches[0].clientX - touchX;
  if(Math.abs(delta) > 40) {
    mobileCarousel.classList.add('interacted', 'revealed');
    selectPhone(current + (delta < 0 ? 1 : -1));
  }
  touchX = null;
}, {passive:true});
for (const card of document.querySelectorAll('.flip-card')) {
  card.addEventListener('click', () => {
    const flipped = card.getAttribute('aria-pressed') !== 'true';
    card.setAttribute('aria-pressed', flipped);
    card.querySelector('.flip-back').setAttribute('aria-hidden', !flipped);
  });
}
for (const button of document.querySelectorAll('.demo-button')) {
  button.addEventListener('click', () => {
    (widthQuery.matches ? mobile : desktop).querySelector('.scene-chat').scrollIntoView({behavior:reduced.matches?'auto':'smooth'});
  });
}
const faq = [
 ['Что такое VOYA?', 'VOYA — AI-ассистент для планирования путешествий, который помогает организовать поездку, проверить важные детали и собрать всю информацию в одном месте.'],
 ['VOYA бронирует билеты и отели?', 'Нет. VOYA помогает находить подходящие варианты, анализировать их и планировать поездку. Бронирование осуществляется на сайтах соответствующих сервисов.'],
 ['Можно добавить уже купленные билеты?', 'Да. Ты можешь собрать уже оформленные билеты, бронирования, маршрут и другую важную информацию в своём путешествии, чтобы всё было под рукой.'],
 ['Как AI учитывает индивидуальные запросы?', 'Ты можешь указать свои предпочтения, ограничения и особые требования. VOYA анализирует информацию о поездке с учётом этих условий и помогает выявить неподходящие варианты или важные нюансы.']
];
const dialog = document.querySelector('#faq-dialog');
function openFAQ(index) {
  const [q,a]=faq[index]; dialog.querySelector('h2').textContent=q;dialog.querySelector('p').textContent=a;dialog.showModal();
}
document.querySelectorAll('.faq-toggle').forEach(el => {
  el.addEventListener('click', () => openFAQ(Number(el.dataset.faq)));
  el.addEventListener('keydown', e => {if(e.key==='Enter'||e.key===' '){e.preventDefault();openFAQ(Number(el.dataset.faq))}});
});
dialog.querySelector('.close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
