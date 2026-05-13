/* physics.js — Vertical ball trajectory (bowler top → batter bottom) */

window.Physics = {
  createDelivery(type, canvasW, canvasH) {
    // Positions match renderer pos()
    const startX = canvasW / 2,      startY = canvasH * 0.38;  // bowler
    const endX   = canvasW / 2 + 16, endY   = canvasH * 0.72;  // batter

    const configs = {
      YORKER:      { arcX: 0,   wobbleX: 0,   wobbleY: 0,   spinRate: 0,   color: '#FF4444', trailColor: '#FF9999' },
      BOUNCER:     { arcX: 18,  wobbleX: 0,   wobbleY: 0,   spinRate: 0,   color: '#FF6600', trailColor: '#FFAA66' },
      SPIN:        { arcX: -28, wobbleX: 14,  wobbleY: 0,   spinRate: 4,   color: '#AA44FF', trailColor: '#CC88FF' },
      SWING:       { arcX: 32,  wobbleX: 22,  wobbleY: 0,   spinRate: 0,   color: '#FF2266', trailColor: '#FF88BB' },
      FULL_TOSS:   { arcX: 0,   wobbleX: 0,   wobbleY: 0,   spinRate: 0,   color: '#44AAFF', trailColor: '#88CCFF' },
      SHORT_PITCH: { arcX: -18, wobbleX: 0,   wobbleY: 0,   spinRate: 1.5, color: '#FFCC00', trailColor: '#FFEE88' },
    };
    const cfg = configs[type] || configs.YORKER;
    return {
      ...cfg, type,
      startX, startY, endX, endY,
      t: 0, active: true,
      x: startX, y: startY,
      rotation: 0, trail: [],
    };
  },

  // Quadratic bezier step (t goes 0→1 per frame via caller)
  step(ball, dt) {
    ball.t = Math.min(ball.t + dt, 1);
    const t = ball.t;

    // Mid control point: horizontally offset for swing/spin, vertically in center
    const mx = (ball.startX + ball.endX) / 2 + ball.arcX;
    const my = (ball.startY + ball.endY) / 2;

    ball.x = (1 - t) * (1 - t) * ball.startX + 2 * (1 - t) * t * mx + t * t * ball.endX;
    ball.y = (1 - t) * (1 - t) * ball.startY + 2 * (1 - t) * t * my + t * t * ball.endY;

    // Late swing / spin wobble
    ball.x += Math.sin(t * Math.PI * 3) * ball.wobbleX * t;
    ball.rotation = (ball.rotation || 0) + ball.spinRate * dt * 3;

    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 16) ball.trail.shift();
    if (ball.t >= 1) ball.active = false;
  },

  // Delivery flight duration in seconds
  duration(speed) {
    return Math.max(0.55, 1.7 - speed / 210);
  },

  // Hit ball trajectory after bat contact
  hitTrajectory(startX, startY, canvasW, canvasH, runs) {
    const angle = runs === 6
      ? (Math.random() < 0.5 ? -(40 + Math.random() * 50) : (220 + Math.random() * 50))
      : (Math.random() < 0.5 ? -(10 + Math.random() * 40) : (190 + Math.random() * 40));
    const rad = angle * Math.PI / 180;
    const power = runs === 6 ? 420 : runs === 4 ? 340 : 220;
    return {
      x: startX, y: startY,
      vx: Math.cos(rad) * power,
      vy: Math.sin(rad) * power,
      gravity: runs >= 4 ? 180 : 320,
      active: true, t: 0, alpha: 1
    };
  },

  stepHit(h, dt) {
    h.t += dt;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    h.vy += h.gravity * dt;
    h.alpha = Math.max(0, 1 - h.t * 1.1);
    if (h.y > window.innerHeight + 60 || h.x < -80 || h.x > window.innerWidth + 80) h.active = false;
  }
};
