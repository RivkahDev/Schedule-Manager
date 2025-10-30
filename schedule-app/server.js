const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');
const moment = require('moment');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3001;
const SECRET_KEY = process.env.SECRET_KEY || 'your-secret-key-change-in-production';

// Middleware
app.use(cors({
  credentials: true,
  origin: true
}));
app.use(express.json());
app.use(session({
  secret: SECRET_KEY,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true }
}));
app.use(express.static('public'));

// Database connection
const dbPath = path.join(__dirname, 'schedule.db');
const db = new sqlite3.Database(dbPath);

// Middleware to verify authentication
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.userId = decoded.userId;
    req.username = decoded.username;
    next();
  });
};

// AUTH ROUTES
app.post('/api/auth/register', async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    
    db.run(
      'INSERT INTO users (username, password_hash, email) VALUES (?, ?, ?)',
      [username, hash, email || null],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint')) {
            return res.status(400).json({ error: 'Username already exists' });
          }
          return res.status(500).json({ error: err.message });
        }

        const token = jwt.sign(
          { userId: this.lastID, username },
          SECRET_KEY,
          { expiresIn: '7d' }
        );

        res.json({ 
          token, 
          user: { id: this.lastID, username, email },
          message: 'Registration successful' 
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get(
    'SELECT * FROM users WHERE username = ?',
    [username],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      try {
        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
          { userId: user.id, username: user.username },
          SECRET_KEY,
          { expiresIn: '7d' }
        );

        res.json({ 
          token, 
          user: { id: user.id, username: user.username, email: user.email },
          message: 'Login successful' 
        });
      } catch (error) {
        res.status(500).json({ error: 'Login failed' });
      }
    }
  );
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ userId: req.userId, username: req.username });
});

// TASK ROUTES WITH CONFLICT DETECTION
app.post('/api/tasks', authenticate, (req, res) => {
  const { title, description, priority, category, estimated_duration, due_date, start_time, end_time } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  if (!due_date) {
    return res.status(400).json({ error: 'Due date and time are required for conflict detection' });
  }

  // Check for conflicts only if it's a critical task (priority 5)
  if (priority === 5) {
    checkForConflicts(req.userId, due_date, start_time, end_time, (conflicts) => {
      if (conflicts.length > 0) {
        return res.json({
          hasConflicts: true,
          conflicts: conflicts
        });
      }

      // No conflicts, proceed with task creation
      createTask(req, res, conflicts);
    });
  } else {
    createTask(req, res, []);
  }
});

function checkForConflicts(userId, due_date, start_time, end_time, callback) {
  const date = moment(due_date).format('YYYY-MM-DD');
  const taskTime = start_time ? `${date} ${start_time}` : due_date;
  const taskEndTime = end_time ? `${date} ${end_time}` : moment(due_date).add(30, 'minutes').format('YYYY-MM-DD HH:mm');

  db.all(
    `SELECT * FROM tasks 
     WHERE user_id = ? AND status != 'completed' AND status != 'cancelled'
     AND ((datetime(due_date) BETWEEN datetime(?) AND datetime(?)) 
     OR (datetime(?) BETWEEN datetime(due_date) AND datetime(date(due_date, '+' || estimated_duration || ' minutes'))))`,
    [userId, taskTime, taskEndTime, taskTime],
    (err, rows) => {
      if (err) {
        callback([]);
        return;
      }
      callback(rows);
    }
  );
}

