/* bowlingAI.js — Adaptive AI bowling intelligence */

window.BowlingAI = {
  difficulty: 1,
  playerHistory: [],   // 'hit' | 'miss' | 'wicket'
  lastTypes: [],

  TYPES: ['YORKER','BOUNCER','SPIN','SWING','FULL_TOSS','SHORT_PITCH'],

  COMMENTARY: {
    YORKER:      ["That's a toe-crushing yorker!", "Right in the blockhole!", "Fired in hard and full!"],
    BOUNCER:     ["Banged in short!", "That's climbing at the batter!", "A nasty short one!"],
    SPIN:        ["Flighted up, lots of turn!", "Drifting in, deceptive pace!", "Classic spin delivery!"],
    SWING:       ["Late swing on that one!", "Seaming away off the pitch!", "Moving in the air!"],
    FULL_TOSS:   ["Full toss — easy pickings!", "Overpitched, gift ball!", "That's a free hit!"],
    SHORT_PITCH: ["Pulled out a short-pitch delivery!", "Testing the ribs!", "Back of a length!"]
  },

  HIT_COMMENTARY: {
    6: ["MAXIMUM! Out of the ground!", "SIX! Into the stands!", "What a shot — that's HUGE!", "He's sent it into orbit! SIX!"],
    4: ["FOUR! Creaming drive!", "That's raced to the boundary!", "Lovely timing — FOUR!"],
    2: ["Good placement for 2!", "Running hard, 2 runs!"],
    1: ["Pushed for a single!", "Just a nudge, one run."],
    0: ["OUT! Clean bowled!", "Got him! WICKET!"]
  },

  COMBO_SEQUENCES: [
    ['YORKER','YORKER','BOUNCER'],
    ['SPIN','SPIN','FULL_TOSS','YORKER'],
    ['BOUNCER','BOUNCER','YORKER'],
    ['SWING','SWING','SPIN'],
    ['SHORT_PITCH','SHORT_PITCH','YORKER']
  ],

  reset() {
    this.difficulty = 1;
    this.playerHistory = [];
    this.lastTypes = [];
  },

  recordResult(result) {
    this.playerHistory.push(result);
    if (this.playerHistory.length > 10) this.playerHistory.shift();

    // Adjust difficulty
    const recent = this.playerHistory.slice(-5);
    const hits   = recent.filter(r => r === 'hit').length;
    const misses = recent.filter(r => r !== 'hit').length;

    if (hits >= 4)   this.difficulty = Math.min(3, this.difficulty + 0.3);
    if (misses >= 4) this.difficulty = Math.max(0.5, this.difficulty - 0.2);
  },

  nextDelivery() {
    let type;

    // Follow a combo sequence occasionally
    if (this.lastTypes.length >= 2 && Math.random() < 0.4) {
      for (const seq of this.COMBO_SEQUENCES) {
        const tail = this.lastTypes.slice(-seq.length + 1);
        if (seq.slice(0, tail.length).every((v,i) => v === tail[i])) {
          type = seq[tail.length];
          break;
        }
      }
    }

    if (!type) {
      // Weight by difficulty: higher diff = more yorkers/bouncers
      const weights = {
        YORKER:      1 + this.difficulty,
        BOUNCER:     0.5 + this.difficulty * 0.8,
        SPIN:        1.2,
        SWING:       1,
        FULL_TOSS:   Math.max(0.1, 1.5 - this.difficulty),
        SHORT_PITCH: 0.8
      };
      const total = Object.values(weights).reduce((a,b)=>a+b,0);
      let rand = Math.random() * total;
      for (const [t, w] of Object.entries(weights)) {
        rand -= w;
        if (rand <= 0) { type = t; break; }
      }
      type = type || 'YORKER';
    }

    this.lastTypes.push(type);
    if (this.lastTypes.length > 6) this.lastTypes.shift();

    const commentaries = this.COMMENTARY[type];
    const commentary = commentaries[Math.floor(Math.random() * commentaries.length)];

    // Reaction window: smaller = harder
    const baseWindow = { YORKER:0.18, BOUNCER:0.16, SPIN:0.28, SWING:0.22, FULL_TOSS:0.35, SHORT_PITCH:0.20 };
    const window_ = baseWindow[type] / this.difficulty;

    return { type, commentary, window: window_ };
  },

  hitCommentary(runs) {
    const lines = this.HIT_COMMENTARY[runs] || ["Nice play!"];
    return lines[Math.floor(Math.random() * lines.length)];
  }
};
