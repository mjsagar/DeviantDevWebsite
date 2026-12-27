// Deviant Dev — homepage behaviour. The 3D scene is loaded lazily from scene.js.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

// Header elevation on scroll
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu
const toggle = document.querySelector('.menu-toggle');
const links = document.getElementById('nav-links');
const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    links.classList.toggle('open', open);
};
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); toggle.focus(); }
});

// Scroll-spy for the nav
const navAnchors = [...links.querySelectorAll('a[href^="#"]')];
const spySections = [...document.querySelectorAll('main section[id]')];
let spyQueued = false;
const updateSpy = () => {
    spyQueued = false;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let current = spySections[0];
    if (!spySections.length || !navAnchors.length) return;
    for (const s of spySections) if (s.getBoundingClientRect().top <= window.innerHeight * 0.4) current = s;
    if (atBottom) current = spySections[spySections.length - 1];
    navAnchors.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${current.id}`));
};
window.addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(updateSpy); } }, { passive: true });
updateSpy();

// Reveal on scroll
const revealables = document.querySelectorAll('.reveal');
if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('is-in'));
} else {
    const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target;
            const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
            el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 60}ms`;
            el.classList.add('is-in');
            el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
            io.unobserve(el);
        }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealables.forEach((el) => io.observe(el));
}

// 3D tilt on product cards (mouse/trackpad only, never with reduced motion)
if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll('.card').forEach((card) => {
        const max = card.classList.contains('card-feature') ? 4 : 7;
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            card.classList.add('tilting');
            card.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
            card.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
            card.style.setProperty('--mx', `${px * 100}%`);
            card.style.setProperty('--my', `${py * 100}%`);
        });
        card.addEventListener('pointerleave', () => {
            card.classList.remove('tilting');
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        });
    });
}

// Copy email
const copyBtn = document.querySelector('.copy-email');
const status = document.getElementById('copy-status');
copyBtn?.addEventListener('click', async () => {
    const label = copyBtn.querySelector('span');
    try {
        await navigator.clipboard.writeText(copyBtn.dataset.email);
        label.textContent = 'Copied';
        status.textContent = 'Email address copied to clipboard';
    } catch {
        label.textContent = copyBtn.dataset.email;
        status.textContent = 'Copy failed. The address is shown on the button.';
    }
    copyBtn.classList.add('copied');
    setTimeout(() => { label.textContent = 'Copy email'; copyBtn.classList.remove('copied'); }, 2400);
});

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

// ---------- Lazy 3D hero ----------
function hasWebGL() {
    try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch { return false; }
}

const canvas = document.getElementById('scene');
const saveData = navigator.connection?.saveData === true;

if (canvas && hasWebGL() && !saveData) {
    const boot = () => import('./scene.js')
        .then(({ startScene }) => startScene(canvas, { reduceMotion: reduceMotion.matches }))
        .then(() => document.documentElement.classList.add('webgl-ready'))
        .catch((err) => console.warn('3D scene unavailable, using fallback.', err));
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    if (document.readyState === 'complete') idle(boot);
    else window.addEventListener('load', () => idle(boot), { once: true });
}
