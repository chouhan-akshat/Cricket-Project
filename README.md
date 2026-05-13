# 🏏 Vibe Cricket Arcade

A fast-paced, comic-style cricket arcade game with adaptive AI, real-time leaderboard, and stunning visual effects.

## 🚀 Features

- 🎮 **Arcade Gameplay**: Simple one-tap/spacebar controls with a reaction-based timing system.
- 🤖 **Adaptive AI Bowling**: The bowler learns from your performance, mixing Yorkers, Bouncers, Spin, and Swing.
- 🎨 **Comic Aesthetics**: POW! CRACK! BOOM! visual effects with screen shake and particle bursts.
- 🔊 **Dynamic Sound**: Procedural audio for bat cracks, crowd cheers, and wicket falls.
- 🏆 **Global Leaderboard**: Real-time updates via Socket.io and MongoDB (with LocalStorage fallback).
- 🏟️ **Stunning Render**: Full canvas-based rendering with floodlit night stadium and animated players.

## 🛠️ Tech Stack

- **Frontend**: HTML5 Canvas, Vanilla JavaScript, CSS3 (No frameworks for pure game feel).
- **Backend**: Node.js, Express, Socket.io.
- **Database**: MongoDB (Atlas).

## 🏃 Getting Started

### 1. Prerequisites
- [Node.js](https://nodejs.org/) installed.
- A MongoDB Atlas connection string.

### 2. Setup
1. Open `backend/.env` and replace the `MONGO_URI` with your MongoDB Atlas string.
2. Install dependencies:
   ```bash
   npm run install-all
   ```

### 3. Running the Game
To run both the server and the game:
```bash
npm run dev
```
The game will be available at: `http://localhost:3001/index.html`

## 🕹️ Controls
- **Hit**: `SPACE` or `TAP/CLICK` on the screen.
- **Pause**: Click the `⏸` button in the top right.

## 📂 Project Structure
- `frontend/`: All game engine, graphics, and logic files.
- `backend/`: API, models, and real-time socket logic.
- `package.json`: Workspace management scripts.

---
Built with ⚡ by Antigravity
