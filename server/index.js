const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3002;

// Absolute path to the java-learning markdown folder
const NOTES_DIR = path.join(__dirname, '../../java-prep/java-learning');

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', notesDir: NOTES_DIR });
});

// List all available day files
app.get('/api/days', (req, res) => {
  try {
    const files = fs.readdirSync(NOTES_DIR)
      .filter(f => /^day-\d+\.md$/.test(f))
      .sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)[0], 10);
        const numB = parseInt(b.match(/\d+/)[0], 10);
        return numA - numB;
      });
    res.json({ days: files });
  } catch (err) {
    res.status(500).json({ error: `Cannot read notes directory: ${err.message}` });
  }
});

// Get full markdown content for a specific day
app.get('/api/day/:num', (req, res) => {
  try {
    const dayNum = parseInt(req.params.num, 10);
    if (isNaN(dayNum) || dayNum < 1 || dayNum > 30) {
      return res.status(400).json({ error: 'Invalid day number. Must be 1–30.' });
    }

    const filePath = path.join(NOTES_DIR, `day-${dayNum}.md`);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: `day-${dayNum}.md not found` });
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ day: dayNum, content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n  ☕  Java Tracker API — http://localhost:${PORT}`);
  console.log(`  📂  Reading notes from: ${NOTES_DIR}\n`);
});
