/* game.js — Master game controller (state machine + main loop) */

// ─── State ───────────────────────────────────────────────────
const STATES = { SPLASH:'splash', RUNUP:'runup', DELIVERY:'delivery', WAITING:'waiting', RESULT:'result', GAMEOVER:'gameover' };

window.Game = {
  state: STATES.SPLASH,
  score: 0,
  wickets: 0,
  maxWickets: 6,
  ballsPlayed: 0,
  playerName: 'Player',
  paused: false,
  delivery: null,
  deliveryProgress: 0,
  deliveryDuration: 1,
  ball: null,
  hitBall: null,
  bowlerState: 'idle',
  batterState: 'ready',
  stumpParticles: [],
  runupTimer: 0,
  waitTimer: 0,
  reactionProgress: 0,
  reactionSpeed: 0.7,   // fills bar over ~1.4s
  perfectStart: 0.55,
  perfectEnd: 0.75,
  hitRegistered: false,
  animFrame: null,
  lastTime: -1,
  swingProgress: 0,
  swingActive: false,
};

const G = window.Game;

// ─── Init ─────────────────────────────────────────────────────
function initGame() {
  const canvas = document.getElementById('gameCanvas');
  Renderer.init(canvas);
  Batting.init();
  Batting.onHit(onPlayerHit);
  Leaderboard.renderInto('splashLeaderboard');
  requestAnimationFrame(loop);
}

// ─── Splash ───────────────────────────────────────────────────
function startGame() {
  SFX.buttonClick();
  const nameInput = document.getElementById('playerName');
  G.playerName = nameInput.value.trim() || 'Player';
  G.score = 0; G.wickets = 0; G.ballsPlayed = 0;
  G.paused = false;
  BowlingAI.reset();

  document.getElementById('splash').classList.add('hidden');
  document.getElementById('gameOver').classList.add('hidden');
  document.getElementById('gameScreen').classList.remove('hidden');
  document.getElementById('pauseBtn').style.display = 'block';

  updateHUD();
  beginRunup();
}

function showSplash() {
  document.getElementById('gameOver').classList.add('hidden');
  document.getElementById('gameScreen').classList.add('hidden');
  document.getElementById('splash').classList.remove('hidden');
  Leaderboard.renderInto('splashLeaderboard');
  G.state = STATES.SPLASH;
}

function restartGame() { startGame(); }
function togglePause() {
  G.paused = !G.paused;
  document.getElementById('pauseBtn').textContent = G.paused ? '▶' : '⏸';
}

// ─── Delivery cycle ──────────────────────────────────────────
function beginRunup() {
  G.state = STATES.RUNUP;
  G.bowlerState = 'run-up';
  G.batterState = 'ready';
  G.runupTimer = 0;
  G.hitRegistered = false;
  G.ball = null;
  G.hitBall = null;
  Batting.disable();

  // Pick next delivery
  const delivery = BowlingAI.nextDelivery();
  G.delivery = delivery;

  // Update tags
  document.getElementById('ballType').textContent = delivery.type.replace('_', ' ');
  document.getElementById('speedTag').textContent = speedKmh(delivery.type) + ' km/h';

  // Commentary
  showCommentary(delivery.commentary);

  // Reaction bar perfect zone position
  G.perfectStart = 0.48 + Math.random() * 0.15;
  G.perfectEnd   = G.perfectStart + delivery.window;
  G.reactionProgress = 0;
  G.reactionSpeed = 1.4; // bar fills in ~1 / reactionSpeed seconds
  updatePerfectZone();

  // Reset timing feedback
  document.getElementById('timingFeedback').textContent = '';
}

function speedKmh(type) {
  const speeds = { YORKER:145, BOUNCER:150, SPIN:90, SWING:120, FULL_TOSS:110, SHORT_PITCH:130 };
  return speeds[type] || 120;
}

function updatePerfectZone() {
  const outer = document.getElementById('reactionOuter');
  const pz    = document.getElementById('perfectZone');
  const w     = outer.offsetWidth;
  pz.style.left  = (G.perfectStart * w) + 'px';
  pz.style.width = ((G.perfectEnd - G.perfectStart) * w) + 'px';
}