function createTask(req, res, conflicts) {
  const { title, description, priority, category, estimated_duration, due_date } = req.body;
  
  const query = `
    INSERT INTO tasks (user_id, title, description, priority, category, estimated_duration, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [req.userId, title, description, priority || 1, category || 'general', estimated_duration || 30, due_date], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    // Create time alerts for critical tasks
    if (priority === 5 && due_date) {
      const alertTime = moment(due_date).add(15, 'minutes').format('YYYY-MM-DD HH:mm');
      db.run(
        'INSERT INTO time_alerts (user_id, task_id, alert_time) VALUES (?, ?, ?)',
        [req.userId, this.lastID, alertTime]
      );
    }

    res.json({ id: this.lastID, message: 'Task created successfully', conflicts: conflicts.length > 0 ? conflicts : null });
  });
}

app.post('/api/tasks/resolve-conflict', authenticate, (req, res) => {
  const { taskId, conflictingTaskIds, resolution } = req.body;
  
  if (resolution === 'swap') {
    // Demote conflicting tasks and suggest rescheduling
    conflictingTaskIds.forEach(conflictId => {
      db.run(
        'UPDATE tasks SET priority = CASE WHEN priority > 1 THEN priority - 1 ELSE 1 END WHERE id = ?',
        [conflictId]
      );
    });
    
    res.json({ message: 'Conflicting tasks demoted', rescheduleSuggested: true });
  } else if (resolution === 'delete') {
    // Delete conflicting tasks
    conflictingTaskIds.forEach(conflictId => {
      db.run('DELETE FROM tasks WHERE id = ?', [conflictId]);
    });
    
    res.json({ message: 'Conflicting tasks deleted' });
  } else {
    res.status(400).json({ error: 'Invalid resolution' });
  }
});

app.get('/api/tasks', authenticate, (req, res) => {
  const { date, status, category } = req.query;
  let query = 'SELECT * FROM tasks WHERE user_id = ?';
  let params = [req.userId];
  let conditions = [];

  if (date) {
    conditions.push('DATE(due_date) = ?');
    params.push(date);
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }

  if (conditions.length > 0) {
    query += ' AND ' + conditions.join(' AND ');
  }

  query += ' ORDER BY priority DESC, due_date ASC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/tasks/:id', authenticate, (req, res) => {
  const id = req.params.id;
  
  db.get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [id, req.userId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json(row);
  });
});

app.put('/api/tasks/:id', authenticate, (req, res) => {
  const id = req.params.id;
  const { title, description, priority, category, status, estimated_duration, actual_duration, due_date } = req.body;
  
  const updateFields = [];
  const params = [];

  if (title !== undefined) {
    updateFields.push('title = ?');
    params.push(title);
  }
  if (description !== undefined) {
    updateFields.push('description = ?');
    params.push(description);
  }
  if (priority !== undefined) {
    updateFields.push('priority = ?');
    params.push(priority);
  }
  if (category !== undefined) {
    updateFields.push('category = ?');
    params.push(category);
  }
  if (status !== undefined) {
    updateFields.push('status = ?');
    params.push(status);
    if (status === 'completed') {
      updateFields.push('completed_at = ?');
      params.push(moment().format('YYYY-MM-DD HH:mm:ss'));
    }
  }
  if (estimated_duration !== undefined) {
    updateFields.push('estimated_duration = ?');
    params.push(estimated_duration);
  }
  if (actual_duration !== undefined) {
    updateFields.push('actual_duration = ?');
    params.push(actual_duration);
  }
  if (due_date !== undefined) {
    updateFields.push('due_date = ?');
    params.push(due_date);
  }

  updateFields.push('updated_at = ?');
  params.push(moment().format('YYYY-MM-DD HH:mm:ss'));
  params.push(id, req.userId);

  if (updateFields.length === 1) {
    res.status(400).json({ error: 'No fields to update' });
    return;
  }

  const query = `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
  
  db.run(query, params, function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json({ message: 'Task updated successfully' });
  });
});

app.delete('/api/tasks/:id', authenticate, (req, res) => {
  const id = req.params.id;
  
  db.run('DELETE FROM tasks WHERE id = ? AND user_id = ?', [id, req.userId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json({ message: 'Task deleted successfully' });
  });
});

