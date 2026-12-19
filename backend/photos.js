const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../database/db');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const CATEGORIES = ['portrait', 'landscape', 'editorial'];
const MAX_BYTES = 6 * 1024 * 1024;

// ---------- Public: the website reads the catalogue from here ----------
const publicRouter = express.Router();

publicRouter.get('/photos', (req, res) => {
    const rows = db.prepare('SELECT * FROM photos ORDER BY id DESC').all();
    res.set('Cache-Control', 'no-store').json(rows.map(r => ({
        id: r.id, title: r.title, place: r.place, cat: r.category,
        src: r.src, thumb: r.thumb, width: r.width, height: r.height
    })));
});

// ---------- Admin: upload, edit and delete (mounted behind the admin login) ----------
const adminRouter = express.Router();

// Decode a "data:image/jpeg;base64,..." string and make sure it really is a JPEG
function decodeJpeg(dataUrl) {
    const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
    if (!match) return null;
    const buffer = Buffer.from(match[1], 'base64');
    const isJpeg = buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    return isJpeg && buffer.length <= MAX_BYTES ? buffer : null;
}

function readFields(body) {
    const title = String(body.title || '').trim();
    const place = String(body.place || '').trim();
    const category = String(body.category || '');
    if (!title || title.length > 100) return { error: 'Please enter a title (up to 100 characters).' };
    if (place.length > 100) return { error: 'Place is too long.' };
    if (!CATEGORIES.includes(category)) return { error: 'Please choose a category.' };
    return { title, place, category };
}

adminRouter.post('/photos', (req, res) => {
    const fields = readFields(req.body || {});
    if (fields.error) return res.status(400).json({ message: fields.error });

    const full = decodeJpeg(req.body.image);
    const thumb = decodeJpeg(req.body.thumb);
    const width = Number(req.body.width), height = Number(req.body.height);
    if (!full || !thumb) return res.status(400).json({ message: 'Image must be a JPEG under 6 MB.' });
    if (!(width > 0 && height > 0)) return res.status(400).json({ message: 'Missing image size.' });

    const name = crypto.randomUUID();
    fs.writeFileSync(path.join(UPLOAD_DIR, `${name}.jpg`), full);
    fs.writeFileSync(path.join(UPLOAD_DIR, `${name}-t.jpg`), thumb);

    const result = db.prepare(
        'INSERT INTO photos (title, place, category, src, thumb, width, height) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(fields.title, fields.place, fields.category,
            `/uploads/${name}.jpg`, `/uploads/${name}-t.jpg`, Math.round(width), Math.round(height));

    res.status(201).json({ id: Number(result.lastInsertRowid) });
});

adminRouter.put('/photos/:id', (req, res) => {
    const fields = readFields(req.body || {});
    if (fields.error) return res.status(400).json({ message: fields.error });
    db.prepare('UPDATE photos SET title = ?, place = ?, category = ? WHERE id = ?')
        .run(fields.title, fields.place, fields.category, Number(req.params.id));
    res.json({ success: true });
});

adminRouter.delete('/photos/:id', (req, res) => {
    const id = Number(req.params.id);
    const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
    if (!photo) return res.status(404).json({ message: 'Photo not found.' });

    db.prepare('DELETE FROM photos WHERE id = ?').run(id);
    for (const file of [photo.src, photo.thumb]) {
        if (file.startsWith('/uploads/')) fs.rmSync(path.join(UPLOAD_DIR, path.basename(file)), { force: true });
    }
    res.json({ success: true });
});

module.exports = { publicRouter, adminRouter, UPLOAD_DIR };
