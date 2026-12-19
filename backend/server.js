const path = require('path');

try {
    process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch {
    // No .env file: defaults are used
}

const express = require('express');
const contactRoutes = require('./contact');
const adminRoutes = require('./admin');
const { publicRouter, UPLOAD_DIR } = require('./photos');

const app = express();
const PORT = process.env.PORT || 3000;

app.use('/admin', adminRoutes);            // has its own larger upload limit
app.use(express.json({ limit: '10kb' }));
app.use('/api', contactRoutes);
app.use('/api', publicRouter);
app.use('/uploads', express.static(UPLOAD_DIR, {
    maxAge: '30d', immutable: true, setHeaders: res => res.set('X-Content-Type-Options', 'nosniff')
}));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((req, res) => res.status(404).json({ success: false, message: 'Not found.' }));

app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status === 500) console.error(error);
    res.status(status).json({ success: false, message: status === 413 ? 'File too large.' : 'Unable to process your request.' });
});

app.listen(PORT, () => {
    console.log(`Website: http://localhost:${PORT}`);
    console.log(`Admin:   http://localhost:${PORT}/admin  (username: admin)`);
    if (process.env.ADMIN_PASSWORD === 'change-this-password') {
        console.log('\nWARNING: change ADMIN_PASSWORD in the .env file.');
    }
});
