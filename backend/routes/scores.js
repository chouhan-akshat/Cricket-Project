const express = require('express');
const router = express.Router();
const Score = require('../models/Score');

// GET /api/leaderboard — Top 20 scores
router.get('/leaderboard', async (req, res) => {
  try {
    const scores = await Score.find()
      .sort({ score: -1 })
      .limit(20)
      .select('name score balls wickets createdAt');
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// GET /api/leaderboard/top — Top 10 (lightweight, for live widget)
router.get('/leaderboard/top', async (req, res) => {
  try {
    const scores = await Score.find()
      .sort({ score: -1 })
      .limit(10)
      .select('name score');
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch top scores' });
  }
});

// POST /api/scores — Submit a new score
router.post('/scores', async (req, res) => {
  try {
    const { name, score, balls, wickets } = req.body;

    if (!name || typeof score !== 'number' || score < 0) {
      return res.status(400).json({ error: 'Invalid name or score' });
    }

    // Save the entry
    const entry = await Score.create({
      name: name.trim().slice(0, 20),
      score,
      balls: balls || 0,
      wickets: wickets || 0,
    });

    // Get rank of the new score
    const rank = await Score.countDocuments({ score: { $gt: score } }) + 1;

    // Get updated top 10 for broadcasting
    const top10 = await Score.find()
      .sort({ score: -1 })
      .limit(10)
      .select('name score');

    res.status(201).json({ entry, rank, top10 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit score' });
  }
});

// GET /api/players/:name — Player's best scores
router.get('/players/:name', async (req, res) => {
  try {
    const scores = await Score.find({ name: req.params.name })
      .sort({ score: -1 })
      .limit(10)
      .select('score balls wickets createdAt');
    const best = scores.length > 0 ? scores[0].score : 0;
    const gamesPlayed = await Score.countDocuments({ name: req.params.name });
    res.json({ name: req.params.name, best, gamesPlayed, history: scores });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch player data' });
  }
});

module.exports = router;
