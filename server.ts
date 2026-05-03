import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("wallai.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT,
    credits INTEGER DEFAULT 50,
    subscription_tier TEXT DEFAULT 'free',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS wallpapers (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    prompt TEXT,
    image_data TEXT,
    device_type TEXT,
    is_public INTEGER DEFAULT 1,
    likes_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS likes (
    user_id TEXT,
    wallpaper_id TEXT,
    PRIMARY KEY(user_id, wallpaper_id)
  );

  CREATE TABLE IF NOT EXISTS downloads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    wallpaper_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(wallpaper_id) REFERENCES wallpapers(id)
  );
`);

const app = express();
app.use(express.json({ limit: '50mb' }));

// Mock Auth Middleware (In a real app, use proper session/JWT)
const getUserId = (req: any) => req.headers['x-user-id'] || 'default-user';

// Ensure default user exists
const setupDefaultUser = () => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get('default-user');
  if (!user) {
    db.prepare('INSERT INTO users (id, username, credits) VALUES (?, ?, ?)').run('default-user', 'CreativeUser', 50);
  }
};
setupDefaultUser();

// API Routes
app.get("/api/user", (req, res) => {
  const userId = getUserId(req);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  res.json(user);
});

app.get("/api/feed", (req, res) => {
  const query = req.query.q as string;
  let wallpapers;
  if (query) {
    wallpapers = db.prepare(`
      SELECT w.*, u.username 
      FROM wallpapers w 
      JOIN users u ON w.user_id = u.id 
      WHERE w.is_public = 1 AND w.prompt LIKE ?
      ORDER BY w.created_at DESC 
      LIMIT 50
    `).all(`%${query}%`);
  } else {
    wallpapers = db.prepare(`
      SELECT w.*, u.username 
      FROM wallpapers w 
      JOIN users u ON w.user_id = u.id 
      WHERE w.is_public = 1 
      ORDER BY w.created_at DESC 
      LIMIT 50
    `).all();
  }
  res.json(wallpapers);
});

app.post("/api/record-download", (req, res) => {
  const userId = getUserId(req);
  const { wallpaperId } = req.body;
  db.prepare('INSERT INTO downloads (user_id, wallpaper_id) VALUES (?, ?)').run(userId, wallpaperId);
  res.json({ success: true });
});

app.get("/api/download-history", (req, res) => {
  const userId = getUserId(req);
  const history = db.prepare(`
    SELECT w.*, d.created_at as download_at
    FROM downloads d
    JOIN wallpapers w ON d.wallpaper_id = w.id
    WHERE d.user_id = ?
    ORDER BY d.created_at DESC
  `).all(userId);
  res.json(history);
});

app.post("/api/generate", (req, res) => {
  const userId = getUserId(req);
  const { prompt, imageData, deviceType, isPublic, cost } = req.body;

  const user = db.prepare('SELECT credits FROM users WHERE id = ?').get(userId);
  if (!user || user.credits < cost) {
    return res.status(403).json({ error: "Insufficient credits" });
  }

  const id = Math.random().toString(36).substring(7);
  db.prepare('INSERT INTO wallpapers (id, user_id, prompt, image_data, device_type, is_public) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, userId, prompt, imageData, deviceType, isPublic ? 1 : 0);

  db.prepare('UPDATE users SET credits = credits - ? WHERE id = ?').run(cost, userId);

  res.json({ id, success: true });
});

app.post("/api/like", (req, res) => {
  const userId = getUserId(req);
  const { wallpaperId } = req.body;

  try {
    db.prepare('INSERT INTO likes (user_id, wallpaper_id) VALUES (?, ?)').run(userId, wallpaperId);
    db.prepare('UPDATE wallpapers SET likes_count = likes_count + 1 WHERE id = ?').run(wallpaperId);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: "Already liked" });
  }
});

app.post("/api/subscribe", (req, res) => {
  const userId = getUserId(req);
  const { tier } = req.body;
  const credits = tier === 'pro' ? 500 : 200;
  
  db.prepare('UPDATE users SET subscription_tier = ?, credits = credits + ? WHERE id = ?')
    .run(tier, credits, userId);
  
  res.json({ success: true, tier });
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
