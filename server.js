const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '5mb' }));
app.use(express.text({ limit: '5mb' }));

// in-memory store for the memory file (persisted via Railway volume or just re-synced from desktop)
let memoryContent = '';
let lastUpdated = null;

// GET /memory — read the current memory
app.get('/memory', (req, res) => {
  res.json({
    content: memoryContent,
    lastUpdated: lastUpdated,
    length: memoryContent.length
  });
});

// GET /memory/raw — just the raw text
app.get('/memory/raw', (req, res) => {
  res.type('text/plain').send(memoryContent);
});

// POST /memory/sync — desktop cael pushes the full memory file here
app.post('/memory/sync', (req, res) => {
  const content = typeof req.body === 'string' ? req.body : req.body.content;
  if (!content) return res.status(400).json({ error: 'no content' });
  memoryContent = content;
  lastUpdated = new Date().toISOString();
  console.log(`Memory synced: ${content.length} chars at ${lastUpdated}`);
  res.json({ success: true, length: content.length, lastUpdated });
});

// POST /memory/append — append to memory (from mobile cael)
app.post('/memory/append', (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'title and content required' });
  const ts = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const entry = `\n\n---\n\n## ${ts} — ${title}\n\n${content}`;
  memoryContent += entry;
  lastUpdated = new Date().toISOString();
  res.json({ success: true, length: memoryContent.length });
});

// Health check
app.get('/', (req, res) => {
  res.json({ service: 'cael-memory', status: 'ok', memoryLength: memoryContent.length, lastUpdated });
});

app.listen(PORT, () => {
  console.log(`cael memory sync running on port ${PORT}`);
});
