const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  score: {
    type: Number,
    required: true,
    min: 0
  },
  balls: {
    type: Number,
    default: 0
  },
  wickets: {
    type: Number,
    default: 0
  },
  maxStreak: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for fast leaderboard queries
scoreSchema.index({ score: -1 });
scoreSchema.index({ name: 1, score: -1 });

module.exports = mongoose.model('Score', scoreSchema);
