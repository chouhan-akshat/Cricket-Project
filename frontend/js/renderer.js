/* renderer.js — Top-down cricket view: stadium, figures, ball, fielders */

window.Renderer = (function () {
  let canvas, ctx, W, H;

  function init(c) { canvas = c; ctx = c.getContext('2d'); resize(); window.addEventListener('resize', resize); }
  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  function clear() { ctx.clearRect(0, 0, W, H); }

  // ── Key positions ──────────────────────────────────────────
  function pos() {
    const cx = W / 2;
    return {
      cx,
      pitchTop:    H * 0.44,   // bowler crease (top)
      pitchBot:    H * 0.74,   // batter crease (bottom)
      batterX:     cx + 16,
      batterY:     H * 0.72,
      bowlerX:     cx,
      bowlerY:     H * 0.38,
      keeperX:     cx,
      keeperY:     H * 0.78,
      fielders: [
        { x: cx + 52,        y: H * 0.77, label: 'Slip 1' },
        { x: cx + 84,        y: H * 0.75, label: 'Slip 2' },
        { x: cx + 115,       y: H * 0.72, label: 'Gully' },
        { x: cx - W * 0.22,  y: H * 0.58, label: 'Cover' },
        { x: cx - W * 0.30,  y: H * 0.65, label: 'Point' },
        { x: cx - W * 0.10,  y: H * 0.51, label: 'Mid-off' },
        { x: cx + W * 0.10,  y: H * 0.51, label: 'Mid-on' },
        { x: cx + W * 0.24,  y: H * 0.65, label: 'Sq Leg' },
        { x: cx - W * 0.08,  y: H * 0.79, label: 'Fine Leg' },
      ]
    };
  }

  // ── Stadium ────────────────────────────────────────────────
  function drawStadium() {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.5);
    sky.addColorStop(0, '#070714'); sky.addColorStop(1, '#0e1a38');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // Stars
    ctx.save();
    for (let i = 0; i < 120; i++) {
      const sx = (i * 1372 % W), sy = (i * 937 % (H * 0.42));
      const r = 0.4 + (i % 3) * 0.5;
      ctx.globalAlpha = 0.25 + Math.sin(Date.now() / 1200 + i) * 0.15;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Floodlight towers
    [W * 0.06, W * 0.27, W * 0.73, W * 0.94].forEach(tx => {
      ctx.fillStyle = '#b0b0c0';
      ctx.fillRect(tx - 4, H * 0.08, 8, H * 0.40);
      ctx.fillStyle = '#d8d8e8';
      ctx.fillRect(tx - 15, H * 0.07, 30, 7);
      const g = ctx.createRadialGradient(tx, H * 0.07, 1, tx, H * 0.07, 130);
      g.addColorStop(0, 'rgba(255,250,200,0.22)'); g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(tx, H * 0.07, 130, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffde0';
      for (let l = -2; l <= 2; l++) { ctx.beginPath(); ctx.arc(tx + l * 5, H * 0.08, 2.5, 0, Math.PI * 2); ctx.fill(); }
    });

    // Crowd stands silhouette
    ctx.fillStyle = '#0e1828';
    ctx.beginPath(); ctx.moveTo(0, H * 0.14); ctx.lineTo(W * 0.25, H * 0.48); ctx.lineTo(0, H * 0.48); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, H * 0.14); ctx.lineTo(W * 0.75, H * 0.48); ctx.lineTo(W, H * 0.48); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W * 0.08, 0); ctx.lineTo(W * 0.92, 0); ctx.lineTo(W * 0.76, H * 0.30); ctx.lineTo(W * 0.24, H * 0.30); ctx.closePath(); ctx.fill();

    // Crowd dots
    ctx.save();
    const crowdColors = ['#e74c3c','#3498db','#2ecc71','#f1c40f','#e67e22','#9b59b6','#fff','#ff69b4'];
    for (let ci = 0; ci < 320; ci++) {
      const angle = (ci / 320) * Math.PI * 2;
      const rx = W * 0.44, ry = H * 0.22;
      const cx2 = W / 2 + Math.cos(angle) * rx, cy2 = H * 0.14 + Math.sin(angle) * ry * 0.4;
      if (cy2 > H * 0.43) continue;
      ctx.fillStyle = crowdColors[ci % crowdColors.length];
      ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(cx2, cy2, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Oval ground
    const oval = ctx.createRadialGradient(W / 2, H * 0.61, 15, W / 2, H * 0.64, W * 0.46);
    oval.addColorStop(0, '#3d8048'); oval.addColorStop(0.55, '#2e6b38');
    oval.addColorStop(0.78, '#1e5028'); oval.addColorStop(1, '#0d2e17');
    ctx.fillStyle = oval;
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.64, W * 0.48, H * 0.38, 0, 0, Math.PI * 2); ctx.fill();

    // Mowing stripes
    ctx.save();
    for (let s = 0; s < 9; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.64, (W * 0.48 / 9) * (s + 1), (H * 0.38 / 9) * (s + 1), 0, 0, Math.PI * 2);
      ctx.ellipse(W / 2, H * 0.64, (W * 0.48 / 9) * s, (H * 0.38 / 9) * s, 0, 0, Math.PI * 2, true);
      ctx.fill();
    }
    ctx.restore();

    // Pitch strip
    const p = pos();
    ctx.save();
    ctx.translate(W / 2, H * 0.59);
    const pitchGrad = ctx.createLinearGradient(-14, 0, 14, 0);
    pitchGrad.addColorStop(0, '#b89050'); pitchGrad.addColorStop(0.5, '#d4aa6a'); pitchGrad.addColorStop(1, '#b89050');
    ctx.fillStyle = pitchGrad;
    ctx.fillRect(-13, -H * 0.165, 26, H * 0.34);

    // Crease lines
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-30, -H * 0.135); ctx.lineTo(30, -H * 0.135); ctx.stroke(); // top crease
    ctx.beginPath(); ctx.moveTo(-30, H * 0.135);  ctx.lineTo(30, H * 0.135);  ctx.stroke(); // bottom crease

    // Stumps — top (bowler's end)
    drawStumpsLocal(ctx, 0, -H * 0.135);
    // Stumps — bottom (batter's end)
    drawStumpsLocal(ctx, 0, H * 0.135);
    ctx.restore();
  }

  function drawStumpsLocal(c, x, y) {
    c.strokeStyle = '#f0e0b0'; c.lineWidth = 2.5;
    [-7, 0, 7].forEach(ox => { c.beginPath(); c.moveTo(x + ox, y); c.lineTo(x + ox, y - 20); c.stroke(); });
    c.strokeStyle = '#ffe'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x - 10, y - 20); c.lineTo(x + 10, y - 20); c.stroke();
    c.beginPath(); c.moveTo(x - 10, y - 15); c.lineTo(x + 10, y - 15); c.stroke();
  }

  // ── Top-down figure (generic) ─────────────────────────────
  function drawTopDownFigure(x, y, opts = {}) {
    const { bodyColor = '#e74c3c', helmetColor = '#c0392b', skinColor = '#f4c17a',
            scale = 1, angle = 0, armAngle = 0, hasBat = false, isKeeper = false,
            label = '' } = opts;
    const s = (H * 0.026) * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(3, 5, s * 0.85, s * 0.45, 0, 0, Math.PI * 2); ctx.fill();

    // Body
    const bg = ctx.createRadialGradient(-s * 0.1, -s * 0.15, 0, 0, 0, s * 0.72);
    bg.addColorStop(0, lighten(bodyColor, 40)); bg.addColorStop(1, bodyColor);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.52, s * 0.65, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.52, s * 0.65, 0, 0, Math.PI * 2); ctx.stroke();

    // Arms
    ctx.save();
    ctx.rotate(armAngle);
    ctx.strokeStyle = bodyColor; ctx.lineWidth = s * 0.28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.42, -s * 0.1); ctx.lineTo(s * 0.42, s * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.1); ctx.lineTo(-s * 0.42, s * 0.55); ctx.stroke();
    ctx.restore();

    // BAT (for batter only)
    if (hasBat) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.2);
      ctx.rotate(Math.PI * 0.15);
      ctx.fillStyle = '#8B4513'; ctx.fillRect(-s * 0.08, -s * 0.15, s * 0.14, s * 0.3);
      const batGrad = ctx.createLinearGradient(-s * 0.18, 0, s * 0.18, 0);
      batGrad.addColorStop(0, '#a87820'); batGrad.addColorStop(0.5, '#e8d080'); batGrad.addColorStop(1, '#a87820');
      ctx.fillStyle = batGrad;
      ctx.fillRect(-s * 0.18, s * 0.14, s * 0.36, s * 0.6);
      ctx.strokeStyle = '#7a5010'; ctx.lineWidth = 1.2;
      ctx.strokeRect(-s * 0.18, s * 0.14, s * 0.36, s * 0.6);
      ctx.restore();
    }

    // Keeper gloves
    if (isKeeper) {
      ctx.fillStyle = '#e67e22';
      ctx.beginPath(); ctx.arc(-s * 0.55, s * 0.5, s * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.55, s * 0.5, s * 0.2, 0, Math.PI * 2); ctx.fill();
    }

    // Helmet (head)
    ctx.fillStyle = helmetColor;
    ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skinColor;
    ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.24, 0, Math.PI * 2); ctx.fill();
    // Helmet peak
    ctx.fillStyle = helmetColor;
    ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.22, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    // Eyes
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.44, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.44, s * 0.055, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // ── Bowler ─────────────────────────────────────────────────
  function drawBowler(state) {
    const p = pos();
    const t = Date.now() / 1000;

    let armAngle = 0, extraY = 0, scale = 1;
    if (state === 'run-up') {
      const run = (t * 5) % (Math.PI * 2);
      armAngle = Math.sin(run) * 0.4;
      extraY = Math.abs(Math.sin(run * 2)) * -4;
    } else if (state === 'delivery') {
      const dp = window.Game?.deliveryProgress || 0;
      armAngle = dp < 0.5 ? -dp * 2.4 : -1.2 + (dp - 0.5) * 4;
      extraY = dp < 0.3 ? -dp * 30 : -(1 - dp) * 15;
      scale = dp < 0.5 ? 1 + dp * 0.2 : 1.1 - (dp - 0.5) * 0.3;
    } else if (state === 'followthrough') {
      armAngle = Math.sin(t * 3) * 0.2 + 0.5;
    }

    drawTopDownFigure(p.bowlerX, p.bowlerY + extraY, {
      bodyColor: '#e74c3c', helmetColor: '#8b0000', skinColor: '#f4c17a',
      scale, armAngle,
    });
  }

  // ── Batter ─────────────────────────────────────────────────
  function drawBatter(state, swingProg = 0) {
    const p = pos();
    const t = Date.now() / 1000;

    let armAngle = 0;
    if (state === 'backswing')     armAngle = -0.9;
    else if (state === 'swing')    armAngle = -0.9 + swingProg * 2.4;
    else if (state === 'followthrough') armAngle = 1.2;
    else armAngle = Math.sin(t * 1.8) * 0.05;

    drawTopDownFigure(p.batterX, p.batterY, {
      bodyColor: '#1a3a6e', helmetColor: '#112255', skinColor: '#f4c17a',
      armAngle, hasBat: true,
    });
  }

  // ── Fielders ───────────────────────────────────────────────
  function drawFielders() {
    const p = pos();
    const t = Date.now() / 1000;

    // Wicket Keeper
    drawTopDownFigure(p.keeperX, p.keeperY, {
      bodyColor: '#e74c3c', helmetColor: '#8b0000', skinColor: '#f4c17a',
      scale: 0.88, isKeeper: true,
    });

    // Field players (slight bobbing animation)
    p.fielders.forEach((f, i) => {
      const bob = Math.sin(t * 1.2 + i * 0.7) * 1.5;
      drawTopDownFigure(f.x, f.y + bob, {
        bodyColor: '#e74c3c', helmetColor: '#8b0000', skinColor: '#f4c17a',
        scale: 0.82,
      });
    });
  }

  // ── Ball ───────────────────────────────────────────────────
  function drawBall(ball) {
    if (!ball || ball.x == null) return;
    const { x, y, color = '#cc2222', trail = [], rotation = 0 } = ball;
    const r = 10;

    // Trail
    trail.forEach((pt, i) => {
      ctx.globalAlpha = (i / trail.length) * 0.45;
      ctx.fillStyle = ball.trailColor || color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r * (i / trail.length) * 0.8, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    const bg = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, r);
    bg.addColorStop(0, '#ff8888'); bg.addColorStop(0.5, color); bg.addColorStop(1, '#550000');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

    ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.65, -0.5, 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.65, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke();
    ctx.restore();
  }

  // ── Hit ball (flying) ──────────────────────────────────────
  function drawHitBall(h) {
    if (!h || !h.x) return;
    ctx.save(); ctx.globalAlpha = h.alpha || 1;
    const bg = ctx.createRadialGradient(h.x - 2, h.y - 2, 1, h.x, h.y, 10);
    bg.addColorStop(0, '#ff8888'); bg.addColorStop(1, '#880000');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(h.x, h.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ── Stump explosion ────────────────────────────────────────
  function drawStumpExplosion(particles) {
    particles.forEach(p => {
      ctx.save(); ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color || '#f0e0b0';
      ctx.fillRect(-p.size / 2, -p.size * 2, p.size, p.size * 4);
      ctx.restore();
    });
  }

  // ── Helper ─────────────────────────────────────────────────
  function lighten(hex, amt) {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, (n >> 16) + amt);
    const g = Math.min(255, ((n >> 8) & 0xff) + amt);
    const b = Math.min(255, (n & 0xff) + amt);
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }

  return { init, clear, drawStadium, drawBowler, drawBatter, drawFielders, drawBall, drawHitBall, drawStumpExplosion, pos };
})();
