const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create database connection
const dbPath = path.join(__dirname, 'recipes.db');
const db = new sqlite3.Database(dbPath);

// Create tables
db.serialize(() => {
  // Create moods table
  db.run(`
    CREATE TABLE IF NOT EXISTS moods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      emoji TEXT
    )
  `);

  // Create recipes table
  db.run(`
    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      ingredients TEXT NOT NULL,
      instructions TEXT NOT NULL,
      prep_time INTEGER,
      cook_time INTEGER,
      servings INTEGER,
      mood_id INTEGER,
      image_url TEXT,
      video_url TEXT,
      difficulty_level TEXT DEFAULT 'Medium',
      cuisine_type TEXT DEFAULT 'African',
      FOREIGN KEY (mood_id) REFERENCES moods (id)
    )
  `);

  // Insert moods
  const moods = [
    { name: 'happy', description: 'Feeling joyful and energetic', emoji: '😊' },
    { name: 'sad', description: 'Feeling down and need comfort', emoji: '😢' },
    { name: 'stressed', description: 'Feeling overwhelmed and tense', emoji: '😰' },
    { name: 'excited', description: 'Feeling enthusiastic and adventurous', emoji: '🤩' },
    { name: 'tired', description: 'Feeling exhausted and need energy', emoji: '😴' },
    { name: 'celebratory', description: 'Feeling festive and want to indulge', emoji: '🎉' },
    { name: 'cozy', description: 'Feeling warm and comfortable', emoji: '🏠' },
    { name: 'adventurous', description: 'Feeling bold and ready to try new things', emoji: '🗺️' }
  ];

  const insertMood = db.prepare('INSERT OR IGNORE INTO moods (name, description, emoji) VALUES (?, ?, ?)');
  moods.forEach(mood => {
    insertMood.run(mood.name, mood.description, mood.emoji);
  });
  insertMood.finalize();

  // Insert recipes
  const recipes = [
    // Happy recipes
    {
      title: 'Rainbow Smoothie Bowl',
      description: 'A vibrant and energizing breakfast bowl that brings joy to your morning',
      ingredients: '1 frozen banana, 1 cup frozen mixed berries, 1/2 cup coconut milk, 1 tbsp honey, granola, fresh berries, coconut flakes',
      instructions: 'Blend frozen banana, berries, coconut milk, and honey until smooth. Pour into bowl and top with granola, fresh berries, and coconut flakes.',
      prep_time: 10,
      cook_time: 0,
      servings: 1,
      mood_id: 1,
      image_url: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500',
      video_url: 'https://www.youtube.com/embed/5qap5aO4i9A',
      difficulty_level: 'Easy',
      cuisine_type: 'International'
    },
    {
      title: 'Sunshine Lemon Bars',
      description: 'Bright and tangy lemon bars that capture the essence of happiness',
      ingredients: '1 cup flour, 1/2 cup butter, 1/4 cup powdered sugar, 2 eggs, 1 cup sugar, 1/4 cup lemon juice, 2 tbsp lemon zest',
      instructions: 'Mix flour, butter, and powdered sugar for crust. Bake 15 min. Mix eggs, sugar, lemon juice, and zest for filling. Pour over crust and bake 20 min.',
      prep_time: 15,
      cook_time: 35,
      servings: 12,
      mood_id: 1,
      image_url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Medium',
      cuisine_type: 'International'
    },
    {
      title: 'Nigerian Fruit Salad',
      description: 'A colorful celebration of tropical fruits that brings pure joy',
      ingredients: '2 mangoes, 2 papayas, 1 pineapple, 2 bananas, 1 cup coconut flakes, 1/4 cup honey, 2 tbsp lime juice, fresh mint',
      instructions: 'Cut all fruits into bite-sized pieces. Mix honey and lime juice. Toss fruits with dressing, sprinkle coconut flakes and mint leaves.',
      prep_time: 15,
      cook_time: 0,
      servings: 4,
      mood_id: 1,
      image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500',
      video_url: 'https://www.youtube.com/embed/9bZkp7q19f0',
      difficulty_level: 'Easy',
      cuisine_type: 'Nigerian'
    },
    {
      title: 'South African Malva Pudding',
      description: 'A warm, sweet dessert that spreads happiness with every bite',
      ingredients: '1 cup flour, 1 cup sugar, 1 egg, 1 tbsp apricot jam, 1 tsp baking soda, 1 tbsp vinegar, 1/2 cup milk, 1/2 cup butter, 1/2 cup cream',
      instructions: 'Mix dry ingredients, add wet ingredients. Bake 45 min at 350°F. Heat butter, sugar, and cream for sauce. Pour over warm pudding.',
      prep_time: 15,
      cook_time: 45,
      servings: 6,
      mood_id: 1
    },
    {
      title: 'Ethiopian Honey Wine (Tej)',
      description: 'A traditional fermented honey drink that celebrates life',
      ingredients: '1 cup honey, 4 cups water, 1/4 cup hops, 1 tsp yeast, 1 cinnamon stick, 3 cloves',
      instructions: 'Dissolve honey in warm water. Add hops, spices, and yeast. Ferment 3-5 days. Strain and serve chilled.',
      prep_time: 10,
      cook_time: 0,
      servings: 4,
      mood_id: 1
    },

    // Sad recipes
    {
      title: 'Comfort Chicken Soup',
      description: 'A warm, healing soup that provides comfort and nourishment',
      ingredients: '2 chicken breasts, 4 cups chicken broth, 1 onion, 2 carrots, 2 celery stalks, 1 cup noodles, salt, pepper, herbs',
      instructions: 'Sauté vegetables, add broth and chicken. Simmer 20 min, add noodles and cook until tender. Season with salt, pepper, and herbs.',
      prep_time: 15,
      cook_time: 30,
      servings: 4,
      mood_id: 2,
      image_url: 'https://images.unsplash.com/photo-1547592166-23ac45744ac9?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Easy',
      cuisine_type: 'International'
    },
    {
      title: 'Warm Chocolate Chip Cookies',
      description: 'Soft, gooey cookies that bring comfort and warmth',
      ingredients: '2 1/4 cups flour, 1 tsp baking soda, 1 cup butter, 3/4 cup brown sugar, 1/4 cup white sugar, 2 eggs, 2 cups chocolate chips',
      instructions: 'Mix dry ingredients. Cream butter and sugars, add eggs. Combine wet and dry ingredients, fold in chocolate chips. Bake 9-11 min at 375°F.',
      prep_time: 15,
      cook_time: 11,
      servings: 24,
      mood_id: 2,
      image_url: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Easy',
      cuisine_type: 'International'
    },
    {
      title: 'Nigerian Egusi Soup',
      description: 'A hearty, comforting soup that wraps you in warmth and love',
      ingredients: '1 cup ground egusi seeds, 1 lb beef, 2 cups spinach, 1 onion, 2 tomatoes, 1/4 cup palm oil, 2 scotch bonnet peppers, fish, crayfish',
      instructions: 'Boil meat until tender. Fry onions, add tomatoes and peppers. Add egusi paste, meat stock, and fish. Simmer 20 min, add spinach.',
      prep_time: 20,
      cook_time: 45,
      servings: 4,
      mood_id: 2,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500',
      video_url: 'https://www.youtube.com/embed/9bZkp7q19f0',
      difficulty_level: 'Medium',
      cuisine_type: 'Nigerian'
    },
    {
      title: 'Ghanaian Groundnut Soup',
      description: 'A creamy, nutty soup that provides comfort and strength',
      ingredients: '1 cup peanut butter, 1 lb chicken, 2 tomatoes, 1 onion, 2 cups okra, 1/4 cup palm oil, ginger, garlic, fish sauce',
      instructions: 'Boil chicken. Blend tomatoes, onions, ginger, garlic. Fry paste in palm oil, add peanut butter and stock. Add chicken and okra.',
      prep_time: 15,
      cook_time: 40,
      servings: 4,
      mood_id: 2,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Medium',
      cuisine_type: 'Ghanaian'
    },
    {
      title: 'Moroccan Harira',
      description: 'A traditional soup that comforts the soul during difficult times',
      ingredients: '1 lb lamb, 1 cup lentils, 1 cup chickpeas, 2 tomatoes, 1 onion, 1/4 cup rice, cilantro, parsley, spices, lemon',
      instructions: 'Brown lamb, add vegetables and spices. Add lentils, chickpeas, and rice. Simmer 1 hour. Garnish with herbs and lemon.',
      prep_time: 20,
      cook_time: 60,
      servings: 6,
      mood_id: 2,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Medium',
      cuisine_type: 'Moroccan'
    },

    // Stressed recipes
    {
      title: 'Meditation Tea',
      description: 'A calming herbal tea blend to help reduce stress and anxiety',
      ingredients: '1 chamomile tea bag, 1 peppermint tea bag, 1 tsp honey, 1 slice lemon, hot water',
      instructions: 'Steep tea bags in hot water for 5 minutes. Add honey and lemon slice. Sip slowly and breathe deeply.',
      prep_time: 5,
      cook_time: 5,
      servings: 1,
      mood_id: 3
    },
    {
      title: 'Simple Avocado Toast',
      description: 'A quick, nutritious meal that requires minimal effort',
      ingredients: '2 slices whole grain bread, 1 ripe avocado, salt, pepper, red pepper flakes, lemon juice',
      instructions: 'Toast bread. Mash avocado with salt, pepper, and lemon juice. Spread on toast and sprinkle with red pepper flakes.',
      prep_time: 5,
      cook_time: 3,
      servings: 1,
      mood_id: 3
    },
    {
      title: 'Nigerian Ginger Tea',
      description: 'A soothing herbal tea that calms the mind and reduces stress',
      ingredients: '2 inches fresh ginger, 2 cups water, 1 tbsp honey, 1 cinnamon stick, 2 cloves, lemon slice',
      instructions: 'Boil ginger, cinnamon, and cloves in water for 10 min. Strain, add honey and lemon. Sip slowly for relaxation.',
      prep_time: 5,
      cook_time: 10,
      servings: 2,
      mood_id: 3,
      image_url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Easy',
      cuisine_type: 'Nigerian'
    },
    {
      title: 'Ethiopian Lentil Stew',
      description: 'A simple, nourishing stew that requires minimal effort but maximum comfort',
      ingredients: '1 cup red lentils, 1 onion, 2 tomatoes, 2 cloves garlic, 1 tbsp berbere spice, 2 cups vegetable broth, cilantro',
      instructions: 'Sauté onions and garlic. Add tomatoes and berbere. Add lentils and broth, simmer 25 min. Garnish with cilantro.',
      prep_time: 10,
      cook_time: 30,
      servings: 3,
      mood_id: 3,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Easy',
      cuisine_type: 'Ethiopian'
    },
    {
      title: 'South African Rooibos Tea',
      description: 'A naturally caffeine-free tea that promotes relaxation and peace',
      ingredients: '2 rooibos tea bags, 2 cups hot water, 1 tsp honey, 1 slice lemon, fresh mint leaves',
      instructions: 'Steep rooibos tea for 5-7 minutes. Add honey and lemon. Garnish with mint leaves. Drink slowly and mindfully.',
      prep_time: 5,
      cook_time: 7,
      servings: 2,
      mood_id: 3,
      image_url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Easy',
      cuisine_type: 'South African'
    },

    // Excited recipes
    {
      title: 'Spicy Thai Curry',
      description: 'An adventurous and flavorful curry that excites the taste buds',
      ingredients: '1 can coconut milk, 2 tbsp red curry paste, 1 lb chicken, 1 bell pepper, 1 onion, 1 cup bamboo shoots, fish sauce, basil',
      instructions: 'Sauté curry paste, add coconut milk. Add chicken and vegetables, simmer 20 min. Season with fish sauce and garnish with basil.',
      prep_time: 15,
      cook_time: 25,
      servings: 4,
      mood_id: 4
    },
    {
      title: 'Rainbow Veggie Stir Fry',
      description: 'A colorful and exciting mix of fresh vegetables',
      ingredients: '2 cups mixed vegetables (bell peppers, broccoli, carrots, snap peas), 2 tbsp soy sauce, 1 tbsp sesame oil, garlic, ginger',
      instructions: 'Heat oil, add garlic and ginger. Add vegetables and stir fry 5-7 min. Add soy sauce and toss to combine.',
      prep_time: 10,
      cook_time: 7,
      servings: 2,
      mood_id: 4
    },
    {
      title: 'Nigerian Pepper Soup',
      description: 'A fiery, invigorating soup that awakens all your senses',
      ingredients: '1 lb goat meat, 2 scotch bonnet peppers, 1 onion, 2 tomatoes, ginger, garlic, thyme, bay leaves, fish sauce, lime',
      instructions: 'Boil meat with spices. Add peppers, onions, tomatoes. Simmer 30 min. Season with fish sauce and lime juice.',
      prep_time: 15,
      cook_time: 45,
      servings: 4,
      mood_id: 4,
      image_url: 'https://images.unsplash.com/photo-1547592166-23ac45744ac9?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Medium',
      cuisine_type: 'Nigerian'
    },
    {
      title: 'Ethiopian Doro Wat',
      description: 'An exciting, spicy chicken stew that celebrates bold flavors',
      ingredients: '2 lbs chicken, 3 onions, 1/4 cup berbere spice, 1/4 cup niter kibbeh, 4 hard-boiled eggs, ginger, garlic, cardamom',
      instructions: 'Caramelize onions, add berbere and spices. Add chicken and simmer 1 hour. Add eggs and cook 15 min more.',
      prep_time: 30,
      cook_time: 75,
      servings: 6,
      mood_id: 4,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Hard',
      cuisine_type: 'Ethiopian'
    },
    {
      title: 'Senegalese Yassa',
      description: 'A tangy, exciting chicken dish with bold citrus flavors',
      ingredients: '2 lbs chicken, 4 onions, 1/2 cup lemon juice, 2 tbsp mustard, 1 scotch bonnet pepper, garlic, ginger, thyme',
      instructions: 'Marinate chicken in lemon juice and spices. Caramelize onions, add chicken and marinade. Simmer 45 min.',
      prep_time: 20,
      cook_time: 60,
      servings: 4,
      mood_id: 4,
      image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500',
      video_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      difficulty_level: 'Medium',
      cuisine_type: 'Senegalese'
    },

    // Tired recipes
    {
      title: 'Energy Smoothie',
      description: 'A nutrient-packed smoothie to boost your energy levels',
      ingredients: '1 banana, 1 cup spinach, 1 tbsp almond butter, 1 cup almond milk, 1 tbsp chia seeds, 1 tsp honey',
      instructions: 'Blend all ingredients until smooth. Add ice if desired. Drink immediately for maximum energy boost.',
      prep_time: 5,
      cook_time: 0,
      servings: 1,
      mood_id: 5
    },
    {
      title: 'One-Pot Pasta',
      description: 'A simple, hearty meal that requires minimal effort',
      ingredients: '8 oz pasta, 2 cups water, 1 can diced tomatoes, 1 onion, 2 cloves garlic, salt, pepper, parmesan cheese',
      instructions: 'Combine all ingredients in pot. Bring to boil, reduce heat and simmer 15 min until pasta is cooked. Top with parmesan.',
      prep_time: 5,
      cook_time: 15,
      servings: 2,
      mood_id: 5
    },
    {
      title: 'Nigerian Jollof Rice',
      description: 'A one-pot wonder that energizes with minimal effort',
      ingredients: '2 cups rice, 1 can tomatoes, 1 onion, 2 bell peppers, 1/4 cup palm oil, 2 cups chicken stock, thyme, curry powder',
      instructions: 'Fry onions and peppers in palm oil. Add tomatoes, stock, and spices. Add rice and cook until tender.',
      prep_time: 10,
      cook_time: 25,
      servings: 4,
      mood_id: 5,
      image_url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500',
      video_url: 'https://www.youtube.com/embed/9bZkp7q19f0',
      difficulty_level: 'Medium',
      cuisine_type: 'Nigerian'
    },
    {
      title: 'Ethiopian Shiro',
      description: 'A quick, protein-rich stew that provides instant energy',
      ingredients: '1 cup chickpea flour, 1 onion, 2 tomatoes, 2 cloves garlic, 1 tbsp berbere, 2 cups water, niter kibbeh',
      instructions: 'Sauté onions and garlic. Add tomatoes and berbere. Whisk in chickpea flour and water. Simmer 15 min.',
      prep_time: 10,
      cook_time: 20,
      servings: 3,
      mood_id: 5
    },
    {
      title: 'Moroccan Couscous',
      description: 'A quick, energizing grain dish that requires minimal cooking',
      ingredients: '2 cups couscous, 2 cups vegetable broth, 1/4 cup olive oil, 1/2 cup raisins, 1/2 cup almonds, spices',
      instructions: 'Heat broth, add couscous and cover. Fluff with fork, add oil, raisins, almonds, and spices.',
      prep_time: 5,
      cook_time: 10,
      servings: 4,
      mood_id: 5
    },

    // Celebratory recipes
    {
      title: 'Chocolate Lava Cake',
      description: 'An indulgent dessert perfect for celebrations',
      ingredients: '4 oz dark chocolate, 1/2 cup butter, 2 eggs, 2 egg yolks, 1/4 cup sugar, 2 tbsp flour, vanilla ice cream',
      instructions: 'Melt chocolate and butter. Beat eggs, yolks, and sugar. Combine with chocolate mixture and flour. Bake 12 min at 425°F. Serve with ice cream.',
      prep_time: 15,
      cook_time: 12,
      servings: 4,
      mood_id: 6
    },
    {
      title: 'Gourmet Burger',
      description: 'A decadent burger fit for special occasions',
      ingredients: '1 lb ground beef, 4 brioche buns, 4 slices cheese, lettuce, tomato, onion, special sauce, bacon',
      instructions: 'Form patties and season. Cook to desired doneness. Toast buns, assemble with cheese, vegetables, sauce, and bacon.',
      prep_time: 20,
      cook_time: 10,
      servings: 4,
      mood_id: 6
    },
    {
      title: 'Nigerian Suya',
      description: 'Spicy grilled meat skewers perfect for celebrations and gatherings',
      ingredients: '2 lbs beef, 1/4 cup ground peanuts, 2 tbsp cayenne pepper, 1 tbsp ginger, 1 tbsp garlic, 1 tbsp paprika, onions',
      instructions: 'Cut meat into strips. Mix spices with ground peanuts. Thread meat on skewers, grill 10 min. Serve with onions.',
      prep_time: 20,
      cook_time: 15,
      servings: 6,
      mood_id: 6,
      image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500',
      video_url: 'https://www.youtube.com/embed/9bZkp7q19f0',
      difficulty_level: 'Medium',
      cuisine_type: 'Nigerian'
    },
    {
      title: 'Ethiopian Kitfo',
      description: 'A celebratory raw beef dish seasoned with spices and herbs',
      ingredients: '1 lb lean beef, 1/4 cup niter kibbeh, 2 tbsp mitmita spice, 1 tbsp cardamom, 1/4 cup cottage cheese, collard greens',
      instructions: 'Finely mince beef. Mix with warmed niter kibbeh and spices. Serve with cottage cheese and collard greens.',
      prep_time: 30,
      cook_time: 0,
      servings: 4,
      mood_id: 6
    },
    {
      title: 'South African Braai',
      description: 'A festive grilled feast perfect for celebrations',
      ingredients: '2 lbs boerewors sausage, 1 lb lamb chops, 4 corn cobs, 2 sweet potatoes, braai spice, chutney',
      instructions: 'Season meats with braai spice. Grill sausages and chops 15 min. Grill corn and sweet potatoes. Serve with chutney.',
      prep_time: 20,
      cook_time: 20,
      servings: 6,
      mood_id: 6
    },

    // Cozy recipes
    {
      title: 'Creamy Mac and Cheese',
      description: 'A warm, comforting classic that feels like a hug',
      ingredients: '8 oz macaroni, 2 cups cheddar cheese, 2 cups milk, 3 tbsp butter, 3 tbsp flour, salt, pepper, breadcrumbs',
      instructions: 'Cook pasta. Make cheese sauce with butter, flour, milk, and cheese. Combine with pasta, top with breadcrumbs, bake 20 min.',
      prep_time: 15,
      cook_time: 30,
      servings: 4,
      mood_id: 7
    },
    {
      title: 'Hot Chocolate',
      description: 'Rich, creamy hot chocolate perfect for cozy evenings',
      ingredients: '2 cups milk, 2 oz dark chocolate, 2 tbsp cocoa powder, 2 tbsp sugar, vanilla extract, whipped cream',
      instructions: 'Heat milk, whisk in chocolate, cocoa, and sugar until smooth. Add vanilla. Top with whipped cream.',
      prep_time: 5,
      cook_time: 10,
      servings: 2,
      mood_id: 7
    },
    {
      title: 'Nigerian Palm Wine',
      description: 'A traditional fermented drink that brings warmth and comfort',
      ingredients: '2 cups palm wine, 1/4 cup honey, 1 cinnamon stick, 2 cloves, 1 slice ginger, warm water',
      instructions: 'Heat palm wine gently with spices. Add honey and stir. Serve warm in mugs for cozy comfort.',
      prep_time: 5,
      cook_time: 10,
      servings: 2,
      mood_id: 7
    },
    {
      title: 'Ethiopian Coffee Ceremony',
      description: 'A traditional coffee ritual that creates warmth and connection',
      ingredients: '1/2 cup Ethiopian coffee beans, 4 cups water, 1/4 cup sugar, frankincense, popcorn',
      instructions: 'Roast beans, grind fresh. Boil water, add coffee grounds. Simmer 10 min. Serve with sugar, frankincense, and popcorn.',
      prep_time: 15,
      cook_time: 15,
      servings: 4,
      mood_id: 7
    },
    {
      title: 'Moroccan Mint Tea',
      description: 'A sweet, aromatic tea that warms the heart and soul',
      ingredients: '2 tbsp green tea, 4 cups water, 1/4 cup sugar, fresh mint leaves, pine nuts',
      instructions: 'Boil water, add tea and sugar. Steep 3 min, add mint. Pour from height to create foam. Serve with pine nuts.',
      prep_time: 5,
      cook_time: 8,
      servings: 4,
      mood_id: 7
    },

    // Adventurous recipes
    {
      title: 'Sushi Bowl',
      description: 'A deconstructed sushi experience with bold flavors',
      ingredients: '1 cup sushi rice, 1 avocado, 1 cucumber, 1 carrot, 1/2 lb salmon, soy sauce, wasabi, pickled ginger',
      instructions: 'Cook rice according to package. Slice vegetables and fish. Arrange in bowl with rice. Serve with soy sauce, wasabi, and ginger.',
      prep_time: 20,
      cook_time: 20,
      servings: 2,
      mood_id: 8
    },
    {
      title: 'Moroccan Tagine',
      description: 'An exotic stew with complex spices and flavors',
      ingredients: '1 lb lamb, 1 onion, 2 carrots, 1 can chickpeas, 1 can tomatoes, Moroccan spices, dried apricots, couscous',
      instructions: 'Brown lamb, add vegetables and spices. Simmer 1 hour. Add chickpeas and apricots, cook 30 min more. Serve over couscous.',
      prep_time: 20,
      cook_time: 90,
      servings: 4,
      mood_id: 8
    },
    {
      title: 'Nigerian Banga Soup',
      description: 'An adventurous palm nut soup with complex flavors and textures',
      ingredients: '1 cup palm nut concentrate, 1 lb fish, 1 lb meat, 2 cups spinach, 1 onion, 2 scotch bonnet peppers, crayfish, periwinkle',
      instructions: 'Boil palm nut concentrate. Add meat and fish. Add vegetables and spices. Simmer 30 min. Add periwinkle last.',
      prep_time: 25,
      cook_time: 50,
      servings: 6,
      mood_id: 8
    },
    {
      title: 'Ethiopian Tibs',
      description: 'An adventurous stir-fried meat dish with bold spices',
      ingredients: '1 lb beef, 2 onions, 2 tomatoes, 2 jalapeños, 1/4 cup niter kibbeh, 2 tbsp berbere, rosemary, garlic',
      instructions: 'Cut meat into cubes. Heat niter kibbeh, add meat and cook 10 min. Add vegetables and spices, stir fry 15 min.',
      prep_time: 15,
      cook_time: 30,
      servings: 4,
      mood_id: 8
    },
    {
      title: 'Senegalese Thieboudienne',
      description: 'An adventurous one-pot rice and fish dish with complex flavors',
      ingredients: '2 lbs fish, 2 cups rice, 2 tomatoes, 1 onion, 2 carrots, 1 cabbage, fish sauce, tamarind, scotch bonnet',
      instructions: 'Season fish, fry until golden. Make sauce with vegetables. Add rice and fish, cook until rice is tender.',
      prep_time: 30,
      cook_time: 60,
      servings: 6,
      mood_id: 8
    }
  ];

  const insertRecipe = db.prepare(`
    INSERT OR IGNORE INTO recipes (title, description, ingredients, instructions, prep_time, cook_time, servings, mood_id, image_url, video_url, difficulty_level, cuisine_type) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  recipes.forEach(recipe => {
    insertRecipe.run(
      recipe.title,
      recipe.description,
      recipe.ingredients,
      recipe.instructions,
      recipe.prep_time,
      recipe.cook_time,
      recipe.servings,
      recipe.mood_id,
      recipe.image_url || null,
      recipe.video_url || null,
      recipe.difficulty_level || 'Medium',
      recipe.cuisine_type || 'African'
    );
  });
  insertRecipe.finalize();

  console.log('Database initialized successfully!');
});

module.exports = db;
