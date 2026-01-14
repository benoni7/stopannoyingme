// Util: clamp and lerp
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const lerp = (a, b, t) => a + (b - a) * t;

// Custom Cursor with magnetic interaction
(() => {
    const root = document.getElementById('cursor');
    const core = root.querySelector('.cursor-core');
    const ring = root.querySelector('.cursor-ring');

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const target = { x: pos.x, y: pos.y };

    function onMove(e) {
        target.x = e.clientX;
        target.y = e.clientY;
    }

    window.addEventListener('pointermove', onMove, { passive: true });

    function animate() {
        pos.x = lerp(pos.x, target.x, 0.18);
        pos.y = lerp(pos.y, target.y, 0.18);
        core.style.left = pos.x + 'px';
        core.style.top = pos.y + 'px';
        ring.style.left = pos.x + 'px';
        ring.style.top = pos.y + 'px';
        requestAnimationFrame(animate);
    }
    animate();

    // Magnetic elements
    const magnetics = Array.from(document.querySelectorAll('[data-magnetic]'));
    magnetics.forEach(el => {
        el.addEventListener('pointermove', (e) => {
            const rect = el.getBoundingClientRect();
            const mx = (e.clientX - rect.left) / rect.width; // 0..1
            const my = (e.clientY - rect.top) / rect.height; // 0..1
            el.style.setProperty('--mx', Math.round(mx * 100) + '%');
            el.style.setProperty('--my', Math.round(my * 100) + '%');
            const dx = (mx - 0.5) * 16;
            const dy = (my - 0.5) * 16;
            el.style.transform = `translate(${dx}px, ${dy}px)`;
            ring.style.width = '48px';
            ring.style.height = '48px';
        });
        el.addEventListener('pointerleave', () => {
            el.style.transform = '';
            ring.style.width = '34px';
            ring.style.height = '34px';
        });
    });
})();

