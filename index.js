/**
 * AlarmWave — Express server
 * Serves static client files AND REST API on the same port.
 * No CORS issues: client and API are on http://localhost:3000
 */
'use strict';

const express = require('express');
const bcrypt  = require('bcryptjs');
const path    = require('path');
const db      = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// ── Helpers ───────────────────────────────────────────────
const err = (res, status, msg) => res.status(status).json({ ok: false, error: msg });

function requireUser(req, res) {
  const id = Number(req.headers['x-user-id']);
  if (!id) { err(res, 401, 'Не авторизовано'); return null; }
  const user = db.prepare(
    'SELECT id, name, email, gender, birth FROM users WHERE id = ?'
  ).get(id);
  if (!user) { err(res, 401, 'Користувача не знайдено'); return null; }
  return user;
}

function parseAlarm(a) {
  return { ...a, days: JSON.parse(a.days), active: Boolean(a.active) };
}

// ══════════════════════════════════════════════════════════
// AUTH routes
// ══════════════════════════════════════════════════════════

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, gender, birth } = req.body;

  if (!name?.trim() || !email || !password)
    return err(res, 400, "Ім'я, email та пароль обов'язкові");
  if (password.length < 8)
    return err(res, 400, 'Пароль має бути не менше 8 символів');

  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase()))
    return err(res, 409, 'Користувач з таким email вже існує');

  const hash   = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (name, email, password, gender, birth) VALUES (?,?,?,?,?)'
  ).run(name.trim(), email.toLowerCase(), hash, gender || 'other', birth || '');

  const user = db.prepare(
    'SELECT id, name, email, gender, birth FROM users WHERE id = ?'
  ).get(result.lastInsertRowid);

  res.status(201).json({ ok: true, user });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return err(res, 400, 'Введіть email та пароль');

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password))
    return err(res, 401, 'Невірний email або пароль');

  const { password: _, ...safe } = user;
  res.json({ ok: true, user: safe });
});

// PATCH /api/auth/profile
app.patch('/api/auth/profile', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;

  const { name, gender, birth } = req.body;
  if (!name?.trim()) return err(res, 400, "Ім'я не може бути порожнім");

  db.prepare('UPDATE users SET name=?, gender=?, birth=? WHERE id=?')
    .run(name.trim(), gender || 'other', birth || '', user.id);

  const updated = db.prepare(
    'SELECT id, name, email, gender, birth FROM users WHERE id = ?'
  ).get(user.id);
  res.json({ ok: true, user: updated });
});

// ══════════════════════════════════════════════════════════
// ALARMS routes
// ══════════════════════════════════════════════════════════

// GET /api/alarms
app.get('/api/alarms', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const alarms = db.prepare(
    'SELECT * FROM alarms WHERE user_id = ? ORDER BY time ASC'
  ).all(user.id).map(parseAlarm);
  res.json({ ok: true, alarms });
});

// POST /api/alarms
app.post('/api/alarms', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { name, time, days, active } = req.body;
  if (!time) return err(res, 400, 'Час є обов\'язковим');

  const r = db.prepare(
    'INSERT INTO alarms (user_id, name, time, days, active) VALUES (?,?,?,?,?)'
  ).run(user.id, name || 'Будильник', time, JSON.stringify(days || []), active !== false ? 1 : 0);

  const alarm = parseAlarm(db.prepare('SELECT * FROM alarms WHERE id=?').get(r.lastInsertRowid));
  res.status(201).json({ ok: true, alarm });
});

// PATCH /api/alarms/:id
app.patch('/api/alarms/:id', (req, res) => {
  const user  = requireUser(req, res);
  if (!user) return;
  const alarm = db.prepare('SELECT * FROM alarms WHERE id=? AND user_id=?').get(req.params.id, user.id);
  if (!alarm) return err(res, 404, 'Будильник не знайдено');

  const { name, time, days, active } = req.body;
  db.prepare('UPDATE alarms SET name=?, time=?, days=?, active=? WHERE id=?').run(
    name  ?? alarm.name,
    time  ?? alarm.time,
    JSON.stringify(days ?? JSON.parse(alarm.days)),
    active !== undefined ? (active ? 1 : 0) : alarm.active,
    alarm.id
  );
  const updated = parseAlarm(db.prepare('SELECT * FROM alarms WHERE id=?').get(alarm.id));
  res.json({ ok: true, alarm: updated });
});

// DELETE /api/alarms/:id
app.delete('/api/alarms/:id', (req, res) => {
  const user  = requireUser(req, res);
  if (!user) return;
  const alarm = db.prepare('SELECT id FROM alarms WHERE id=? AND user_id=?').get(req.params.id, user.id);
  if (!alarm) return err(res, 404, 'Будильник не знайдено');
  db.prepare('DELETE FROM alarms WHERE id=?').run(alarm.id);
  res.json({ ok: true });
});

// ── Fallback: SPA ─────────────────────────────────────────
app.get('*', (_req, res) =>
  res.sendFile(path.join(__dirname, 'client', 'index.html'))
);

app.listen(PORT, () =>
  console.log(`AlarmWave running → http://localhost:${PORT}`)
);
