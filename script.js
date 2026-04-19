/* SIMR — Interactions */

// ---- Loader ----
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('loader').classList.add('done'), 1600);
});

// ---- Nav scroll state ----
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
});

// ---- Mobile drawer ----
const menuToggle = document.getElementById('menuToggle');
const drawer = document.getElementById('drawer');
if (menuToggle && drawer) {
  const toggle = (force) => {
    const willOpen = force !== undefined ? force : !drawer.classList.contains('open');
    drawer.classList.toggle('open', willOpen);
    menuToggle.classList.toggle('open', willOpen);
    document.body.style.overflow = willOpen ? 'hidden' : '';
  };
  menuToggle.addEventListener('click', () => toggle());
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggle(false)));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
}

// ---- Reveal on scroll ----
const io = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

// ---- Stats counter ----
const counterIO = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const end = parseInt(el.dataset.count, 10);
    const dur = 1800;
    const start = performance.now();
    const tick = now => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(end * eased) + (end === 100 ? '' : '+');
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = end + (end === 100 ? '%' : '+');
    };
    requestAnimationFrame(tick);
    counterIO.unobserve(el);
  });
}, { threshold: 0.6 });

document.querySelectorAll('[data-count]').forEach(el => counterIO.observe(el));

// ---- Parallax running words ----
const parallaxEls = document.querySelectorAll('[data-parallax]');
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  parallaxEls.forEach(el => {
    const speed = parseFloat(el.dataset.parallax);
    const rect = el.getBoundingClientRect();
    const offset = (rect.top + y - window.innerHeight) * speed;
    el.style.transform = `translateX(${offset * 0.4}px)`;
  });
});

// ---- Tilt effect on cards ----
document.querySelectorAll('.glass-card, .product-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `translateY(-8px) perspective(900px) rotateY(${px * 5}deg) rotateX(${-py * 5}deg)`;
  });
  card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

// ---- Product slider — infinite loop, 4 visible ----
(() => {
  const viewport = document.getElementById('sliderViewport');
  if (!viewport) return;
  const track = viewport.querySelector('.slider-track');
  const prev = document.getElementById('sliderPrev');
  const next = document.getElementById('sliderNext');
  const progress = document.getElementById('sliderProgress');

  const VISIBLE = 4;
  const GAP = 24;

  const originals = Array.from(track.querySelectorAll('.product-card'));
  const originalCount = originals.length;

  // Clone originals once to create the loop
  originals.forEach(card => {
    const c = card.cloneNode(true);
    c.setAttribute('data-clone', '1');
    track.appendChild(c);
  });
  // Also clone originals to the start (so backwards scroll is also seamless)
  originals.slice().reverse().forEach(card => {
    const c = card.cloneNode(true);
    c.setAttribute('data-clone', 'start');
    track.insertBefore(c, track.firstChild);
  });

  // Fill span for progress
  let fill = progress ? progress.querySelector('span') : null;
  if (progress && !fill) {
    fill = document.createElement('span');
    progress.appendChild(fill);
  }

  let cardW = 300;
  let stepW = 324;   // cardW + GAP
  let loopW = 0;     // total width of one set of originals

  const layout = () => {
    const viewportW = viewport.clientWidth;
    const padL = parseFloat(getComputedStyle(viewport).paddingLeft) || 40;
    const padR = parseFloat(getComputedStyle(viewport).paddingRight) || 40;
    const inner = viewportW - padL - padR;
    const visible = window.innerWidth < 640 ? 1 : window.innerWidth < 900 ? 2 : window.innerWidth < 1200 ? 3 : VISIBLE;
    cardW = Math.floor((inner - GAP * (visible - 1)) / visible);
    stepW = cardW + GAP;
    loopW = stepW * originalCount;
    track.style.setProperty('--card-w', cardW + 'px');

    // Position scroll at the start of the originals (skip the reversed prefix clones)
    viewport.classList.add('teleport');
    viewport.scrollLeft = loopW;
    // Force reflow then restore smooth
    requestAnimationFrame(() => {
      viewport.classList.remove('teleport');
      updateProgress();
    });
  };

  const teleportIfNeeded = () => {
    if (loopW <= 0) return;
    const x = viewport.scrollLeft;
    if (x >= loopW * 2 - 2) {
      viewport.classList.add('teleport');
      viewport.scrollLeft = x - loopW;
      requestAnimationFrame(() => viewport.classList.remove('teleport'));
    } else if (x <= 2) {
      viewport.classList.add('teleport');
      viewport.scrollLeft = x + loopW;
      requestAnimationFrame(() => viewport.classList.remove('teleport'));
    }
  };

  const updateProgress = () => {
    if (!fill) return;
    const relative = ((viewport.scrollLeft - loopW) % loopW + loopW) % loopW;
    const ratio = loopW > 0 ? relative / loopW : 0;
    const widthPct = 100 / originalCount * VISIBLE;
    const travel = 100 - widthPct;
    fill.style.width = widthPct + '%';
    fill.style.transform = `translateX(${(ratio * travel) / widthPct * 100}%)`;
  };

  prev.addEventListener('click', () => {
    viewport.scrollBy({ left: -stepW, behavior: 'smooth' });
  });
  next.addEventListener('click', () => {
    viewport.scrollBy({ left: stepW, behavior: 'smooth' });
  });

  let scrollRAF;
  viewport.addEventListener('scroll', () => {
    cancelAnimationFrame(scrollRAF);
    scrollRAF = requestAnimationFrame(() => {
      teleportIfNeeded();
      updateProgress();
    });
  });

  // Drag
  let isDown = false, startX = 0, startScroll = 0, moved = false;
  viewport.addEventListener('mousedown', e => {
    isDown = true;
    moved = false;
    viewport.classList.add('dragging');
    startX = e.pageX;
    startScroll = viewport.scrollLeft;
  });
  window.addEventListener('mouseup', () => {
    if (!isDown) return;
    isDown = false;
    viewport.classList.remove('dragging');
  });
  window.addEventListener('mousemove', e => {
    if (!isDown) return;
    e.preventDefault();
    const dx = e.pageX - startX;
    if (Math.abs(dx) > 3) moved = true;
    viewport.scrollLeft = startScroll - dx;
  });

  // Touch (mobile)
  let touchStartX = 0, touchScroll = 0;
  viewport.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].pageX;
    touchScroll = viewport.scrollLeft;
  }, { passive: true });
  viewport.addEventListener('touchmove', e => {
    viewport.scrollLeft = touchScroll - (e.touches[0].pageX - touchStartX);
  }, { passive: true });

  // Auto-advance
  let autoTimer;
  const startAuto = () => {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => {
      if (document.hidden) return;
      viewport.scrollBy({ left: stepW, behavior: 'smooth' });
    }, 4500);
  };
  const stopAuto = () => clearInterval(autoTimer);
  viewport.addEventListener('mouseenter', stopAuto);
  viewport.addEventListener('mouseleave', startAuto);

  window.addEventListener('resize', () => {
    clearTimeout(window._slResize);
    window._slResize = setTimeout(layout, 120);
  });

  // Init
  requestAnimationFrame(() => {
    layout();
    startAuto();
  });
})();

// ---- Smooth anchor scroll ----
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length > 1) {
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
});