// Hero Particles (canvas)
(() => {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w, h, dpr;
    const particles = [];
    const NUM = 90;

    function resize() {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function spawn() {
        particles.length = 0;
        for (let i = 0; i < NUM; i++) {
            particles.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.6,
                vy: (Math.random() - 0.5) * 0.6,
                r: Math.random() * 2 + 0.5,
                a: Math.random() * 0.6 + 0.2
            });
        }
    }
    spawn();

    function step() {
        ctx.clearRect(0, 0, w, h);
        for (const p of particles) {
            p.x += p.vx; p.y += p.vy;
            if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20;
            if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(201,154,91,${p.a})`;
            ctx.fill();
        }
        requestAnimationFrame(step);
    }
    step();
})();

// Scroll reveal for About and general content
(() => {
    const revealEls = Array.from(document.querySelectorAll('.reveal'));
    if (!('IntersectionObserver' in window)) {
        revealEls.forEach(el => el.classList.add('visible'));
        return;
    }
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });
    revealEls.forEach(el => io.observe(el));
})();

// Parallax for scenes
(() => {
    const scenes = Array.from(document.querySelectorAll('[data-scene]'));
    const onScroll = () => {
        const vh = window.innerHeight;
        scenes.forEach(scene => {
            const rect = scene.getBoundingClientRect();
            const progress = clamp(1 - Math.abs(rect.top + rect.height / 2 - vh / 2) / (vh / 1.2), 0, 1);
            scene.style.setProperty('--p', String(progress));
            const layers = scene.querySelectorAll('.layer');
            layers.forEach((layer, i) => {
                const depth = (i + 1) * 10;
                const offset = (rect.top * -1) / depth;
                layer.style.transform = `translate3d(0, ${offset}px, 0)`;
            });
        });
    };
    document.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
})();

// Projects: 3D tilt, cinematic overlays, and advanced modal
(() => {
    const cards = Array.from(document.querySelectorAll('#projects [data-tilt]'));
    const modal = document.getElementById('project-modal');
    const closeEls = modal ? Array.from(modal.querySelectorAll('[data-close]')) : [];

    cards.forEach(card => {
        const inner = card.querySelector('.card-inner');
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = (e.clientY - rect.top) / rect.height;
            const rx = (0.5 - y) * 10;
            const ry = (x - 0.5) * 12;
            inner.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) translateZ(20px)`;
        });
        card.addEventListener('pointerleave', () => {
            inner.style.transform = '';
        });
        // Click on card opens modal (buttons now in modal)
        card.addEventListener('click', () => openModal(card));
    });

    function openModal(card) {
        if (!modal) return;
        const id = card.getAttribute('data-project');
        const title = modal.querySelector('.modal-title');
        const desc = modal.querySelector('.modal-desc');
        const role = modal.querySelector('.modal-role');
        const learned = modal.querySelector('.modal-learned');
        const tools = modal.querySelector('.modal-tools');
        const slides = modal.querySelector('.modal-carousel .slides');
        const heroImg = modal.querySelector('.modal-hero-img');
        const heroTitle = modal.querySelector('.modal-hero-title');
        const heroTag = modal.querySelector('.modal-hero-tagline');

        title.textContent = card.dataset.title || `Project ${id}`;
        heroTitle.textContent = card.dataset.title || `Project ${id}`;
        heroTag.textContent = card.dataset.tagline || '';
        desc.textContent = `${card.dataset.tagline || ''} — A deeper look into the product story, goals, and outcomes.`;
        role.textContent = 'UI/UX and Front-End contributions across flows and components.';
        learned.textContent = 'Balancing motion, performance, and clarity while scaling systems.';

        // Hero image
        if (heroImg) {
            heroImg.src = `https://picsum.photos/seed/hero-${id}/1600/900`;
        }

        // Build slides
        slides.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const img = document.createElement('img');
            img.alt = `Screenshot ${i+1}`;
            img.src = `https://picsum.photos/seed/p${id}-${i}/1200/720`;
            slides.appendChild(img);
        }
        slides.style.transform = 'translateX(0)';

        // Tools from tags
        tools.innerHTML = '';
        const tagStr = card.dataset.tags || '';
        tagStr.split(',').map(s => s.trim()).filter(Boolean).forEach(t => {
            const span = document.createElement('span');
            span.className = 'tool';
            span.textContent = t;
            tools.appendChild(span);
        });

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        modal.setAttribute('aria-modal', 'true');
        document.body.style.overflow = 'hidden';

        // Wire modal CTAs
        const exploreBtn = modal.querySelector('[data-action="explore-modal"]');
        const launchBtn = modal.querySelector('[data-action="launch-modal"]');
        const figma = card.getAttribute('data-figma');
        const live = card.getAttribute('data-live');
        if (exploreBtn) {
            exploreBtn.onclick = () => { if (figma) window.location.href = figma; };
        }
        if (launchBtn) {
            launchBtn.onclick = () => { if (live) window.open(live, '_blank', 'noopener'); };
        }

        // Scroll reveals inside modal
        const revealEls = Array.from(modal.querySelectorAll('.section-block, .modal-gallery, .modal-ctas'));
        revealEls.forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(12px)';
        });
        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.transition = 'opacity .6s ease, transform .6s ease';
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    io.unobserve(entry.target);
                }
            });
        }, { root: modal.querySelector('.modal-content'), threshold: 0.15 });
        revealEls.forEach(el => io.observe(el));

        // Parallax on hero image while scrolling modal
        const contentEl = modal.querySelector('.modal-content');
        const onScroll = () => {
            const y = contentEl.scrollTop;
            const max = 120; // px parallax range
            const offset = Math.min(max, y * 0.25);
            heroImg && (heroImg.style.transform = `translateY(${offset}px) scale(1.03)`);
        };
        contentEl && contentEl.addEventListener('scroll', onScroll, { passive: true });
    }
    function closeModal() {
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        modal.setAttribute('aria-modal', 'false');
        document.body.style.overflow = '';
    }
    closeEls.forEach(el => el.addEventListener('click', closeModal));
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-backdrop')) closeModal();
        });
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
        });
        // Carousel nav
        const slides = modal.querySelector('.modal-carousel .slides');
        const prev = modal.querySelector('.modal-carousel .prev');
        const next = modal.querySelector('.modal-carousel .next');
        let index = 0;
        function update() { slides.style.transform = `translateX(-${index * 100}%)`; }
        prev && prev.addEventListener('click', () => { index = Math.max(0, index - 1); update(); });
        next && next.addEventListener('click', () => { const count = slides.children.length; index = Math.min(count - 1, index + 1); update(); });
    }
})();

