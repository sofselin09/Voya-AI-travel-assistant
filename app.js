/* Voya interaction layer: independent of Figma-generated geometry. */
document.documentElement.classList.add('js');
const desktop = document.querySelector('.desktop');
const mobile = document.querySelector('.mobile');
const widthQuery = matchMedia('(max-width: 900px)');
// Fit the whole Figma scene inside the available browser viewport.
// Use a uniform scale; only the scene canvas grows to fill the viewport.
function resize() {
  const isMobile = widthQuery.matches;
  const baseWidth = isMobile ? 390 : 1280;
  const baseHeight = isMobile ? 841.375 : 832;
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
// Optional explicit motion preview for the project review, preserving the usual OS preference.
const finalMotionPreview = new URLSearchParams(location.search).get('motion') === 'full';
if (finalMotionPreview) document.documentElement.classList.add('final-motion-preview');
// Open each full-bleed photo like a rounded camera frame as it enters the viewport.
const photoScenes = document.querySelectorAll('.scene-hero,.scene-chat,.scene-steps,.scene-final');
const yachtScenes = document.querySelectorAll('.scene-faq');
photoScenes.forEach(scene => scene.classList.add('scene-photo'));
// Give the closing shot actual travel distance while it stays in view.
for (const scene of document.querySelectorAll('.scene-final')) {
  const track = document.createElement('div');
  track.className = 'final-pullback-track';
  scene.before(track);
  track.append(scene);
}
const smoothFrame = value => { const t = Math.max(0, Math.min(1,value)); return t*t*(3-2*t); };
function updatePhotoFrames() {
  const h = window.innerHeight;
  for (const scene of yachtScenes) {
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const extent = Math.min(h,r.height);
    const entry = Math.max(0,Math.min(1,(h-r.top)/extent));
    const progress = smoothFrame(entry/.86);
    const mobileScene = !!scene.closest('.mobile');
    const distance = reduced.matches ? (mobileScene ? 260 : 320) : (mobileScene ? 860 : 748);
    scene.style.setProperty('--boat-shift',(-distance*(1-progress)).toFixed(2)+'px');
    scene.style.setProperty('--boat-opacity',smoothFrame(entry/.26).toFixed(4));
  }
  for (const scene of photoScenes) {
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const distance = Math.min(h,r.height)*.86;
    // Keep the opening hero full-bleed; later scenes gently open and close with scroll.
    const enter = scene.classList.contains('scene-hero') ? 1 : smoothFrame((h-r.top)/distance);
    const leave = smoothFrame(r.bottom/distance);
    const frame = reduced.matches ? 0 : 1-Math.min(enter,leave);
    scene.style.setProperty('--photo-frame',frame.toFixed(4));
    // Pull the camera back from the train window as the scenery enters.
    if (scene.classList.contains('scene-steps')) {
      const extent = Math.min(h,r.height);
      const opened = smoothFrame((h-r.top)/(extent*.86));
      const mobileScene = !!scene.closest('.mobile');
      const zoomAmount = reduced.matches ? (mobileScene ? .15 : .26) : (mobileScene ? .32 : .66);
      scene.style.setProperty('--train-zoom',(1+zoomAmount*(1-opened)).toFixed(4));
    }
    // The closing ferry window uses the same scroll-linked camera pullback.
    // The copy and CTA follow the view, independent of the photo's transform.
    if (scene.classList.contains('scene-final')) {
      const track = scene.parentElement.getBoundingClientRect();
      const travel = Math.max(1,track.height-r.height);
      const progress = Math.max(0,Math.min(1,-track.top/travel));
      const opened = smoothFrame(progress/.74);
      const mobileScene = !!scene.closest('.mobile');
      const still = reduced.matches && !finalMotionPreview;
      const zoomAmount = still ? 0 : (mobileScene ? .48 : .86);
      scene.style.setProperty('--final-zoom',(1+zoomAmount*(1-opened)).toFixed(4));
      scene.style.setProperty('--final-copy', (still ? 1 : smoothFrame((progress-.48)/.26)).toFixed(4));
      scene.style.setProperty('--final-action', (still ? 1 : smoothFrame((progress-.66)/.22)).toFixed(4));
    }
    // Keep the chat photo intact when it is in view; feather only on the way out.
    if (scene.classList.contains('scene-chat')) {
      const extent = Math.min(h,r.height);
      const progress = Math.max(0,Math.min(1,-r.top/(extent*.14)));
      // This is a background colour transition, not content movement. Keep it available with reduced motion.
      const exit = progress*(2-progress);
      scene.style.setProperty('--chat-exit-fade',exit.toFixed(4));
    }
  }
}
const carousels = document.querySelectorAll('.desktop-carousel,.mobile-carousel');
const chatScenes = document.querySelectorAll('.scene-chat');
const chatTimers = new Map();
const featureScenes = document.querySelectorAll('.scene-features');
const featureTimers = new Map();
const stepScenes = document.querySelectorAll('.scene-steps');
const stepTimers = new Map();
const faqScenes = document.querySelectorAll('.scene-faq');
const faqTimers = new Map();
// Pair each original dashed-arrow asset with its original caption.
const featurePairs = {
  desktop: [["2308-329","2308-336"],["2308-332","2308-338"],["2308-334","2308-340"],["2308-330","2308-342"]],
  mobile: [[774,775],[777,779],[781,783],[785,787]]
};
for (const scene of featureScenes) {
  const pairs = featurePairs[scene.closest('.desktop') ? 'desktop' : 'mobile'];
  pairs.forEach(([line,copy],i) => {
    const arrow = scene.querySelector('.layer-'+(typeof line==='number'?'2309-'+line:line));
    const text = scene.querySelector('.layer-'+(typeof copy==='number'?'2309-'+copy:copy));
    if (arrow && text) {
      arrow.classList.add('feature-line');
      text.classList.add('feature-copy');
      arrow.style.setProperty('--feature-delay', (i * 920) + 'ms');
      text.style.setProperty('--feature-delay', (i * 920) + 'ms');
    }
  });
}
// Reveal on downward scroll; keep the finished composition on the way back up.
const replayTimers = new Map();
const entranceTimers = new Map();
let visibilityFrame = 0;
let lastScrollTop = window.scrollY;
let scrollDirection = 1;
function cancelReplay(carousel) {
  if (replayTimers.has(carousel)) clearTimeout(replayTimers.get(carousel));
  replayTimers.delete(carousel);
}
function cancelEntrance(carousel) {
  if (entranceTimers.has(carousel)) clearTimeout(entranceTimers.get(carousel));
  entranceTimers.delete(carousel);
}
function visibility(carousel) {
  const cards = carousel.getBoundingClientRect();
  const scene = carousel.closest('.scene').getBoundingClientRect();
  const h = window.innerHeight;
  const fraction = r => r.height && r.width
    ? Math.max(0, Math.min(h, r.bottom) - Math.max(0, r.top)) / Math.min(r.height, h)
    : 0;
  return {cards, scene, phonesVisible:fraction(cards), sceneVisible:fraction(scene)};
}
function checkCarousels() {
  visibilityFrame = 0;
  updatePhotoFrames();
  const y = window.scrollY;
  if (Math.abs(y - lastScrollTop) > .1) scrollDirection = y > lastScrollTop ? 1 : -1;
  lastScrollTop = y;
  for (const carousel of carousels) {
    if (replayTimers.has(carousel)) continue;
    const {cards, phonesVisible, sceneVisible} = visibility(carousel);
    const h = window.innerHeight;
    if (!cards.width || !cards.height || cards.top >= h) {
      cancelEntrance(carousel);
      carousel.classList.remove('revealed', 'interacted', 'manual-reveal', 'gathering', 'instant');
      continue;
    }
    if (carousel.classList.contains('revealed')) {
      cancelEntrance(carousel);
      continue;
    }
    // Wait until both the whole phone arrangement and practically the whole
    // section are on screen. Then give the eye a moment to see the stack.
    if (phonesVisible >= .96 && sceneVisible >= .89) {
      if (scrollDirection > 0 && !entranceTimers.has(carousel)) {
        entranceTimers.set(carousel, setTimeout(() => {
          entranceTimers.delete(carousel);
          const v = visibility(carousel);
          if (v.phonesVisible >= .92 && v.sceneVisible >= .85 &&
              !carousel.classList.contains('revealed') && !replayTimers.has(carousel)) {
            carousel.classList.remove('instant');
            carousel.classList.add('revealed');
          }
        }, 480));
      } else if (scrollDirection < 0 && !entranceTimers.has(carousel)) {
        carousel.classList.add('instant', 'revealed');
      }
    } else if (phonesVisible < .92 || sceneVisible < .85) {
      cancelEntrance(carousel);
    }
  }
  checkChatScenes();
  checkFeatureScenes();
  checkStepScenes();
  checkFaqScenes();
}
// Reveal the chat in three timed stages after the background enters view.
// The final state is preserved when returning upward, just like the tabs scene.
function cancelChatEntrance(scene) {
  if (chatTimers.has(scene)) clearTimeout(chatTimers.get(scene));
  chatTimers.delete(scene);
}
function checkChatScenes() {
  for (const scene of chatScenes) {
    const v = visibility(scene);
    if (!v.scene.width || !v.scene.height || v.scene.top >= window.innerHeight) {
      cancelChatEntrance(scene);
      scene.classList.remove('chat-revealed', 'chat-instant');
      continue;
    }
    if (scene.classList.contains('chat-revealed')) {
      cancelChatEntrance(scene);
      continue;
    }
    if (v.sceneVisible >= .89) {
      if (scrollDirection > 0 && !chatTimers.has(scene)) {
        chatTimers.set(scene, setTimeout(() => {
          chatTimers.delete(scene);
          if (visibility(scene).sceneVisible >= .85) {
            scene.classList.remove('chat-instant');
            scene.classList.add('chat-revealed');
          }
        }, 380));
      } else if (scrollDirection < 0 && !chatTimers.has(scene)) {
        scene.classList.add('chat-instant', 'chat-revealed');
      }
    } else if (v.sceneVisible < .85) {
      cancelChatEntrance(scene);
    }
  }
}
// Reveal each arrow followed by its caption, top to bottom, on downward entry.
function cancelFeatureEntrance(scene) {
  if (featureTimers.has(scene)) clearTimeout(featureTimers.get(scene));
  featureTimers.delete(scene);
}
function checkFeatureScenes() {
  for (const scene of featureScenes) {
    const v = visibility(scene);
    if (!v.scene.width || !v.scene.height || v.scene.top >= window.innerHeight) {
      cancelFeatureEntrance(scene);
      scene.classList.remove('features-revealed', 'features-instant');
      continue;
    }
    if (scene.classList.contains('features-revealed')) {
      cancelFeatureEntrance(scene);
      continue;
    }
    if (v.sceneVisible >= .89) {
      if (scrollDirection > 0 && !featureTimers.has(scene)) {
        featureTimers.set(scene,setTimeout(() => {
          featureTimers.delete(scene);
          if (visibility(scene).sceneVisible >= .85) {
            scene.classList.remove('features-instant');
            scene.classList.add('features-revealed');
          }
        }, 380));
      } else if (scrollDirection < 0 && !featureTimers.has(scene)) {
        scene.classList.add('features-instant', 'features-revealed');
      }
    } else if (v.sceneVisible < .85) {
      cancelFeatureEntrance(scene);
    }
  }
}
// The train-window sequence follows the existing layout: card, connector,
// card, connector, card. Mobile retains its original vertical card layout.
function cancelStepEntrance(scene) {
  if (stepTimers.has(scene)) clearTimeout(stepTimers.get(scene));
  stepTimers.delete(scene);
}
function checkStepScenes() {
  for (const scene of stepScenes) {
    const v = visibility(scene);
    if (!v.scene.width || !v.scene.height || v.scene.top >= window.innerHeight) {
      cancelStepEntrance(scene);
      scene.classList.remove('steps-revealed', 'steps-instant');
      continue;
    }
    // Returning toward the preceding block restores the window-only entrance.
    if (v.scene.top > 0 && v.sceneVisible < .80) {
      cancelStepEntrance(scene);
      scene.classList.remove('steps-revealed', 'steps-instant');
      continue;
    }
    if (scene.classList.contains('steps-revealed')) {
      cancelStepEntrance(scene);
      continue;
    }
    if (v.sceneVisible >= .89) {
      if (scrollDirection > 0 && !stepTimers.has(scene)) {
        stepTimers.set(scene,setTimeout(() => {
          stepTimers.delete(scene);
          if (visibility(scene).sceneVisible >= .85) {
            scene.classList.remove('steps-instant');
            scene.classList.add('steps-revealed');
          }
        }, 380));
      } else if (scrollDirection < 0 && !stepTimers.has(scene)) {
        scene.classList.add('steps-instant', 'steps-revealed');
      }
    } else if (v.sceneVisible < .85) {
      cancelStepEntrance(scene);
    }
  }
}
// FAQ follows the reading order: desktop left, right, left, right, left.
// On mobile, each original accordion question appears with its own arrow.
function cancelFaqEntrance(scene) {
  if (faqTimers.has(scene)) clearTimeout(faqTimers.get(scene));
  faqTimers.delete(scene);
}
function checkFaqScenes() {
  for (const scene of faqScenes) {
    const v = visibility(scene);
    if (!v.scene.width || !v.scene.height || v.scene.top >= window.innerHeight) {
      cancelFaqEntrance(scene);
      scene.classList.remove('faq-revealed', 'faq-instant');
      continue;
    }
    if (v.scene.top > 0 && v.sceneVisible < .80) {
      cancelFaqEntrance(scene);
      scene.classList.remove('faq-revealed','faq-instant');
      continue;
    }
    if (scene.classList.contains('faq-revealed')) {
      cancelFaqEntrance(scene);
      continue;
    }
    if (v.sceneVisible >= .89) {
      if (scrollDirection > 0 && !faqTimers.has(scene)) {
        faqTimers.set(scene,setTimeout(() => {
          faqTimers.delete(scene);
          if (visibility(scene).sceneVisible >= .85) {
            scene.classList.remove('faq-instant');
            scene.classList.add('faq-revealed');
          }
        }, 380));
      } else if (scrollDirection < 0 && !faqTimers.has(scene)) {
        scene.classList.add('faq-instant', 'faq-revealed');
      }
    } else if (v.sceneVisible < .85) {
      cancelFaqEntrance(scene);
    }
  }
}
function queueVisibilityCheck() {
  if (!visibilityFrame) visibilityFrame = requestAnimationFrame(checkCarousels);
}
window.addEventListener('scroll', queueVisibilityCheck, {passive:true});
window.addEventListener('resize', queueVisibilityCheck, {passive:true});
window.addEventListener('load', queueVisibilityCheck);
window.addEventListener('pageshow', queueVisibilityCheck);
window.visualViewport?.addEventListener('resize', queueVisibilityCheck, {passive:true});
reduced.addEventListener('change', queueVisibilityCheck);
queueVisibilityCheck();
// Replay from the current pose: smoothly gather the screens, then fan out again.
const desktopCarousel = document.querySelector('.desktop-carousel');
desktopCarousel.setAttribute('role', 'button');
desktopCarousel.setAttribute('tabindex', '0');
desktopCarousel.setAttribute('aria-label', 'Приложения для билетов, жилья, карт и бронирований — повторить анимацию экранов');
desktopCarousel.title = 'Нажмите, чтобы повторить анимацию';
function replayCarousel(carousel) {
  cancelEntrance(carousel);
  cancelReplay(carousel);
  carousel.classList.remove('instant', 'interacted');
  carousel.classList.add('manual-reveal', 'gathering');
  carousel.classList.remove('revealed');
  replayTimers.set(carousel, setTimeout(() => {
    replayTimers.delete(carousel);
    carousel.classList.remove('gathering');
    carousel.classList.add('revealed');
  }, 780));
}
desktopCarousel.addEventListener('click', () => replayCarousel(desktopCarousel));
desktopCarousel.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    replayCarousel(desktopCarousel);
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
    const carousel = document.querySelector('.mobile-carousel');
    const index = Number(button.dataset.index);
    if (button.classList.contains('mobile-phone') && index === current) {
      replayCarousel(carousel);
    } else {
      cancelEntrance(carousel);
      cancelReplay(carousel);
      carousel.classList.remove('gathering', 'manual-reveal', 'instant');
      carousel.classList.add('interacted', 'revealed');
      selectPhone(index);
    }
  });
}
const mobileCarousel = document.querySelector('.mobile-carousel');
let touchX = null;
mobileCarousel.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, {passive:true});
mobileCarousel.addEventListener('touchend', e => {
  if(touchX === null) return;
  const delta = e.changedTouches[0].clientX - touchX;
  if(Math.abs(delta) > 40) {
    cancelEntrance(mobileCarousel);
    cancelReplay(mobileCarousel);
    mobileCarousel.classList.remove('gathering', 'manual-reveal', 'instant');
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
// Demo registration modal. No email addresses are stored or sent in prototype mode.
const demoDialog = document.querySelector('#demo-dialog');
const demoForm = document.querySelector('#demo-form');
const demoEmail = document.querySelector('#demo-email');
const demoError = document.querySelector('#demo-email-error');
const demoSuccess = document.querySelector('#demo-success');
let demoSource = '';
// Add the authorized analytics property/counter here when supplied.
// Only anonymous interaction events are emitted; never send an email address.
const demoAnalytics = { ga4: '', metrika: '115251897' };
const analyticsConsentKey = 'voya-analytics-consent-v1';
function readAnalyticsConsent() {
  try { return localStorage.getItem(analyticsConsentKey); } catch { return null; }
}
let analyticsConsent = readAnalyticsConsent();
let analyticsStarted = false;
function loadDemoAnalyticsScript(src) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}
function initDemoAnalytics() {
  if (analyticsConsent !== 'accepted' || analyticsStarted) return;
  analyticsStarted = true;
  if (/^G-[A-Z0-9]+$/.test(demoAnalytics.ga4)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
    window.gtag('js',new Date());
    window.gtag('config',demoAnalytics.ga4,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    loadDemoAnalyticsScript('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(demoAnalytics.ga4));
  }
  if (/^\d+$/.test(demoAnalytics.metrika)) {
    window.ym = window.ym || function(){(window.ym.a=window.ym.a||[]).push(arguments)};
    window.ym.l = Date.now();
    window.ym(Number(demoAnalytics.metrika),'init',{clickmap:false,trackLinks:true,accurateTrackBounce:true,webvisor:false});
    loadDemoAnalyticsScript('https://mc.yandex.ru/metrika/tag.js?id='+encodeURIComponent(demoAnalytics.metrika));
  }
}
initDemoAnalytics();
const demoEventNames = new Set(['demo_open','demo_form_submit']);
function trackDemoEvent(name, source) {
  if (!demoEventNames.has(name)) return;
  const data = {placement:source, mode:'prototype', device:widthQuery.matches?'mobile':'desktop'};
  window.dispatchEvent(new CustomEvent('voya:demo-event',{detail:{event:name,...data}}));
  if (analyticsConsent !== 'accepted' || !analyticsStarted) return;
  if (demoAnalytics.ga4 && typeof window.gtag === 'function') {
    window.gtag('event', name, data);
  }
  if (demoAnalytics.metrika && typeof window.ym === 'function') {
    window.ym(Number(demoAnalytics.metrika), 'reachGoal', name, data);
  }
}
function openDemo(button) {
  if (demoDialog.open) return;
  demoSource = button.closest('.scene-final') ? 'footer' : 'hero';
  demoForm.reset();document.querySelector('#demo-consent-error').hidden=true;
  demoForm.hidden = false;
  demoSuccess.hidden = true;
  demoError.hidden = true;
  demoEmail.removeAttribute('aria-invalid');
  demoDialog.showModal();
  demoEmail.focus();
  trackDemoEvent('demo_open',demoSource);
}
for (const button of document.querySelectorAll('.demo-button')) {
  button.setAttribute('aria-haspopup','dialog');
  button.addEventListener('click', () => openDemo(button));
}
demoEmail.addEventListener('input', () => {
  demoError.hidden = true;
  demoEmail.removeAttribute('aria-invalid');
});
demoForm.addEventListener('submit', event => {
  event.preventDefault();
  if (demoForm.hidden) return;
  const email = demoEmail.value.trim();
  if (!email || !demoEmail.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    demoError.textContent = 'Введи корректный адрес электронной почты, например name@example.com.';
    demoError.hidden = false;
    demoEmail.setAttribute('aria-invalid','true');
    demoEmail.focus();
    return;
  }
  if (!document.querySelector('#demo-consent').checked) { document.querySelector('#demo-consent-error').hidden=false; document.querySelector('#demo-consent').focus(); return; }
  trackDemoEvent('demo_form_submit',demoSource);
  demoForm.reset();document.querySelector('#demo-consent-error').hidden=true;
  demoForm.hidden = true;
  demoSuccess.hidden = false;
  document.querySelector('#demo-done').focus();
});
demoDialog.querySelector('.demo-close').addEventListener('click',()=>demoDialog.close());
document.querySelector('#demo-done').addEventListener('click',()=>demoDialog.close());
demoDialog.addEventListener('click',e=>{if(e.target===demoDialog)demoDialog.close()});
demoDialog.addEventListener('close',()=>{demoForm.reset();document.querySelector('#demo-consent-error').hidden=true;demoError.hidden=true;demoEmail.removeAttribute('aria-invalid')});
const faq = [
 ['Можно ли доверять проверке AI?', 'AI помогает анализировать информацию, находить несоответствия и важные условия. Критически важные правила и требования рекомендуется подтверждать у официальных источников.'],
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

// Mobile menu: original hamburger becomes a real, keyboard-accessible navigation.
const mobileMenuButton = document.querySelector('.mobile-menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
function setMobileMenu(open, restoreFocus = false) {
  mobileNav.hidden = !open;
  mobileMenuButton.setAttribute('aria-expanded', String(open));
  mobileMenuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (restoreFocus) mobileMenuButton.focus();
}
mobileMenuButton.addEventListener('click', () => setMobileMenu(mobileNav.hidden));
mobileNav.addEventListener('click', e => {
  if (e.target.closest('a')) setMobileMenu(false, true);
});
document.addEventListener('click', e => {
  if (!mobileNav.hidden && !mobileNav.contains(e.target) && !mobileMenuButton.contains(e.target)) setMobileMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !mobileNav.hidden) { e.preventDefault(); setMobileMenu(false, true); }
});
widthQuery.addEventListener('change', () => setMobileMenu(false));

// Consent: external analytics are opt-in, including on the first visit.
const cookieBanner = document.querySelector('#cookie-banner');
const cookieSettings = document.querySelector('#cookie-settings');
const privacyDialog = document.querySelector('#privacy-dialog');
function renderCookieChoice(open = false) {
  cookieBanner.hidden = !open && (analyticsConsent === 'accepted' || analyticsConsent === 'rejected');
}
function setAnalyticsConsent(choice) {
  const wasStarted = analyticsStarted;
  analyticsConsent = choice;
  try { localStorage.setItem(analyticsConsentKey, choice); } catch {}
  renderCookieChoice();
  if (choice === 'accepted') initDemoAnalytics();
  else if (wasStarted) {
    // Stop this counter and reload without its script. No future goals are sent.
    if (demoAnalytics.metrika && typeof window.ym === 'function') {
      window.ym(Number(demoAnalytics.metrika), 'destruct');
    }
    if (demoAnalytics.ga4) window['ga-disable-'+demoAnalytics.ga4] = true;
    window.location.reload();
  }
}
renderCookieChoice();
document.querySelector('#cookie-accept').addEventListener('click', () => setAnalyticsConsent('accepted'));
document.querySelector('#cookie-reject').addEventListener('click', () => setAnalyticsConsent('rejected'));
cookieSettings.addEventListener('click', () => {
  renderCookieChoice(true);
  document.querySelector('#cookie-reject').focus();
});
document.querySelectorAll('[data-open-privacy]').forEach(button => {
  button.addEventListener('click', () => privacyDialog.showModal());
});
privacyDialog.querySelector('.privacy-close').addEventListener('click', () => privacyDialog.close());
privacyDialog.addEventListener('click', e => { if(e.target === privacyDialog) privacyDialog.close(); });
window.addEventListener('storage', e => {
  if (e.key === analyticsConsentKey && e.newValue !== analyticsConsent) {
    analyticsConsent = e.newValue;
    if (analyticsConsent === 'accepted') { renderCookieChoice(); initDemoAnalytics(); }
    else if (analyticsStarted) {
      if (demoAnalytics.metrika && typeof window.ym === 'function') window.ym(Number(demoAnalytics.metrika), 'destruct');
      window.location.reload();
    } else renderCookieChoice();
  }
});
function updateFooterLinks() {
  const layout = widthQuery.matches ? 'mobile' : 'desktop';
  document.querySelectorAll('[data-footer-section]').forEach(a => { a.href = '#'+layout+'-'+a.dataset.footerSection; });
}
updateFooterLinks();
widthQuery.addEventListener('change',updateFooterLinks);