function beginDelivery() {
  G.state = STATES.DELIVERY;
  G.bowlerState = 'delivery';
  G.deliveryProgress = 0;
  G.deliveryDuration = Physics.duration(speedKmh(G.delivery.type));

  // Create ball
  const canvas = document.getElementById('gameCanvas');
  G.ball = Physics.createDelivery(G.delivery.type, canvas.width, canvas.height);
  SFX.ballBowled();
  Batting.enable();
}

// ─── Player Hit ───────────────────────────────────────────────
function onPlayerHit() {
  if (G.hitRegistered) return;
  G.hitRegistered = true;
  Batting.disable();

  const timing = Batting.evaluateTiming(G.reactionProgress, G.perfectStart, G.perfectEnd);
  const runs    = Batting.runsFromTiming(timing);

  // Batter swing animation
  G.batterState = 'backswing';
  G.swingProgress = 0; G.swingActive = false;
  setTimeout(() => { G.batterState = 'swing'; G.swingProgress = 0; G.swingActive = true; }, 80);
  setTimeout(() => { G.batterState = 'followthrough'; G.swingActive = false; }, 280);
  setTimeout(() => { G.batterState = 'ready'; }, 700);

  const canvas = document.getElementById('gameCanvas');
  const rpos  = Renderer.pos();
  const batX  = rpos.batterX;
  const batY  = rpos.batterY;

  if (timing === 'MISS') {
    // Wicket!
    G.wickets++;
    G.bowlerState = 'followthrough';
    BowlingAI.recordResult('wicket');
    SFX.wicket();
    Batting.spawnComicWord('MISS', canvas.width/2, canvas.height/2);
    Batting.screenShake(14);
    spawnStumpParticles(canvas);
    showCommentary('OUT! The stumps are shattered!');
    updateHUD();
    setTimeout(() => checkGameOver() || nextBall(), 1800);

  } else {
    G.score += runs;
    G.ballsPlayed++;
    BowlingAI.recordResult('hit');

    if (timing === 'PERFECT') SFX.perfect();
    else if (runs === 6) SFX.hit6();
    else if (runs === 4) SFX.hit4();
    else SFX.hitRun();

    // Comic effects
    const cx = batX, cy = batY;
    const colors6 = '#FFE03A', colors4 = '#2ECC71';
    if (runs === 6) {
      Batting.spawnComicWord('SIX',  cx, cy - 60);
      Batting.spawnParticles(cx, cy, colors6);
      Batting.spawnBurstRing(cx, cy, colors6);
      Batting.flashScreen('rgba(255,224,58,0.25)');
      Batting.screenShake(8);
    } else if (runs === 4) {
      Batting.spawnComicWord('FOUR', cx, cy - 40);
      Batting.spawnParticles(cx, cy, colors4);
      Batting.screenShake(4);
    } else {
      Batting.spawnComicWord(timing, cx, cy - 30);
    }

    if (timing === 'PERFECT') Batting.spawnBurstRing(canvas.width/2, canvas.height/2, '#fff');

    // Hit ball arc
    G.hitBall = Physics.hitTrajectory(batX, batY, canvas.width, canvas.height, runs);

    showCommentary(BowlingAI.hitCommentary(runs));
    Batting.showTimingFeedback(timing, runs);
    Batting.popScore();
    updateHUD();
    setTimeout(() => nextBall(), 1500);
  }

  G.state = STATES.RESULT;
}

function nextBall() {
  if (G.state === STATES.GAMEOVER) return;
  G.hitBall = null;
  G.stumpParticles = [];
  G.bowlerState = 'idle';
  G.waitTimer = 0;
  G.state = STATES.WAITING;
}

function checkGameOver() {
  if (G.wickets >= G.maxWickets) {
    triggerGameOver();
    return true;
  }
  return false;
}

async function triggerGameOver() {
  G.state = STATES.GAMEOVER;
  SFX.gameOver();
  document.getElementById('pauseBtn').style.display = 'none';

  // Save to leaderboard (API + local)
  const result = await Leaderboard.submit(G.playerName, G.score, G.ballsPlayed, G.wickets);
  const r = result.rank;

  document.getElementById('goScore').textContent = `Final Score: ${G.score} runs in ${G.ballsPlayed} balls`;
  document.getElementById('goRank').textContent  = r <= 3 ? `🏆 Rank #${r} — Hall of Fame!` : `Your Rank: #${r}`;
  document.getElementById('gameOver').classList.remove('hidden');
  Leaderboard.renderInto('goLeaderboard', G.playerName);

  showCommentary('That\'s the end of the innings! What a match!');
}

