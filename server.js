const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'change-this-admin-key';
const INVITE_FILE = path.join(__dirname, 'data', 'invites.json');
const GUESTBOOK_FILE = path.join(__dirname, 'data', 'guestbook.json');
const rateLimitCache = new Map();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readJson(filePath, fallback = {}) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function getInviteBySlug(slug) {
  const inviteData = readJson(INVITE_FILE, { invites: [] });
  return inviteData.invites.find((item) => item.slug === slug);
}

function computeExpiresAt(invite) {
  if (invite.expiresAt) return invite.expiresAt;
  const created = new Date(invite.createdAt);
  created.setDate(created.getDate() + 90);
  return created.toISOString().slice(0, 10);
}

function isExpired(invite) {
  const expiresAt = computeExpiresAt(invite);
  const end = new Date(`${expiresAt}T23:59:59`);
  return Date.now() > end.getTime();
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

app.get('/i/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/invites/:slug', (req, res) => {
  const invite = getInviteBySlug(req.params.slug);
  if (!invite) {
    return res.status(404).json({ message: '청첩장을 찾을 수 없습니다.' });
  }

  const expiresAt = computeExpiresAt(invite);
  const expired = isExpired(invite);

  return res.json({
    invite: { ...invite, expiresAt },
    expired
  });
});

app.get('/api/guestbook/:slug', (req, res) => {
  const guestbookData = readJson(GUESTBOOK_FILE, {});
  const entries = guestbookData[req.params.slug] || [];
  const visibleEntries = entries.filter((entry) => !entry.hidden);
  res.json({ entries: visibleEntries });
});

app.post('/api/guestbook/:slug', (req, res) => {
  const { name, message, password } = req.body;
  const slug = req.params.slug;

  if (!name || !message || !password) {
    return res.status(400).json({ message: '이름, 메시지, 비밀번호를 입력해 주세요.' });
  }

  if (name.length > 30 || message.length > 300 || password.length > 30) {
    return res.status(400).json({ message: '입력 글자 수 제한을 확인해 주세요.' });
  }

  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const rateKey = `${ip}:${slug}`;
  const lastPostedAt = rateLimitCache.get(rateKey);
  if (lastPostedAt && Date.now() - lastPostedAt < 30000) {
    return res.status(429).json({ message: '잠시 후 다시 작성해 주세요. (30초 제한)' });
  }
  rateLimitCache.set(rateKey, Date.now());

  const guestbookData = readJson(GUESTBOOK_FILE, {});
  if (!guestbookData[slug]) guestbookData[slug] = [];

  const newEntry = {
    id: crypto.randomUUID(),
    name: name.trim(),
    message: message.trim(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
    hidden: false
  };

  guestbookData[slug].unshift(newEntry);
  writeJson(GUESTBOOK_FILE, guestbookData);

  res.status(201).json({ message: '방명록이 등록되었습니다.' });
});

app.post('/api/guestbook/:slug/delete', (req, res) => {
  const { id, password } = req.body;
  const slug = req.params.slug;
  const guestbookData = readJson(GUESTBOOK_FILE, {});
  const entries = guestbookData[slug] || [];

  const target = entries.find((entry) => entry.id === id);
  if (!target) return res.status(404).json({ message: '글을 찾을 수 없습니다.' });

  if (target.passwordHash !== hashPassword(password || '')) {
    return res.status(403).json({ message: '비밀번호가 일치하지 않습니다.' });
  }

  guestbookData[slug] = entries.filter((entry) => entry.id !== id);
  writeJson(GUESTBOOK_FILE, guestbookData);

  res.json({ message: '삭제되었습니다.' });
});

app.post('/api/guestbook/:slug/hide', (req, res) => {
  const { id } = req.body;
  const slug = req.params.slug;
  const adminKey = req.headers['x-admin-key'];

  if (adminKey !== ADMIN_KEY) {
    return res.status(403).json({ message: '관리자 권한이 없습니다.' });
  }

  const guestbookData = readJson(GUESTBOOK_FILE, {});
  const entries = guestbookData[slug] || [];
  const target = entries.find((entry) => entry.id === id);
  if (!target) return res.status(404).json({ message: '글을 찾을 수 없습니다.' });

  target.hidden = true;
  writeJson(GUESTBOOK_FILE, guestbookData);

  res.json({ message: '숨김 처리되었습니다.' });
});

app.listen(PORT, () => {
  console.log(`Wedding invitation server is running on http://localhost:${PORT}`);
});
