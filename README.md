# Mood Recipe App

A simple web application that recommends recipes based on your current mood. Built with Express.js, SQLite, and vanilla JavaScript with Tailwind CSS.

## Features

- **Mood Selection**: Choose from 8 different moods (happy, sad, stressed, excited, tired, celebratory, cozy, adventurous)
- **Recipe Recommendations**: Get personalized recipe suggestions based on your selected mood
- **New Recipe Request**: Don't like the current recipe? Get a new one for the same mood
- **Beautiful UI**: Modern, responsive design with Tailwind CSS
- **Simple Setup**: Easy to run with minimal dependencies

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

3. Open your browser and go to `http://localhost:3000`

## How to Use

1. **Select Your Mood**: Click on one of the mood cards that best represents how you're feeling
2. **View Recipe**: The app will show you a recipe recommendation with ingredients and instructions
3. **Get New Recipe**: If you don't like the current recipe, click "New Recipe" to get another suggestion for the same mood
4. **Change Mood**: Click "Choose Different Mood" to go back and select a different mood

## Project Structure

```
mood-recipe-app/
├── server.js          # Express server
├── init-db.js         # Database initialization and seeding
├── package.json       # Dependencies and scripts
├── recipes.db         # SQLite database (created automatically)
└── public/
    ├── index.html     # Main HTML file
    └── script.js      # Frontend JavaScript
```

## API Endpoints

- `GET /api/moods` - Get all available moods
- `GET /api/recipes/mood/:moodId` - Get all recipes for a specific mood
- `GET /api/recipes/random/:moodId` - Get a random recipe for a specific mood
- `GET /api/recipes` - Get all recipes
- `GET /api/recipes/:id` - Get a specific recipe by ID

## Technologies Used

- **Backend**: Express.js, SQLite3
- **Frontend**: HTML5, CSS3 (Tailwind), Vanilla JavaScript
- **Database**: SQLite
- **Styling**: Tailwind CSS (via CDN)

## Database Schema

### Moods Table
- `id` (INTEGER PRIMARY KEY)
- `name` (TEXT) - mood name
- `description` (TEXT) - mood description
- `emoji` (TEXT) - emoji representation

### Recipes Table
- `id` (INTEGER PRIMARY KEY)
- `title` (TEXT) - recipe title
- `description` (TEXT) - recipe description
- `ingredients` (TEXT) - comma-separated ingredients
- `instructions` (TEXT) - recipe instructions
- `prep_time` (INTEGER) - preparation time in minutes
- `cook_time` (INTEGER) - cooking time in minutes
- `servings` (INTEGER) - number of servings
- `mood_id` (INTEGER) - foreign key to moods table

## Contributing

Feel free to add more recipes or moods to the database by modifying the `init-db.js` file!