// ─── Stump particles ─────────────────────────────────────────
function spawnStumpParticles(canvas) {
  const rpos = Renderer.pos();
  const cx = rpos.batterX, cy = rpos.batterY + 10;
  G.stumpParticles = [];
  for (let i = 0; i < 20; i++) {
    G.stumpParticles.push({
      x: cx + (Math.random()-0.5)*40,
      y: cy,
      vx: (Math.random()-0.5)*200,
      vy: -(Math.random()*300 + 100),
      rot: Math.random()*Math.PI*2,
      rotV: (Math.random()-0.5)*10,
      alpha: 1,
      size: 4 + Math.random()*4,
      color: Math.random() < 0.5 ? '#f0e0b0' : '#e8c860'
    });
  }
}

// ─── HUD ──────────────────────────────────────────────────────
function updateHUD() {
  document.getElementById('hudScore').textContent   = G.score;
  document.getElementById('hudWickets').textContent = `${G.wickets}/${G.maxWickets}`;
}

// ─── Commentary ───────────────────────────────────────────────
let commentaryTimer = null;
function showCommentary(text) {
  const el = document.getElementById('commentaryBox');
  el.textContent = text;
  el.style.opacity = '1';
  clearTimeout(commentaryTimer);
  commentaryTimer = setTimeout(() => { el.style.opacity = '0'; }, 2800);
}

// ─── Main loop ────────────────────────────────────────────────
function loop(ts) {
  requestAnimationFrame(loop);
  if (G.state === STATES.SPLASH || G.state === STATES.GAMEOVER) {
    // Still draw stadium in background
    Renderer.clear();
    Renderer.drawStadium();
    return;
  }
  if (G.paused) return;

  if (G.lastTime < 0) { G.lastTime = ts; }
  const dt = Math.min((ts - G.lastTime) / 1000, 0.05);
  G.lastTime = ts;
  if (G.swingActive) G.swingProgress = Math.min(G.swingProgress + dt * 5, 1);

  // ── Render base ──
  Renderer.clear();
  Renderer.drawStadium();

  // ── State logic ──
  if (G.state === STATES.RUNUP) {
    G.runupTimer += dt;
    if (G.runupTimer >= 1.5) beginDelivery();
  }

  if (G.state === STATES.DELIVERY) {
    // Reaction bar fills
    G.reactionProgress = Math.min(G.reactionProgress + dt * G.reactionSpeed, 1);
    document.getElementById('reactionBar').style.width = (G.reactionProgress * 100) + '%';

    // Ball steps
    const canvas = document.getElementById('gameCanvas');
    G.deliveryProgress = G.reactionProgress;
    if (G.ball) {
      Physics.step(G.ball, dt / G.deliveryDuration);
      Renderer.drawBall(G.ball);
      if (!G.ball.active && !G.hitRegistered) {
        // Missed the ball without hitting → auto-miss
        onPlayerHit();
      }
    }
  }

  if (G.state === STATES.RESULT || G.state === STATES.WAITING) {
    if (G.hitBall) {
      Physics.stepHit(G.hitBall, dt);
      Renderer.drawHitBall(G.hitBall);
    }
    // Stump particles
    G.stumpParticles.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.rot += p.rotV * dt;
      p.alpha = Math.max(0, p.alpha - dt * 1.4);
    });
    G.stumpParticles = G.stumpParticles.filter(p => p.alpha > 0);
    if (G.stumpParticles.length) Renderer.drawStumpExplosion(G.stumpParticles);
  }

  if (G.state === STATES.WAITING) {
    G.waitTimer += dt;
    if (G.waitTimer >= 0.8) beginRunup();
  }

  // ── Draw figures ──
  Renderer.drawFielders();
  Renderer.drawBowler(G.bowlerState);
  Renderer.drawBatter(G.batterState, G.swingProgress);
}

// ─── Boot ─────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', initGame);
