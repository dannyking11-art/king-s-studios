const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(process.env.DB_PATH || path.join(__dirname, 'lenslight.db'));

const firstRun = !db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'photos'").get();

db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        type TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        place TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL,
        src TEXT NOT NULL,
        thumb TEXT NOT NULL,
        width INTEGER,
        height INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// First run only: add the sample photos so the portfolio is not empty.
// Delete them from the admin page once you have uploaded your own work.
if (firstRun) {
    const samples = [
        ['p1', 900, 1200, 'portrait', 'Golden Hour', 'Studio'],
        ['l1', 1200, 800, 'landscape', 'Misty Ridge', 'Cascades'],
        ['e1', 900, 900, 'editorial', 'Urban Lines', 'Downtown'],
        ['p2', 900, 1300, 'portrait', 'Quiet Gaze', 'Window Light'],
        ['l2', 1200, 900, 'landscape', 'Coastal Dawn', 'Oregon Coast'],
        ['e2', 900, 1100, 'editorial', 'Red Thread', 'Studio'],
        ['p3', 900, 900, 'portrait', 'Soft Smile', 'Park'],
        ['l3', 1200, 1000, 'landscape', 'Pine & Fog', 'Forest'],
        ['e3', 900, 1200, 'editorial', 'Silhouette', 'Rooftop'],
        ['p4', 900, 1100, 'portrait', 'Candid Laugh', 'Cafe']
    ];
    const insert = db.prepare(
        'INSERT INTO photos (title, place, category, src, thumb, width, height) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const [seed, w, h, cat, title, place] of samples.reverse()) {
        const tw = 600, th = Math.round((h / w) * tw);
        insert.run(title, place, cat,
            `https://picsum.photos/seed/${seed}/${w}/${h}`,
            `https://picsum.photos/seed/${seed}/${tw}/${th}`, tw, th);
    }
}

module.exports = db;
