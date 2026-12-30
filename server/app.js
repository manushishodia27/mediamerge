const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json({ limit: '50kb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/catalog', require('./routes/catalog'));
app.use('/api/stream', require('./routes/StreamController'));
app.use('/api/royalty', require('./routes/royalty'));

const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) app.use(express.static(dist));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.name === 'MulterError' ? 400 : 500).json({ error: 'Request failed' });
});

module.exports = app;
