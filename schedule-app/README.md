# Schedule Manager - Critical Daily Planning Application

A comprehensive web application designed to help you critically manage your daily schedule with advanced features for task prioritization, time blocking, and productivity tracking.

## Features

### 🎯 Core Functionality
- **Task Management**: Create, edit, delete, and track tasks with priority levels
- **Time Blocking**: Visual calendar with time blocks for different activities
- **Priority System**: 5-level priority system for critical task management
- **Category Organization**: Organize tasks by categories (Work, Personal, Health, etc.)
- **Status Tracking**: Track task progress (Pending, In Progress, Completed, Cancelled)

### 📊 Dashboard & Analytics
- **Productivity Dashboard**: Overview of daily tasks and completion rates
- **Focus Time Tracking**: Monitor dedicated focus sessions
- **Completion Rate Analytics**: Visual charts showing productivity trends
- **Quick Actions**: Start focus sessions, take breaks, review schedule

### 📅 Calendar & Scheduling
- **Daily Calendar View**: 24-hour visual schedule with time blocks
- **Schedule Blocks**: Different types (tasks, breaks, meetings, focus time, personal)
- **Flexible Scheduling**: Mark blocks as flexible or fixed
- **Date Navigation**: Easy navigation between days

### 🎨 Modern UI/UX
- **Glass Morphism Design**: Modern, clean interface with glass effects
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Color-Coded Categories**: Visual organization with color-coded categories
- **Interactive Elements**: Hover effects, smooth transitions, and animations

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Quick Start

