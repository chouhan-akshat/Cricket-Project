require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const scoreRoutes = require('./routes/scores');

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json());

const path = require('path');
// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// API routes
app.use('/api', scoreRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Socket.io — real-time leaderboard
let onlineCount = 0;

io.on('connection', (socket) => {
  onlineCount++;
  io.emit('players:online', onlineCount);
  console.log(`Player connected (${onlineCount} online)`);

  // When a score is submitted via socket
  socket.on('score:submit', async (data) => {
    try {
      const Score = require('./models/Score');
      const { name, score, balls, wickets } = data;

      if (!name || typeof score !== 'number') return;

      await Score.create({
        name: name.trim().slice(0, 20),
        score, balls: balls || 0, wickets: wickets || 0,
      });

      // Broadcast updated top 10
      const top10 = await Score.find()
        .sort({ score: -1 })
        .limit(10)
        .select('name score');

      io.emit('leaderboard:update', top10);
    } catch (err) {
      console.error('Score submit error:', err.message);
    }
  });

  socket.on('disconnect', () => {
    onlineCount--;
    io.emit('players:online', onlineCount);
    console.log(`Player disconnected (${onlineCount} online)`);
  });
});

// Connect to MongoDB then start server
const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('❌ MONGO_URI not set in .env file!');
  console.log('   Create backend/.env with:');
  console.log('   MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/cricket-arcade');
  process.exit(1);
}

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    server.listen(PORT, () => {
      console.log(`🏏 Cricket Arcade server running on http://localhost:${PORT}`);
      console.log(`   Frontend: http://localhost:${PORT}/index.html`);
      console.log(`   API:      http://localhost:${PORT}/api/leaderboard`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
