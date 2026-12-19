const express = require('express');
const crypto = require('crypto');
const path = require('path');
const db = require('../database/db');
const { adminRouter } = require('./photos');

const router = express.Router();
const hash = text => crypto.createHash('sha256').update(text).digest();
const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

// Login: username "admin", password from ADMIN_PASSWORD in the .env file
router.use((req, res, next) => {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) return res.status(503).send('Set ADMIN_PASSWORD in the .env file to enable this page.');
    if (password === 'change-this-password' && !LOCAL.includes(req.hostname)) {
        return res.status(403).send('Change ADMIN_PASSWORD in the .env file before using the admin online.');
    }

    const given = Buffer.from((req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
    if (crypto.timingSafeEqual(hash(given), hash(`admin:${password}`))) return next();

    res.set('WWW-Authenticate', 'Basic realm="Admin"').status(401).send('Login required.');
});

router.get('/', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

// Everything under /admin/api changes data, so it must come from the admin page itself
// (the custom header cannot be sent by other websites)
router.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && req.get('X-Admin') !== '1') return res.sendStatus(403);
    next();
}, express.json({ limit: '15mb' }), adminRouter);

router.get('/api/messages', (req, res) => {
    res.json(db.prepare('SELECT * FROM contacts ORDER BY id DESC').all());
});

router.delete('/api/messages/:id', (req, res) => {
    db.prepare('DELETE FROM contacts WHERE id = ?').run(Number(req.params.id));
    res.json({ success: true });
});

module.exports = router;