// Contact form basic validation (client-only demo)
(() => {
    const form = document.getElementById('contact-form');
    const email = document.getElementById('email');
    const nameEl = document.getElementById('name');
    const message = document.getElementById('message');
    if (!form) return;
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!nameEl.value.trim() || !email.value.includes('@') || !message.value.trim()) {
            form.classList.add('shake');
            setTimeout(() => form.classList.remove('shake'), 500);
            return;
        }
        alert('Thanks! Your message has been sent.');
        form.reset();
    });
})();

// Footer year
(() => {
    const y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
})();

// Projects background particles behind section header
(() => {
    const canvas = document.getElementById('projects-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w, h, dpr;
    const particles = [];
    const NUM = 70;
    function resize() {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        w = canvas.clientWidth; h = 260;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function mount() {
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '260px';
        canvas.style.zIndex = '0';
    }
    mount(); resize();
    window.addEventListener('resize', () => { mount(); resize(); });

    for (let i = 0; i < NUM; i++) {
        particles.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2 + .5, a: Math.random() * .6 + .2, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 });
    }
    function step() {
        ctx.clearRect(0, 0, w, h);
        particles.forEach(p => {
            p.x += p.vx; p.y += p.vy;
            if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
            if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(201,154,91,${p.a})`; ctx.fill();
        });
        requestAnimationFrame(step);
    }
    step();
})();

// Experience cinematic path: avatar travels the curve, particles, and scene 3D entrances
(() => {
    const svg = document.getElementById('xp-path');
    const path = document.getElementById('xp-curve');
    const avatar = document.getElementById('xp-avatar');
    const canvas = document.getElementById('xp-canvas');
    if (!svg || !path || !avatar || !canvas) return;

    // Canvas particles
    const ctx = canvas.getContext('2d');
    let w, h, dpr;
    const particles = [];
    const MAX = 120;
    function resize() {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = w * dpr; canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);
    function addParticle(x, y) {
        if (particles.length > MAX) particles.shift();
        particles.push({ x, y, r: Math.random() * 2 + 0.5, a: 1, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 });
    }

    // Map progress to path length based on scroll through experience
    const xpSection = document.getElementById('experience');
    const pathLength = path.getTotalLength();

    function getProgress() {
        const rect = xpSection.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        const scrolled = clamp(-rect.top, 0, total);
        const p = total > 0 ? scrolled / total : 0;
        return clamp(p, 0, 1);
    }

    function updateAvatar() {
        const p = getProgress();
        const pt = path.getPointAtLength(pathLength * p);
        // Position avatar elements (CSS sticky containers align 0,0 to viewport)
        const x = (pt.x / 1000) * window.innerWidth;
        const y = (pt.y / 400) * window.innerHeight;
        const dot = avatar.querySelector('.dot');
        const spark = avatar.querySelector('.spark');
        dot.style.left = x + 'px'; dot.style.top = y + 'px';
        spark.style.left = x + 'px'; spark.style.top = y + 'px';
        addParticle(x, y);
    }

    function drawParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.a -= 0.01;
            if (p.a <= 0) { particles.splice(i, 1); continue; }
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(201,154,91,${p.a})`;
            ctx.fill();
        }
        requestAnimationFrame(drawParticles);
    }
    drawParticles();

    // Scene entrances (3D pop) when in view
    const sceneContents = Array.from(document.querySelectorAll('#experience .scene .scene-content'));
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.transform = 'translateZ(0) translateY(0)';
                entry.target.style.opacity = '1';
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.4 });
    sceneContents.forEach(el => {
        el.style.transform = 'translateY(30px)';
        el.style.opacity = '0';
        el.style.transition = 'transform .8s cubic-bezier(.2,.7,0,1), opacity .8s ease';
        io.observe(el);
    });

    // 3D hover for visuals inside scenes (reuse tilt from projects but milder)
    const visualCards = Array.from(document.querySelectorAll('#experience .visual-card'));
    visualCards.forEach(card => {
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = (e.clientY - rect.top) / rect.height;
            const rx = (0.5 - y) * 8;
            const ry = (x - 0.5) * 10;
            card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
        });
        card.addEventListener('pointerleave', () => {
            card.style.transform = '';
        });
    });

    // Attach scroll listener to move avatar along path
    const onScroll = () => updateAvatar();
    document.addEventListener('scroll', onScroll, { passive: true });
    updateAvatar();
})();


