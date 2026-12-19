const express = require('express');
const db = require('../database/db');

const router = express.Router();
const TYPES = ['Portrait', 'Wedding', 'Commercial', 'Other'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Simple spam guard: 5 messages per visitor every 15 minutes
const hits = new Map();
function rateLimit(req, res, next) {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter(t => now - t < 15 * 60 * 1000);
    if (recent.length >= 5) {
        return res.status(429).json({ success: false, message: 'Too many messages. Please try again later.' });
    }
    hits.set(req.ip, [...recent, now]);
    next();
}

const clean = value => (typeof value === 'string' ? value.trim() : '');

router.post('/contact', rateLimit, (req, res) => {
    const body = req.body || {};
    const name = clean(body.name);
    const email = clean(body.email);
    const type = clean(body.type);
    const message = clean(body.message);

    let error;
    if (!name || name.length > 100) error = 'Please enter your name.';
    else if (!EMAIL.test(email) || email.length > 200) error = 'Please enter a valid email.';
    else if (!TYPES.includes(type)) error = 'Please choose a session type.';
    else if (message.length < 10 || message.length > 3000) error = 'Message should be 10 to 3000 characters.';
    if (error) return res.status(400).json({ success: false, message: error });

    db.prepare('INSERT INTO contacts (name, email, type, message) VALUES (?, ?, ?, ?)')
        .run(name, email, type, message);

    res.status(201).json({ success: true, message: 'Thank you! Your message has been sent.' });
});

module.exports = router;
