// Interactive bouncy rolling boba pearls animation on the footer stage

const BOBA_FLAVORS = [
  { name: 'tapioca', bg: 'radial-gradient(circle at 32% 28%, #704b37 0%, #3a2114 48%, #1e1008 100%)', splash: '#3a2114' },
  { name: 'caramel', bg: 'radial-gradient(circle at 32% 28%, #e8a75c 0%, #9c5221 55%, #5c2a0a 100%)', splash: '#9c5221' },
  { name: 'matcha', bg: 'radial-gradient(circle at 32% 28%, #72be8f 0%, #287046 58%, #164429 100%)', splash: '#287046' },
  { name: 'taro', bg: 'radial-gradient(circle at 32% 28%, #b39be8 0%, #6849a8 58%, #3c256b 100%)', splash: '#6849a8' },
  { name: 'honey', bg: 'radial-gradient(circle at 32% 28%, #fbe09c 0%, #d48b35 58%, #8f5310 100%)', splash: '#d48b35' }
];

export function initBobaFooterStage(hostEl) {
  if (!hostEl) return;
  const stage = hostEl.querySelector('.boba-stage');
  if (!stage) return;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pearls = [];
  const count = 8;

  function createPearl(index, dropFromTop = false) {
    const flavor = BOBA_FLAVORS[index % BOBA_FLAVORS.length];
    const size = 15 + ((index * 3) % 7); // 15..21px
    const width = stage.clientWidth || window.innerWidth || 960;
    const x = dropFromTop
      ? Math.max(24, Math.random() * (width - 48))
      : 30 + ((width - 80) / Math.max(1, count - 1)) * index;
    const floorY = 6 + (index % 2) * 2;
    const dir = index % 2 === 0 ? 1 : -1;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'boba-pearl';
    btn.setAttribute('aria-label', `Pecahkan bola boba ${flavor.name}`);
    btn.title = 'Klik boba untuk memecahkan!';
    btn.style.width = `${size}px`;
    btn.style.height = `${size}px`;
    btn.style.background = flavor.bg;

    const pearl = {
      el: btn,
      flavor,
      size,
      x,
      y: dropFromTop ? 44 : floorY + Math.random() * 14,
      vx: dir * (0.42 + (index % 4) * 0.16),
      vy: dropFromTop ? -0.4 : (Math.random() * 1.1 + 0.5),
      floorY,
      angle: Math.random() * 360,
      squish: 0,
      popped: false,
      hopTimer: Math.random() * 120 + 40
    };

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      popPearl(pearl);
    });

    stage.appendChild(btn);
    return pearl;
  }

  function spawnSplash(pearl) {
    const cx = pearl.x + pearl.size / 2;
    const cy = pearl.y + pearl.size / 2;

    for (let i = 0; i < 7; i++) {
      const drop = document.createElement('span');
      drop.className = 'boba-splash';
      const ang = (Math.PI * 2 * i) / 7 + (Math.random() * 0.35 - 0.17);
      const dist = 16 + Math.random() * 18;
      drop.style.left = `${cx}px`;
      drop.style.bottom = `${cy}px`;
      drop.style.background = pearl.flavor.splash;
      drop.style.setProperty('--dx', `${Math.round(Math.cos(ang) * dist)}px`);
      drop.style.setProperty('--dy', `${Math.round(Math.sin(ang) * dist + 10)}px`);
      stage.appendChild(drop);
      setTimeout(() => drop.remove(), 480);
    }

    const popTag = document.createElement('span');
    popTag.className = 'boba-pop-label';
    popTag.textContent = 'pop!';
    popTag.style.left = `${cx}px`;
    popTag.style.bottom = `${cy + 6}px`;
    stage.appendChild(popTag);
    setTimeout(() => popTag.remove(), 550);
  }

  function popPearl(pearl) {
    if (pearl.popped) return;
    pearl.popped = true;
    pearl.el.classList.add('is-popping');
    spawnSplash(pearl);

    setTimeout(() => {
      const idx = pearls.indexOf(pearl);
      pearl.el.remove();
      if (idx !== -1) {
        const nextFlavorIdx = Math.floor(Math.random() * BOBA_FLAVORS.length);
        pearls[idx] = createPearl(nextFlavorIdx, true);
      }
    }, 1150);
  }

  for (let i = 0; i < count; i++) {
    pearls.push(createPearl(i, false));
  }

  function renderFrame() {
    const stageWidth = stage.clientWidth || window.innerWidth || 960;

    for (const p of pearls) {
      if (p.popped) continue;

      if (!prefersReduced) {
        p.x += p.vx;
        p.vy -= 0.14; // gravity pulls down toward floor
        p.y += p.vy;
        p.angle += p.vx * 5.2;

        if (p.y <= p.floorY) {
          p.y = p.floorY;
          if (Math.abs(p.vy) > 0.65) {
            p.vy = Math.abs(p.vy) * 0.64;
            p.squish = 1;
          } else {
            p.vy = 0;
          }
        }

        p.hopTimer -= 1;
        if (p.hopTimer <= 0 && p.y <= p.floorY + 0.5) {
          p.vy = 1.65 + Math.random() * 1.15;
          p.hopTimer = 85 + Math.random() * 140;
          p.squish = 0.85;
        }

        if (p.x <= 8) {
          p.x = 8;
          p.vx = Math.abs(p.vx);
        } else if (p.x >= stageWidth - p.size - 8) {
          p.x = stageWidth - p.size - 8;
          p.vx = -Math.abs(p.vx);
        }

        p.squish *= 0.82;
      }

      const sx = 1 + p.squish * 0.24;
      const sy = 1 - p.squish * 0.22;
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(-p.y).toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) rotate(${p.angle.toFixed(1)}deg)`;
    }

    if (!prefersReduced) {
      requestAnimationFrame(renderFrame);
    }
  }

  requestAnimationFrame(renderFrame);
}
