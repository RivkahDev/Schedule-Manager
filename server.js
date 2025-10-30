const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database connection
const dbPath = path.join(__dirname, 'recipes.db');
const db = new sqlite3.Database(dbPath);

// Initialize database on startup
require('./init-db');

// Routes

// Get all moods
app.get('/api/moods', (req, res) => {
  db.all('SELECT * FROM moods ORDER BY name', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Get recipes by mood
app.get('/api/recipes/mood/:moodId', (req, res) => {
  const moodId = req.params.moodId;
  
  db.all(
    'SELECT * FROM recipes WHERE mood_id = ? ORDER BY RANDOM()',
    [moodId],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(rows);
    }
  );
});

// Get a random recipe for a specific mood
app.get('/api/recipes/random/:moodId', (req, res) => {
  const moodId = req.params.moodId;
  
  db.get(
    'SELECT * FROM recipes WHERE mood_id = ? ORDER BY RANDOM() LIMIT 1',
    [moodId],
    (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (!row) {
        res.status(404).json({ error: 'No recipes found for this mood' });
        return;
      }
      res.json(row);
    }
  );
});

// Get all recipes
app.get('/api/recipes', (req, res) => {
  db.all('SELECT * FROM recipes', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Get recipe by ID
app.get('/api/recipes/:id', (req, res) => {
  const id = req.params.id;
  
  db.get('SELECT * FROM recipes WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Recipe not found' });
      return;
    }
    res.json(row);
  });
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed.');
    process.exit(0);
  });
});
