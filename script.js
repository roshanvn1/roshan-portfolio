// ============================================================
// ROSHAN V N — Portfolio interactions (Grid theme)
// ============================================================
document.documentElement.classList.add('js');

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HAS_GSAP = !!(window.gsap && window.ScrollTrigger && window.ScrollToPlugin);
if (HAS_GSAP) gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

document.addEventListener('DOMContentLoaded', () => {
    initMode();
    initGrid();
    initBoot(() => {
        scrambleName();
        initCounters();
    });
    initCursor();
    initProjects();
    initTilt();
    initModal();
    initNav();
    initReveal();
    initCopy();
});

// ---------- helpers ----------
function lockScroll(on) { document.body.classList.toggle('locked', on); }

function scrollToTarget(target) {
    if (!target) return;
    if (HAS_GSAP) {
        gsap.to(window, { scrollTo: { y: target, autoKill: true }, duration: REDUCED ? 0 : 1, ease: 'power3.inOut' });
    } else {
        target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
    }
}

// ============================================================
// LEGACY (cyan) / ARES (red) palette switch
// ============================================================
function initMode() {
    const btn = document.getElementById('mode-toggle');
    const label = document.getElementById('mode-label');
    const apply = (ares) => {
        document.body.classList.toggle('ares', ares);
        btn.setAttribute('aria-pressed', String(ares));
        label.textContent = ares ? 'ARES' : 'LEGACY';
        document.querySelector('meta[name="theme-color"]').content = ares ? '#100000' : '#000000';
        window.dispatchEvent(new Event('gridmode'));
    };
    let saved = false;
    try { saved = localStorage.getItem('grid-mode') === 'ares'; } catch (e) { /* storage blocked */ }
    apply(saved);
    btn.addEventListener('click', () => {
        const ares = !document.body.classList.contains('ares');
        apply(ares);
        try { localStorage.setItem('grid-mode', ares ? 'ares' : 'legacy'); } catch (e) { /* storage blocked */ }
    });
}

// ============================================================
// BOOT SEQUENCE (once per tab session)
// ============================================================
function initBoot(onDone) {
    const boot = document.getElementById('boot');
    const log = document.getElementById('boot-log');
    const fill = document.getElementById('boot-bar-fill');
    let seen = false;
    try { seen = sessionStorage.getItem('booted') === '1'; } catch (e) { /* storage blocked */ }

    let finished = false;
    const finish = () => {
        if (finished) return;
        finished = true;
        boot.classList.add('done');
        try { sessionStorage.setItem('booted', '1'); } catch (e) { /* storage blocked */ }
        window.removeEventListener('keydown', finish);
        boot.removeEventListener('click', finish);
        onDone();
    };
    if (seen || REDUCED) { boot.classList.add('done'); finished = true; onDone(); return; }

    window.addEventListener('keydown', finish);
    boot.addEventListener('click', finish);

    const lines = [
        '> ESTABLISHING LINK ............ OK',
        '> LOADING USER PROGRAM ......... OK',
        '> COMPILING PROJECT ARCHIVE .... 8 FOUND',
        '> CALIBRATING LIGHT LINES ...... OK',
        '> WELCOME TO THE GRID.'
    ];
    let i = 0;
    const step = () => {
        if (finished) return;
        if (i < lines.length) {
            log.textContent += (i ? '\n' : '') + lines[i];
            i++;
            fill.style.width = (i / lines.length * 100) + '%';
            setTimeout(step, 260);
        } else {
            setTimeout(finish, 350);
        }
    };
    setTimeout(step, 200);
}

