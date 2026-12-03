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
    initTerminal();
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
    const racers = [];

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

    // point k (fractional) along mesh row/column `line`
    function along(r, k) {
        const n = r.h ? cols : rows;
        const a = Math.max(0, Math.min(n - 1, Math.floor(k))), b = Math.min(n - 1, a + 1), f = k - a;
        const p = r.h ? at(a, r.line) : at(r.line, a), q = r.h ? at(b, r.line) : at(r.line, b);
        return [p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f];
    }
    function launch(count) {
        for (let c = 0; c < count; c++) {
            const h = Math.random() < 0.6, n = h ? cols : rows, dir = Math.random() < 0.5 ? 1 : -1;
            racers.push({
                h, dir, line: 1 + Math.floor(Math.random() * ((h ? rows : cols) - 2)),
                k: dir > 0 ? -c * 3 : n - 1 + c * 3, v: 0.18 + Math.random() * 0.12,
                red: Math.random() < 0.5
            });
        }
    }
    function drawRacers() {
        for (let i = racers.length - 1; i >= 0; i--) {
            const r = racers[i], n = r.h ? cols : rows, TAIL = 7;
            r.k += r.v * r.dir;
            if ((r.dir > 0 && r.k - TAIL > n) || (r.dir < 0 && r.k + TAIL < 0)) { racers.splice(i, 1); continue; }
            const rgb = r.red ? rgbB : rgbA;
            ctx.beginPath();
            let started = false;
            for (let s = 0; s <= TAIL * 4; s++) {
                const k = r.k - r.dir * s / 4;
                if (k < 0 || k > n - 1) continue;
                const [x, y] = along(r, k);
                if (started) ctx.lineTo(x, y); else { ctx.moveTo(x, y); started = true; }
            }
            ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 3;
            ctx.shadowColor = `rgb(${rgb})`; ctx.shadowBlur = 16;
            ctx.stroke();
            if (r.k >= 0 && r.k <= n - 1) {
                const [x, y] = along(r, r.k);
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.shadowBlur = 0;
        }
    }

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

        drawRacers();
        if (!REDUCED) raf = requestAnimationFrame(draw);
    }

    window.addEventListener('lightcycle', () => { if (!REDUCED) launch(4); });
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
        disc.classList.toggle('hover', !!e.target.closest('a, button, .project-card, .stage, .pin'));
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
    const cards = [...track.querySelectorAll('.project-card')];
    const total = cards.length;
    document.getElementById('projects-counter-total').textContent = String(total).padStart(2, '0');

    // data bus: a light trace above the cards, one node per card, lit up to the current one
    const bus = document.createElement('div');
    bus.className = 'bus';
    bus.setAttribute('aria-hidden', 'true');
    bus.innerHTML = '<span class="bus-fill"></span>' + '<span class="bus-node"></span>'.repeat(total);
    track.prepend(bus);
    const fill = bus.querySelector('.bus-fill');
    const nodes = bus.querySelectorAll('.bus-node');
    const centre = c => c.offsetLeft + c.offsetWidth / 2;
    let curIdx = 0;
    function placeBus() {
        cards.forEach((c, k) => { nodes[k].style.left = centre(c) + 'px'; });
        fill.style.width = centre(cards[curIdx]) + 'px';
    }
    window.addEventListener('resize', placeBus);
    window.addEventListener('load', placeBus);

    function setProgress(p) {
        p = Math.min(1, Math.max(0, p || 0));
        thumb.style.transform = `scaleX(${Math.max(1 / total, p)})`;
        const idx = Math.round(p * (total - 1));
        if (idx !== curIdx || !fill.style.width) {
            curIdx = idx;
            fill.style.width = centre(cards[idx]) + 'px';
            nodes.forEach((n, k) => n.classList.toggle('lit', k <= idx));
            cards.forEach((c, k) => c.classList.toggle('active', k === idx));
        }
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

// ============================================================
// GRID TERMINAL — press "/" or the >_ button
// ============================================================
function initTerminal() {
    const term = document.getElementById('term');
    const out = document.getElementById('term-out');
    const form = document.getElementById('term-form');
    const input = document.getElementById('term-in');
    const toggle = document.getElementById('term-toggle');
    const history = [];
    let hIdx = 0, opener = null, greeted = false;

    const print = (text, cls) => {
        const line = document.createElement('div');
        if (cls) line.className = cls;
        line.textContent = text;
        out.appendChild(line);
        out.scrollTop = out.scrollHeight;
    };
    const setMode = ares => {
        if (document.body.classList.contains('ares') !== ares) document.getElementById('mode-toggle').click();
    };
    const go = id => { shut(); scrollToTarget(document.getElementById(id)); };

    const COMMANDS = {
        help: () => print([
            'cycle     launch light cycles across the grid',
            'derez     glitch the page out and back',
            'ares      red grid    |  legacy   cyan grid',
            'projects  about  skills  contact   jump to a section',
            'email     copy my email   |  linkedin  open my profile',
            'whoami    who built this  |  clear  |  exit'
        ].join('\n')),
        cycle: () => { window.dispatchEvent(new Event('lightcycle')); print(REDUCED ? 'Light cycles are off (reduced motion is on).' : 'Light cycles released. Close the terminal to watch.'); },
        derez: () => {
            print('Derezzing...');
            if (REDUCED) return;
            setTimeout(() => {
                shut();
                document.body.classList.add('derez');
                setTimeout(() => document.body.classList.remove('derez'), 1150);
            }, 250);
        },
        ares: () => { setMode(true); print('Grid switched to ARES.'); },
        legacy: () => { setMode(false); print('Grid switched to LEGACY.'); },
        projects: () => go('projects'),
        about: () => go('about'),
        skills: () => go('skills'),
        contact: () => go('contact'),
        email: () => {
            const mail = 'roshanvn1@gmail.com';
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(mail).then(() => print('Copied ' + mail), () => print(mail));
            } else print(mail);
        },
        linkedin: () => { window.open('https://www.linkedin.com/in/roshan-v-n/', '_blank', 'noopener'); print('Opening LinkedIn...'); },
        whoami: () => print('Roshan V N: Electronics & Communication Engineering student.\nBuilds robots, analog circuits and things from e-waste.'),
        clear: () => { out.textContent = ''; },
        exit: () => shut()
    };

    function run(raw) {
        const cmd = raw.trim().toLowerCase();
        if (!cmd) return;
        print('> ' + cmd, 'cmd');
        history.push(cmd); hIdx = history.length;
        (COMMANDS[cmd] || (() => print(`command not found: ${cmd}. Type "help".`, 'err')))();
    }

    function open() {
        if (!term.hidden) return;
        opener = document.activeElement;
        term.hidden = false;
        lockScroll(true);
        if (!greeted) { greeted = true; print('GRID OS v4.0. Type "help", or tap a command below.'); }
        input.focus();
    }
    function shut() {
        if (term.hidden) return;
        term.hidden = true;
        lockScroll(false);
        if (opener && opener.focus) opener.focus({ preventScroll: true });
    }

    toggle.addEventListener('click', open);
    document.getElementById('term-close').addEventListener('click', shut);
    term.addEventListener('click', e => { if (e.target === term) shut(); });
    document.getElementById('term-chips').addEventListener('click', e => {
        const b = e.target.closest('[data-cmd]');
        if (b) { run(b.dataset.cmd); if (!term.hidden) input.focus(); }
    });
    form.addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
    input.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' && hIdx > 0) { e.preventDefault(); input.value = history[--hIdx]; }
        if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ''; }
    });
    document.addEventListener('keydown', e => {
        if (!term.hidden) {
            if (e.key === 'Escape') shut();
            if (e.key === 'Tab') { // keep focus inside
                const f = [...term.querySelectorAll('button, input')];
                const i = f.indexOf(document.activeElement);
                if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
                else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
            }
            return;
        }
        const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
        if ((e.key === '/' || e.key === '`') && !typing && !document.body.classList.contains('locked')) { e.preventDefault(); open(); }
    });
}
