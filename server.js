const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DB_FILE = path.join(__dirname, 'db.json');

function readDB() {
  if (!fs.existsSync(DB_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch(e) { return {}; }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Сохранить день пользователя
app.post('/api/save', (req, res) => {
  const { userId, userName, date, data } = req.body;
  if (!userId || !date) return res.status(400).json({ error: 'bad request' });
  const db = readDB();
  if (!db[userId]) db[userId] = { name: userName || userId, days: {} };
  db[userId].name = userName || db[userId].name;
  db[userId].days[date] = data;
  writeDB(db);
  res.json({ ok: true });
});

// Получить данные конкретного пользователя
app.get('/api/user/:userId', (req, res) => {
  const db = readDB();
  const user = db[req.params.userId];
  if (!user) return res.json({ name: req.params.userId, days: {} });
  res.json(user);
});

// Получить всех пользователей
app.get('/api/users', (req, res) => {
  const db = readDB();
  const result = Object.entries(db).map(([id, u]) => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const day = (u.days || {})[d.toDateString()];
      if (day && day.glasses >= 12 && day.meals && day.meals.every(Boolean)) {
        streak++;
      } else if (i > 0) break;
    }
    return { id, name: u.name, streak, days: u.days || {} };
  });
  res.json(result);
});

// Health check для Render
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log('Сервер запущен на порту', PORT);
});