// ============================================================
// THE GRID — neon mesh that bulges away from the cursor
// ============================================================
function initGrid() {
    const canvas = document.getElementById('grid-canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const CELL = 54, RADIUS = 170, PUSH = 30;
    let w = 0, h = 0, cols = 0, rows = 0, nodes = [];
    let rgbA = '0,234,255', rgbB = '255,42,77';
    const mouse = { x: -9999, y: -9999, sx: -9999, sy: -9999, on: false };
    let raf = 0, t0 = performance.now();

    function readColors() {
        const cs = getComputedStyle(document.body);
        rgbA = cs.getPropertyValue('--c-rgb').trim() || rgbA;
        rgbB = cs.getPropertyValue('--c2-rgb').trim() || rgbB;
        if (REDUCED) draw(performance.now());
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth; h = window.innerHeight;
        canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cols = Math.ceil(w / CELL) + 3; rows = Math.ceil(h / CELL) + 3;
        nodes = [];
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
            const bx = (i - 1) * CELL, by = (j - 1) * CELL;
            nodes.push({ bx, by, x: bx, y: by, p: i * 0.42 + j * 0.31 });
        }
        if (REDUCED) draw(performance.now());
    }

    const at = (i, j) => nodes[j * cols + i];

    function meshPath() {
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
            ctx.moveTo(at(0, j).x, at(0, j).y);
            for (let i = 1; i < cols; i++) ctx.lineTo(at(i, j).x, at(i, j).y);
        }
        for (let i = 0; i < cols; i++) {
            ctx.moveTo(at(i, 0).x, at(i, 0).y);
            for (let j = 1; j < rows; j++) ctx.lineTo(at(i, j).x, at(i, j).y);
        }
    }

    function draw(now) {
        const time = (now - t0) / 1000;
        mouse.sx += (mouse.x - mouse.sx) * 0.15;
        mouse.sy += (mouse.y - mouse.sy) * 0.15;

        for (const n of nodes) {
            let tx = n.bx, ty = n.by;
            if (!REDUCED) { tx += Math.sin(time * 0.8 + n.p) * 3; ty += Math.cos(time * 0.9 + n.p) * 3; }
            if (mouse.on) {
                const dx = tx - mouse.sx, dy = ty - mouse.sy, d2 = dx * dx + dy * dy;
                if (d2 > 1 && d2 < RADIUS * RADIUS) {
                    const d = Math.sqrt(d2), f = 1 - d / RADIUS;
                    tx += dx / d * f * PUSH; ty += dy / d * f * PUSH;
                }
            }
            n.x += (tx - n.x) * 0.14; n.y += (ty - n.y) * 0.14;
        }

        ctx.clearRect(0, 0, w, h);

        // base mesh: primary neon, faint
        meshPath();
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${rgbA},0.16)`;
        ctx.stroke();

        // grid intersections
        ctx.fillStyle = `rgba(${rgbA},0.45)`;
        for (const n of nodes) ctx.fillRect(n.x - 1, n.y - 1, 2, 2);

        // around the cursor the mesh lights up in the secondary neon
        if (mouse.on) {
            ctx.save();
            ctx.beginPath(); ctx.arc(mouse.sx, mouse.sy, RADIUS, 0, Math.PI * 2); ctx.clip();
            const g = ctx.createRadialGradient(mouse.sx, mouse.sy, 0, mouse.sx, mouse.sy, RADIUS);
            g.addColorStop(0, `rgba(${rgbB},0.9)`);
            g.addColorStop(0.55, `rgba(${rgbA},0.55)`);
            g.addColorStop(1, `rgba(${rgbA},0)`);
            meshPath();
            ctx.strokeStyle = g; ctx.lineWidth = 1.4;
            ctx.shadowColor = `rgb(${rgbB})`; ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.restore();
        }

        if (!REDUCED) raf = requestAnimationFrame(draw);
    }

    window.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        if (!mouse.on) { mouse.sx = e.clientX; mouse.sy = e.clientY; }
        mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { mouse.on = false; });
    window.addEventListener('gridmode', readColors);
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });
    document.addEventListener('visibilitychange', () => {
        cancelAnimationFrame(raf);
        if (!document.hidden && !REDUCED) raf = requestAnimationFrame(draw);
    });

    resize();
    readColors();
    if (!REDUCED) raf = requestAnimationFrame(draw);
}

// ============================================================
// HERO NAME DECODE
// ============================================================
function scrambleName() {
    const el = document.querySelector('.hero-name');
    if (!el) return;
    const final = el.dataset.text;
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/\\|#';
    const run = () => {
        if (REDUCED || el.dataset.busy) return;
        el.dataset.busy = '1';
        let frame = 0;
        const total = 24;
        const tick = () => {
            frame++;
            el.textContent = final.split('').map((ch, i) => {
                if (ch === ' ') return ' ';
                return frame / total > i / final.length ? ch : glyphs[Math.floor(Math.random() * glyphs.length)];
            }).join('');
            if (frame < total) requestAnimationFrame(tick);
            else { el.textContent = final; delete el.dataset.busy; }
        };
        tick();
    };
    run();
    el.addEventListener('mouseenter', run);
}

// ============================================================
// DISC CURSOR + CLICK PULSE
// ============================================================
function initCursor() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const disc = document.getElementById('disc-cursor');
    let x = -100, y = -100, dx = -100, dy = -100;
    window.addEventListener('pointermove', e => {
        x = e.clientX; y = e.clientY;
        disc.classList.add('on');
        disc.classList.toggle('hover', !!e.target.closest('a, button, .project-card, .domain-card, .skill-tag'));
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => disc.classList.remove('on'));
    const loop = () => {
        dx += (x - dx) * 0.25; dy += (y - dy) * 0.25;
        disc.style.transform = `translate(${dx}px, ${dy}px)`;
        requestAnimationFrame(loop);
    };
    loop();

    if (REDUCED) return;
    window.addEventListener('pointerdown', e => {
        const p = document.createElement('span');
        p.className = 'pulse';
        p.style.left = e.clientX + 'px';
        p.style.top = e.clientY + 'px';
        document.body.appendChild(p);
        p.addEventListener('animationend', () => p.remove());
    });
}

// ============================================================
// PROJECTS — pinned horizontal ride on desktop, swipe on touch
// ============================================================
function initProjects() {
    const section = document.getElementById('projects');
    const viewport = document.getElementById('projects-viewport');
    const track = document.getElementById('projects-track');
    const prev = document.getElementById('proj-prev-btn');
    const next = document.getElementById('proj-next-btn');
    const counter = document.getElementById('projects-counter-current');
    const thumb = document.getElementById('projects-progress-thumb');
    const cards = track.querySelectorAll('.project-card');
    const total = cards.length;
    document.getElementById('projects-counter-total').textContent = String(total).padStart(2, '0');

    function setProgress(p) {
        p = Math.min(1, Math.max(0, p || 0));
        thumb.style.transform = `scaleX(${Math.max(1 / total, p)})`;
        const idx = Math.round(p * (total - 1));
        counter.textContent = String(idx + 1).padStart(2, '0');
        prev.disabled = p <= 0.01;
        next.disabled = p >= 0.99;
    }

    let mode = null;   // 'pin' or 'native'
    let pinST = null;

    // ----- native (touch / no GSAP) -----
    const nativeProgress = () => {
        const max = viewport.scrollWidth - viewport.clientWidth;
        setProgress(max > 0 ? viewport.scrollLeft / max : 0);
    };
    viewport.addEventListener('scroll', () => { if (mode === 'native') nativeProgress(); }, { passive: true });

    function stepBy(dir) {
        if (mode === 'pin' && pinST) {
            const cur = Math.round(pinST.progress * (total - 1));
            const target = Math.min(total - 1, Math.max(0, cur + dir)) / (total - 1);
            const y = pinST.start + target * (pinST.end - pinST.start);
            gsap.to(window, { scrollTo: y, duration: REDUCED ? 0 : 0.6, ease: 'power2.out' });
        } else {
            const cardW = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
            viewport.scrollBy({ left: dir * cardW, behavior: REDUCED ? 'auto' : 'smooth' });
        }
    }
    prev.addEventListener('click', () => stepBy(-1));
    next.addEventListener('click', () => stepBy(1));

    window.addEventListener('keydown', e => {
        if (document.body.classList.contains('locked')) return;
        const r = section.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.5 || r.bottom < window.innerHeight * 0.5) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
    });

    if (!HAS_GSAP) { mode = 'native'; nativeProgress(); return; }

    const mm = gsap.matchMedia();
    mm.add('(min-width: 769px)', () => {
        mode = 'pin';
        document.documentElement.classList.remove('native-scroll');
        viewport.scrollLeft = 0;
        const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
        const tween = gsap.to(track, {
            x: () => -dist(),
            ease: 'none',
            scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => '+=' + dist(),
                pin: true,
                scrub: 0.6,
                invalidateOnRefresh: true,
                anticipatePin: 1,
                onUpdate: self => setProgress(self.progress)
            }
        });
        pinST = tween.scrollTrigger;
        setProgress(0);
        return () => {
            pinST = null;
            mode = 'native';
            document.documentElement.classList.add('native-scroll');
            nativeProgress();
        };
    });
    mm.add('(max-width: 768px)', () => { mode = 'native'; nativeProgress(); });

    // images change card heights -> recompute pin distances once they load
    window.addEventListener('load', () => ScrollTrigger.refresh());
}

// ============================================================
// 3D CARD TILT
// ============================================================
function initTilt() {
    if (REDUCED || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    document.querySelectorAll('.project-card').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `perspective(900px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateY(-6px)`;
        });
        card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
}

// ============================================================
// PROJECT MODAL
// ============================================================
function initModal() {
    const modal = document.getElementById('modal');
    const body = document.getElementById('modal-body');
    const close = document.getElementById('modal-close');
    let opener = null;

    function open(card) {
        const details = card.querySelector('.project-details');
        if (!details) return;
        opener = card;
        body.innerHTML = details.innerHTML;
        modal.hidden = false;
        lockScroll(true);
        requestAnimationFrame(() => modal.classList.add('open'));
        modal.querySelector('.modal-box').scrollTop = 0;
        close.focus();
    }
    function shut() {
        if (modal.hidden) return;
        modal.classList.remove('open');
        lockScroll(false);
        setTimeout(() => { modal.hidden = true; body.innerHTML = ''; }, REDUCED ? 0 : 300);
        if (opener) opener.focus({ preventScroll: true });
    }

    document.querySelectorAll('.project-card').forEach(card => {
        card.setAttribute('role', 'button');
        card.setAttribute('aria-haspopup', 'dialog');
        card.addEventListener('click', e => { if (!e.target.closest('a')) open(card); });
        card.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card); }
        });
    });

    close.addEventListener('click', shut);
    modal.addEventListener('click', e => { if (e.target === modal) shut(); });
    document.addEventListener('keydown', e => {
        if (modal.hidden) return;
        if (e.key === 'Escape') shut();
        if (e.key === 'Tab') {
            // keep focus inside the dialog
            const f = modal.querySelectorAll('button, a[href]');
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });
}

// ============================================================
// NAVIGATION
// ============================================================
function initNav() {
    const navbar = document.getElementById('navbar');
    const burger = document.getElementById('hamburger');
    const menu = document.getElementById('mobile-menu');

    function setMenu(openState) {
        menu.classList.toggle('active', openState);
        burger.classList.toggle('active', openState);
        burger.setAttribute('aria-expanded', String(openState));
        menu.setAttribute('aria-hidden', String(!openState));
        lockScroll(openState);
    }
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('active')));
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('active')) setMenu(false); });

    document.querySelectorAll('a[href^="#"]').forEach(a => {
        a.addEventListener('click', e => {
            const target = document.querySelector(a.getAttribute('href'));
            if (!target) return;
            e.preventDefault();
            if (menu.classList.contains('active')) setMenu(false);
            scrollToTarget(target);
        });
    });

    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // active link: whichever section crosses the middle of the screen
    const links = document.querySelectorAll('.nav-links a[data-nav]');
    const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (!en.isIntersecting) return;
            links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
        });
    }, { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('#hero, #projects, #about, #skills, #contact').forEach(s => io.observe(s));
}

// ============================================================
// SCROLL REVEAL
// ============================================================
function initReveal() {
    const io = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

// ============================================================
// TELEMETRY COUNTERS
// ============================================================
function initCounters() {
    document.querySelectorAll('.telemetry-value').forEach(el => {
        const target = parseInt(el.dataset.count, 10);
        if (isNaN(target) || REDUCED) return;
        const start = performance.now(), dur = 1400;
        const tick = now => {
            const t = Math.min(1, (now - start) / dur);
            el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
            if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
}

// ============================================================
// COPY EMAIL (falls back to the mailto: link if clipboard is blocked)
// ============================================================
function initCopy() {
    document.querySelectorAll('[data-copy]').forEach(el => {
        el.addEventListener('click', e => {
            if (!navigator.clipboard || !window.isSecureContext) return; // let mailto: open
            e.preventDefault();
            const label = el.querySelector('[data-copy-label]');
            const original = label.textContent;
            navigator.clipboard.writeText(el.dataset.copy).then(() => {
                label.textContent = 'Copied!';
                setTimeout(() => { label.textContent = original; }, 2000);
            }).catch(() => { window.location.href = el.href; });
        });
    });
}