// SCHEDULE INTEGRITY SCORE
app.get('/api/integrity-score', authenticate, (req, res) => {
  const days = req.query.days || 7;
  const startDate = moment().subtract(days, 'days').format('YYYY-MM-DD');

  db.all(
    `SELECT * FROM productivity_metrics 
     WHERE user_id = ? AND date >= ? 
     ORDER BY date DESC`,
    [req.userId, startDate],
    (err, metrics) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      let totalScore = 0;
      let count = 0;

      metrics.forEach(metric => {
        if (metric.schedule_integrity_score > 0) {
          totalScore += metric.schedule_integrity_score;
          count++;
        }
      });

      const averageScore = count > 0 ? (totalScore / count) : 0;
      
      res.json({
        currentScore: averageScore,
        metrics: metrics,
        suggestion: averageScore < 70 ? 'Try reducing low-priority tasks to improve your Schedule Integrity Score' : 'Great job maintaining your schedule integrity!'
      });
    }
  );
});

// TIME-BASED ALERTS
app.get('/api/alerts', authenticate, (req, res) => {
  const now = moment().format('YYYY-MM-DD HH:mm');
  
  db.all(
    `SELECT ta.*, t.title, t.priority 
     FROM time_alerts ta
     JOIN tasks t ON ta.task_id = t.id
     WHERE ta.user_id = ? AND ta.is_active = 1 AND ta.is_dismissed = 0
     AND datetime(ta.alert_time) <= datetime(?)
     AND t.status != 'completed'`,
    [req.userId, now],
    (err, alerts) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(alerts);
    }
  );
});

app.post('/api/alerts/:id/dismiss', authenticate, (req, res) => {
  const id = req.params.id;
  
  db.run(
    'UPDATE time_alerts SET is_dismissed = 1 WHERE id = ? AND user_id = ?',
    [id, req.userId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ message: 'Alert dismissed' });
    }
  );
});

// SCHEDULE BLOCKS
app.get('/api/schedule-blocks', authenticate, (req, res) => {
  const { date } = req.query;
  let query = 'SELECT * FROM schedule_blocks WHERE user_id = ?';
  let params = [req.userId];

  if (date) {
    query += ' AND date = ?';
    params.push(date);
  }

  query += ' ORDER BY start_time ASC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/schedule-blocks', authenticate, (req, res) => {
  const { title, description, start_time, end_time, date, task_id, block_type, color, is_flexible } = req.body;
  
  if (!title || !start_time || !end_time || !date) {
    return res.status(400).json({ error: 'Title, start_time, end_time, and date are required' });
  }

  const query = `
    INSERT INTO schedule_blocks (user_id, title, description, start_time, end_time, date, task_id, block_type, color, is_flexible)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [req.userId, title, description, start_time, end_time, date, task_id, block_type || 'task', color || '#3B82F6', is_flexible || 0], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, message: 'Schedule block created successfully' });
  });
});

app.put('/api/schedule-blocks/:id', authenticate, (req, res) => {
  const id = req.params.id;
  const { title, description, start_time, end_time, task_id, block_type, color, is_flexible } = req.body;
  
  const updateFields = [];
  const params = [];

  if (title !== undefined) { updateFields.push('title = ?'); params.push(title); }
  if (description !== undefined) { updateFields.push('description = ?'); params.push(description); }
  if (start_time !== undefined) { updateFields.push('start_time = ?'); params.push(start_time); }
  if (end_time !== undefined) { updateFields.push('end_time = ?'); params.push(end_time); }
  if (task_id !== undefined) { updateFields.push('task_id = ?'); params.push(task_id); }
  if (block_type !== undefined) { updateFields.push('block_type = ?'); params.push(block_type); }
  if (color !== undefined) { updateFields.push('color = ?'); params.push(color); }
  if (is_flexible !== undefined) { updateFields.push('is_flexible = ?'); params.push(is_flexible); }

  params.push(id, req.userId);

  if (updateFields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  const query = `UPDATE schedule_blocks SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
  
  db.run(query, params, function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Schedule block not found' });
    }
    res.json({ message: 'Schedule block updated successfully' });
  });
});

