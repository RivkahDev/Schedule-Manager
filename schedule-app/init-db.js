const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const moment = require('moment');
const bcrypt = require('bcrypt');

const dbPath = path.join(__dirname, 'schedule.db');
const db = new sqlite3.Database(dbPath);

// Create tables
db.serialize(() => {
  // Users table for authentication
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      email TEXT UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tasks table
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      priority INTEGER DEFAULT 1 CHECK(priority BETWEEN 1 AND 5),
      category TEXT DEFAULT 'general',
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      estimated_duration INTEGER DEFAULT 30,
      actual_duration INTEGER,
      due_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Schedule blocks table
  db.run(`
    CREATE TABLE IF NOT EXISTS schedule_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      date TEXT NOT NULL,
      task_id INTEGER,
      block_type TEXT DEFAULT 'task' CHECK(block_type IN ('task', 'break', 'meeting', 'focus_time', 'personal')),
      color TEXT DEFAULT '#3B82F6',
      is_flexible BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks (id),
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Productivity metrics table
  db.run(`
    CREATE TABLE IF NOT EXISTS productivity_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      date TEXT NOT NULL,
      tasks_completed INTEGER DEFAULT 0,
      total_tasks INTEGER DEFAULT 0,
      focus_time_minutes INTEGER DEFAULT 0,
      break_time_minutes INTEGER DEFAULT 0,
      productivity_score REAL DEFAULT 0,
      schedule_integrity_score REAL DEFAULT 0,
      critical_tasks_completed INTEGER DEFAULT 0,
      critical_tasks_total INTEGER DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Task conflicts table
  db.run(`
    CREATE TABLE IF NOT EXISTS task_conflicts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      task_id INTEGER NOT NULL,
      conflicting_task_id INTEGER NOT NULL,
      resolution_action TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id),
      FOREIGN KEY (task_id) REFERENCES tasks (id)
    )
  `);

  // Time alerts table
  db.run(`
    CREATE TABLE IF NOT EXISTS time_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      task_id INTEGER NOT NULL,
      alert_time TEXT NOT NULL,
      is_active BOOLEAN DEFAULT 1,
      is_dismissed BOOLEAN DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id),
      FOREIGN KEY (task_id) REFERENCES tasks (id)
    )
  `);

  // Categories table
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      color TEXT DEFAULT '#6B7280',
      icon TEXT DEFAULT '📋',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default categories
  const defaultCategories = [
    { name: 'Work', color: '#3B82F6', icon: '💼' },
    { name: 'Personal', color: '#10B981', icon: '🏠' },
    { name: 'Health', color: '#F59E0B', icon: '🏃' },
    { name: 'Learning', color: '#8B5CF6', icon: '📚' },
    { name: 'Social', color: '#EC4899', icon: '👥' },
    { name: 'Finance', color: '#EF4444', icon: '💰' },
    { name: 'Hobbies', color: '#06B6D4', icon: '🎨' },
    { name: 'Urgent', color: '#DC2626', icon: '⚡' }
  ];

  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (name, color, icon) VALUES (?, ?, ?)
  `);

  defaultCategories.forEach(category => {
    insertCategory.run(category.name, category.color, category.icon);
  });

  insertCategory.finalize();

  // Insert sample tasks for today
  const today = moment().format('YYYY-MM-DD');
  const sampleTasks = [
    {
      title: 'Morning Planning Session',
      description: 'Review daily goals and prioritize tasks',
      priority: 4,
      category: 'Work',
      estimated_duration: 15,
      due_date: moment().format('YYYY-MM-DD HH:mm')
    },
    {
      title: 'Complete Project Report',
      description: 'Finish the quarterly project analysis',
      priority: 5,
      category: 'Work',
      estimated_duration: 120,
      due_date: moment().add(2, 'hours').format('YYYY-MM-DD HH:mm')
    },
    {
      title: 'Exercise Session',
      description: '30-minute workout routine',
      priority: 3,
      category: 'Health',
      estimated_duration: 30,
      due_date: moment().add(4, 'hours').format('YYYY-MM-DD HH:mm')
    },
    {
      title: 'Learn New Technology',
      description: 'Study React hooks and state management',
      priority: 2,
      category: 'Learning',
      estimated_duration: 60,
      due_date: moment().add(6, 'hours').format('YYYY-MM-DD HH:mm')
    },
    {
      title: 'Family Dinner',
      description: 'Spend quality time with family',
      priority: 4,
      category: 'Personal',
      estimated_duration: 90,
      due_date: moment().add(8, 'hours').format('YYYY-MM-DD HH:mm')
    }
  ];

  const insertTask = db.prepare(`
    INSERT INTO tasks (title, description, priority, category, estimated_duration, due_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  sampleTasks.forEach(task => {
    insertTask.run(
      task.title,
      task.description,
      task.priority,
      task.category,
      task.estimated_duration,
      task.due_date
    );
  });

  insertTask.finalize();

  // Insert sample schedule blocks
  const sampleBlocks = [
    {
      title: 'Morning Planning',
      start_time: '08:00',
      end_time: '08:15',
      date: today,
      block_type: 'focus_time',
      color: '#10B981'
    },
    {
      title: 'Deep Work Session',
      start_time: '09:00',
      end_time: '11:00',
      date: today,
      block_type: 'focus_time',
      color: '#3B82F6'
    },
    {
      title: 'Break',
      start_time: '11:00',
      end_time: '11:15',
      date: today,
      block_type: 'break',
      color: '#F59E0B'
    },
    {
      title: 'Exercise',
      start_time: '12:00',
      end_time: '12:30',
      date: today,
      block_type: 'personal',
      color: '#10B981'
    },
    {
      title: 'Learning Time',
      start_time: '14:00',
      end_time: '15:00',
      date: today,
      block_type: 'focus_time',
      color: '#8B5CF6'
    }
  ];

  const insertBlock = db.prepare(`
    INSERT INTO schedule_blocks (title, start_time, end_time, date, block_type, color)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  sampleBlocks.forEach(block => {
    insertBlock.run(
      block.title,
      block.start_time,
      block.end_time,
      block.date,
      block.block_type,
      block.color
    );
  });

  insertBlock.finalize();

  // Create default demo user
  const password = 'demo123';
  bcrypt.hash(password, 10).then(hash => {
    db.run(`
      INSERT OR IGNORE INTO users (username, password_hash, email)
      VALUES (?, ?, ?)
    `, ['Demo User', hash, 'demo@example.com'], function(err) {
      if (err) {
        console.error('Error creating demo user:', err);
      } else {
        console.log('Demo user created successfully!');
        console.log('Username: Demo User');
        console.log('Password: demo123');
      }
      
      db.close((err) => {
        if (err) console.error(err.message);
        else console.log('Database connection closed.');
      });
    });
  }).catch(err => {
    console.error('Error hashing password:', err);
    db.close((err) => {
      if (err) console.error(err.message);
      else console.log('Database connection closed.');
    });
  });

  console.log('Database initialized successfully!');
  console.log('Sample data inserted.');
});