1. **Navigate to the schedule app directory:**
   ```bash
   cd schedule-app
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Initialize the database:**
   ```bash
   npm run init-db
   ```

4. **Start the application:**
   ```bash
   npm start
   ```

5. **Open your browser and visit:**
   ```
   http://localhost:3001
   ```

### Development Mode
For development with auto-restart:
```bash
npm run dev
```

## Usage Guide

### Getting Started

1. **Dashboard Overview**: Start with the dashboard to see your daily summary
2. **Add Tasks**: Click "Add Task" to create new tasks with priorities and due dates
3. **Calendar View**: Switch to calendar view to see your time blocks
4. **Task Management**: Use the tasks view to manage all your tasks

### Task Management

#### Creating Tasks
- **Title**: Required field for task identification
- **Description**: Optional detailed description
- **Priority**: 1-5 scale (1=Low, 5=High/Critical)
- **Category**: Choose from predefined categories
- **Duration**: Estimated time in minutes
- **Due Date**: Set specific due date and time

#### Priority Levels
- **Level 5 (Critical)**: Urgent, must-do tasks
- **Level 4 (High)**: Important tasks with deadlines
- **Level 3 (Medium)**: Regular tasks
- **Level 2 (Low-Medium)**: Nice-to-have tasks
- **Level 1 (Low)**: Optional tasks

#### Categories
- **Work**: Professional tasks and projects
- **Personal**: Personal life management
- **Health**: Exercise, medical appointments
- **Learning**: Education and skill development
- **Social**: Social activities and relationships
- **Finance**: Financial planning and management
- **Hobbies**: Recreational activities
- **Urgent**: Time-sensitive items

### Calendar & Time Blocking

#### Schedule Block Types
- **Task**: Dedicated time for specific tasks
- **Break**: Rest and recovery time
- **Meeting**: Scheduled meetings and appointments
- **Focus Time**: Deep work sessions
- **Personal**: Personal activities and self-care

#### Calendar Features
- **24-Hour View**: See your entire day at a glance
- **Drag & Drop**: Move time blocks (coming in next version)
- **Color Coding**: Visual organization by category
- **Flexible Blocks**: Mark blocks as flexible for easy rescheduling

### Productivity Tracking

#### Dashboard Metrics
- **Tasks Today**: Total number of tasks for the current day
- **Completed**: Number of completed tasks
- **Focus Time**: Total minutes of focus sessions
- **Productivity Score**: Completion rate percentage

#### Analytics
- **Trend Charts**: Visual representation of productivity over time
- **Completion Rates**: Track your daily completion percentages
- **Focus Time Analysis**: Monitor your deep work sessions

## API Endpoints

### Tasks
- `GET /api/tasks` - Get all tasks (with optional filters)
- `GET /api/tasks/:id` - Get specific task
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Schedule Blocks
- `GET /api/schedule-blocks` - Get schedule blocks
- `POST /api/schedule-blocks` - Create schedule block
- `PUT /api/schedule-blocks/:id` - Update schedule block
- `DELETE /api/schedule-blocks/:id` - Delete schedule block

### Categories
- `GET /api/categories` - Get all categories

### Productivity
- `GET /api/productivity` - Get productivity metrics
- `POST /api/productivity` - Create productivity metric

### Dashboard
- `GET /api/dashboard` - Get dashboard summary data

## Database Schema

### Tasks Table
- `id`: Primary key
- `title`: Task title
- `description`: Task description
- `priority`: Priority level (1-5)
- `category`: Task category
- `status`: Task status
- `estimated_duration`: Estimated time in minutes
- `actual_duration`: Actual time spent
- `due_date`: Due date and time
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp
- `completed_at`: Completion timestamp

### Schedule Blocks Table
- `id`: Primary key
- `title`: Block title
- `description`: Block description
- `start_time`: Start time
- `end_time`: End time
- `date`: Block date
- `task_id`: Associated task ID
- `block_type`: Type of block
- `color`: Block color
- `is_flexible`: Flexibility flag

### Categories Table
- `id`: Primary key
- `name`: Category name
- `color`: Category color
- `icon`: Category icon

### Productivity Metrics Table
- `id`: Primary key
- `date`: Metric date
- `tasks_completed`: Completed tasks count
- `total_tasks`: Total tasks count
- `focus_time_minutes`: Focus time in minutes
- `break_time_minutes`: Break time in minutes
- `productivity_score`: Productivity score
- `notes`: Additional notes

## Customization

### Adding New Categories
1. Add categories to the database initialization script
2. Update the frontend category selects
3. Add corresponding CSS classes for styling

### Modifying Priority Levels
1. Update the priority validation in the backend
2. Modify the frontend priority select options
3. Adjust the priority-based styling

### Styling Customization
- Modify the CSS variables in `index.html`
- Update color schemes in the style section
- Customize the glass morphism effects

## Future Enhancements

### Planned Features
- **Timer Integration**: Built-in Pomodoro timer
- **Notifications**: Browser notifications for upcoming tasks
- **Drag & Drop**: Calendar block manipulation
- **Recurring Tasks**: Automatic task creation
- **Team Collaboration**: Shared schedules and tasks
- **Mobile App**: Native mobile application
- **Data Export**: Export schedules and reports
- **Integration**: Calendar sync with Google Calendar, Outlook

### Advanced Features
- **AI Scheduling**: Smart time block suggestions
- **Productivity Insights**: Advanced analytics and recommendations
- **Habit Tracking**: Daily habit monitoring
- **Goal Setting**: Long-term goal management
- **Time Tracking**: Automatic time tracking
- **Reporting**: Detailed productivity reports

## Troubleshooting

### Common Issues

1. **Database not initializing**
   - Ensure SQLite3 is properly installed
   - Check file permissions for database creation

2. **Port already in use**
   - Change the PORT in server.js or set environment variable
   - Kill existing processes on port 3001

3. **Tasks not loading**
   - Check browser console for errors
   - Verify API endpoints are responding
   - Ensure database is properly initialized

### Support
For issues and feature requests, please check the console logs and ensure all dependencies are properly installed.

## License
MIT License - Feel free to use and modify for your needs.

---

**Happy Scheduling! 🚀**

This application is designed to help you take control of your time and boost your productivity through effective schedule management and task prioritization.