app.delete('/api/schedule-blocks/:id', authenticate, (req, res) => {
  const id = req.params.id;
  
  db.run('DELETE FROM schedule_blocks WHERE id = ? AND user_id = ?', [id, req.userId], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Schedule block not found' });
    }
    res.json({ message: 'Schedule block deleted successfully' });
  });
});

app.get('/api/categories', (req, res) => {
  db.all('SELECT * FROM categories ORDER BY name', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/productivity', authenticate, (req, res) => {
  const { date, days } = req.query;
  let query = 'SELECT * FROM productivity_metrics WHERE user_id = ?';
  let params = [req.userId];

  if (date) {
    query += ' AND date = ?';
    params.push(date);
  } else if (days) {
    const startDate = moment().subtract(parseInt(days), 'days').format('YYYY-MM-DD');
    query += ' AND date >= ?';
    params.push(startDate);
  }

  query += ' ORDER BY date DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.post('/api/productivity', authenticate, (req, res) => {
  const { date, tasks_completed, total_tasks, focus_time_minutes, break_time_minutes, productivity_score, schedule_integrity_score, notes } = req.body;
  
  const query = `
    INSERT INTO productivity_metrics (user_id, date, tasks_completed, total_tasks, focus_time_minutes, break_time_minutes, productivity_score, schedule_integrity_score, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [
    req.userId,
    date || moment().format('YYYY-MM-DD'),
    tasks_completed || 0,
    total_tasks || 0,
    focus_time_minutes || 0,
    break_time_minutes || 0,
    productivity_score || 0,
    schedule_integrity_score || 0,
    notes
  ], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Productivity metric created successfully' });
  });
});

app.get('/api/dashboard', authenticate, (req, res) => {
  const today = moment().format('YYYY-MM-DD');
  
  db.all('SELECT * FROM tasks WHERE user_id = ? AND DATE(due_date) = ? ORDER BY priority DESC', [req.userId, today], (err, todayTasks) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    db.all('SELECT * FROM schedule_blocks WHERE user_id = ? AND date = ? ORDER BY start_time ASC', [req.userId, today], (err, todayBlocks) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const weekAgo = moment().subtract(7, 'days').format('YYYY-MM-DD');
      db.all('SELECT * FROM productivity_metrics WHERE user_id = ? AND date >= ? ORDER BY date DESC', [req.userId, weekAgo], (err, productivityData) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }

        const completedTasks = todayTasks.filter(task => task.status === 'completed').length;
        const totalTasks = todayTasks.length;
        const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
        const criticalTasks = todayTasks.filter(task => task.priority === 5);
        const completedCritical = criticalTasks.filter(task => task.status === 'completed').length;

        const totalFocusTime = todayBlocks
          .filter(block => block.block_type === 'focus_time')
          .reduce((total, block) => {
            const start = moment(block.start_time, 'HH:mm');
            const end = moment(block.end_time, 'HH:mm');
            return total + end.diff(start, 'minutes');
          }, 0);

        // Calculate Schedule Integrity Score
        const integrityScore = calculateIntegrityScore(todayTasks, completedCritical, criticalTasks.length);

        res.json({
          username: req.username,
          todayTasks,
          todayBlocks,
          productivityData,
          summary: {
            completedTasks,
            totalTasks,
            completionRate,
            totalFocusTime,
            criticalTasksCompleted: completedCritical,
            criticalTasksTotal: criticalTasks.length,
            scheduleIntegrityScore: integrityScore,
            upcomingTasks: todayTasks.filter(task => task.status === 'pending').slice(0, 3)
          }
        });
      });
    });
  });
});

function calculateIntegrityScore(tasks, completedCritical, totalCritical) {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  
  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  const criticalCompletionRate = totalCritical > 0 ? (completedCritical / totalCritical) * 100 : 0;
  
  // SIS = (General completion rate * 0.3) + (Critical task completion * 0.5) + (On-time completion * 0.2)
  const score = (completionRate * 0.3) + (criticalCompletionRate * 0.5) + (completionRate * 0.2);
  
  return Math.round(score);
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Schedule Manager server is running on http://localhost:${PORT}`);
});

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