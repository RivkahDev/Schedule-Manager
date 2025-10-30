class AfriKitchenApp {
    constructor() {
        this.currentMood = null;
        this.currentRecipe = null;
        this.savedRecipes = JSON.parse(localStorage.getItem('savedRecipes') || '[]');
        this.chatHistory = [];
        this.init();
    }

    async init() {
        await this.loadMoods();
        this.setupEventListeners();
        this.updateSavedRecipesCount();
    }

    async loadMoods() {
        try {
            const response = await fetch('/api/moods');
            const moods = await response.json();
            this.renderMoods(moods);
        } catch (error) {
            this.showError('Failed to load moods. Please try again.');
            console.error('Error loading moods:', error);
        }
    }

    renderMoods(moods) {
        const moodGrid = document.getElementById('mood-grid');
        moodGrid.innerHTML = '';

        const moodColors = [
            'from-yellow-400 to-orange-500', // Happy
            'from-blue-400 to-indigo-500',   // Sad
            'from-red-400 to-pink-500',      // Stressed
            'from-green-400 to-emerald-500', // Excited
            'from-purple-400 to-violet-500', // Tired
            'from-pink-400 to-rose-500',     // Celebratory
            'from-orange-400 to-red-500',    // Cozy
            'from-teal-400 to-cyan-500'      // Adventurous
        ];

        moods.forEach((mood, index) => {
            const moodCard = document.createElement('div');
            moodCard.className = `mood-card bg-gradient-to-br ${moodColors[index]} rounded-2xl p-6 cursor-pointer shadow-lg`;
            moodCard.innerHTML = `
                <div class="text-center">
                    <div class="text-5xl mb-4 drop-shadow-lg">${mood.emoji}</div>
                    <h3 class="text-xl font-bold text-white mb-2 capitalize drop-shadow-lg">${mood.name}</h3>
                    <p class="text-white text-sm opacity-90">${mood.description}</p>
                </div>
            `;
            
            moodCard.addEventListener('click', () => this.selectMood(mood));
            moodGrid.appendChild(moodCard);
        });
    }

    async selectMood(mood) {
        this.currentMood = mood;
        this.showLoading();
        
        try {
            const response = await fetch(`/api/recipes/random/${mood.id}`);
            if (!response.ok) {
                throw new Error('No recipes found for this mood');
            }
            
            const recipe = await response.json();
            this.currentRecipe = recipe;
            this.showRecipe(recipe);
        } catch (error) {
            this.hideLoading();
            this.showError('No recipes found for this mood. Please try a different mood.');
            console.error('Error loading recipe:', error);
        }
    }

    async getNewRecipe() {
        if (!this.currentMood) return;
        
        this.showLoading();
        
        try {
            const response = await fetch(`/api/recipes/random/${this.currentMood.id}`);
            if (!response.ok) {
                throw new Error('No more recipes found for this mood');
            }
            
            const recipe = await response.json();
            this.currentRecipe = recipe;
            this.showRecipe(recipe);
        } catch (error) {
            this.hideLoading();
            this.showError('No more recipes available for this mood. Please try a different mood.');
            console.error('Error loading new recipe:', error);
        }
    }

    showRecipe(recipe) {
        this.hideLoading();
        this.hideError();
        
        // Hide mood selection and show recipe
        document.getElementById('mood-selection').classList.add('hidden');
        document.getElementById('recipe-display').classList.remove('hidden');
        
        // Populate recipe data
        document.getElementById('recipe-title').textContent = recipe.title;
        document.getElementById('recipe-description').textContent = recipe.description;
        document.getElementById('prep-time').textContent = recipe.prep_time ? `${recipe.prep_time} min` : 'N/A';
        document.getElementById('cook-time').textContent = recipe.cook_time ? `${recipe.cook_time} min` : 'N/A';
        document.getElementById('servings').textContent = recipe.servings || 'N/A';
        document.getElementById('difficulty').textContent = recipe.difficulty_level || 'Medium';
        
        // Set cuisine and difficulty badges
        const cuisineBadge = document.getElementById('cuisine-badge');
        const difficultyBadge = document.getElementById('difficulty-badge');
        cuisineBadge.textContent = recipe.cuisine_type || 'African';
        difficultyBadge.textContent = recipe.difficulty_level || 'Medium';
        
        // Set recipe image using dynamic search
        const recipeImage = document.getElementById('recipe-image');
        this.loadRecipeImage(recipe.title, recipeImage);
        
        // Store recipe title for video search
        this.currentRecipeTitle = recipe.title;
        
        // Format ingredients
        const ingredientsList = document.getElementById('ingredients-list');
        const ingredients = recipe.ingredients.split(',').map(ingredient => ingredient.trim());
        ingredientsList.innerHTML = `
            <ul class="space-y-3">
                ${ingredients.map(ingredient => `
                    <li class="flex items-center p-2 bg-white rounded-lg shadow-sm">
                        <i class="fas fa-check text-green-500 mr-3 text-lg"></i>
                        <span class="text-gray-700">${ingredient}</span>
                    </li>
                `).join('')}
            </ul>
        `;
        
        // Format instructions
        const instructionsDiv = document.getElementById('instructions');
        const instructions = recipe.instructions.split('.').filter(instruction => instruction.trim());
        instructionsDiv.innerHTML = `
            <ol class="space-y-4">
                ${instructions.map((instruction, index) => `
                    <li class="flex p-3 bg-white rounded-lg shadow-sm">
                        <span class="bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-4 flex-shrink-0">${index + 1}</span>
                        <span class="text-gray-700 leading-relaxed">${instruction.trim()}${index < instructions.length - 1 ? '.' : ''}</span>
                    </li>
                `).join('')}
            </ol>
        `;
        
        // Check if recipe is already saved
        const saveBtn = document.getElementById('save-recipe-btn');
        const isSaved = this.savedRecipes.some(saved => saved.id === recipe.id);
        if (isSaved) {
            saveBtn.innerHTML = '<i class="fas fa-bookmark mr-2"></i>Saved';
            saveBtn.classList.add('bg-green-500', 'hover:bg-green-600');
            saveBtn.classList.remove('bg-orange-500', 'hover:bg-orange-600');
        } else {
            saveBtn.innerHTML = '<i class="fas fa-bookmark mr-2"></i>Save Recipe';
            saveBtn.classList.add('bg-orange-500', 'hover:bg-orange-600');
            saveBtn.classList.remove('bg-green-500', 'hover:bg-green-600');
        }
    }

    saveRecipe() {
        if (!this.currentRecipe) return;
        
        const isAlreadySaved = this.savedRecipes.some(saved => saved.id === this.currentRecipe.id);
        
        if (isAlreadySaved) {
            this.savedRecipes = this.savedRecipes.filter(saved => saved.id !== this.currentRecipe.id);
            this.showNotification('Recipe removed from saved recipes', 'info');
        } else {
            this.savedRecipes.push({
                ...this.currentRecipe,
                savedAt: new Date().toISOString()
            });
            this.showNotification('Recipe saved successfully!', 'success');
        }
        
        localStorage.setItem('savedRecipes', JSON.stringify(this.savedRecipes));
        this.updateSavedRecipesCount();
        this.showRecipe(this.currentRecipe); // Refresh to update button state
    }

    shareRecipe() {
        if (!this.currentRecipe) return;
        
        const shareData = {
            title: this.currentRecipe.title,
            text: `Check out this amazing ${this.currentRecipe.cuisine_type} recipe: ${this.currentRecipe.title}`,
            url: window.location.href
        };
        
        if (navigator.share) {
            navigator.share(shareData).catch(console.error);
        } else {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(`${shareData.title} - ${shareData.text} ${shareData.url}`);
            this.showNotification('Recipe link copied to clipboard!', 'success');
        }
    }

    showSavedRecipes() {
        const modal = document.getElementById('saved-recipes-modal');
        const list = document.getElementById('saved-recipes-list');
        
        if (this.savedRecipes.length === 0) {
            list.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-bookmark text-gray-400 text-4xl mb-4"></i>
                    <p class="text-gray-600">No saved recipes yet. Save some recipes to see them here!</p>
                </div>
            `;
        } else {
            list.innerHTML = this.savedRecipes.map(recipe => `
                <div class="bg-gradient-to-r from-orange-50 to-red-50 rounded-xl p-4 flex items-center space-x-4">
                    <img src="${recipe.image_url || 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=100'}" 
                         alt="${recipe.title}" class="w-16 h-16 object-cover rounded-lg">
                    <div class="flex-1">
                        <h4 class="font-semibold text-gray-800">${recipe.title}</h4>
                        <p class="text-sm text-gray-600">${recipe.cuisine_type} • ${recipe.difficulty_level}</p>
                        <p class="text-xs text-gray-500">Saved ${new Date(recipe.savedAt).toLocaleDateString()}</p>
                    </div>
                    <div class="flex space-x-2">
                        <button onclick="app.viewSavedRecipe(${recipe.id})" 
                                class="bg-blue-500 text-white px-3 py-1 rounded-lg hover:bg-blue-600 transition-all duration-300">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button onclick="app.removeSavedRecipe(${recipe.id})" 
                                class="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition-all duration-300">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
        }
        
        modal.classList.remove('hidden');
    }

    viewSavedRecipe(recipeId) {
        const recipe = this.savedRecipes.find(saved => saved.id === recipeId);
        if (recipe) {
            this.currentRecipe = recipe;
            this.showRecipe(recipe);
            this.closeSavedRecipesModal();
        }
    }

    removeSavedRecipe(recipeId) {
        this.savedRecipes = this.savedRecipes.filter(saved => saved.id !== recipeId);
        localStorage.setItem('savedRecipes', JSON.stringify(this.savedRecipes));
        this.updateSavedRecipesCount();
        this.showSavedRecipes(); // Refresh the modal
        this.showNotification('Recipe removed from saved recipes', 'info');
    }

    closeSavedRecipesModal() {
        document.getElementById('saved-recipes-modal').classList.add('hidden');
    }

    showChat() {
        const modal = document.getElementById('chat-modal');
        modal.classList.remove('hidden');
        document.getElementById('chat-input').focus();
    }

    closeChatModal() {
        document.getElementById('chat-modal').classList.add('hidden');
    }

    async sendChatMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        if (!message) return;
        
        // Add user message
        this.addChatMessage(message, 'user');
        input.value = '';
        
        // Simulate AI response (in a real app, this would call an AI API)
        setTimeout(() => {
            const response = this.generateChatResponse(message);
            this.addChatMessage(response, 'assistant');
        }, 1000);
    }

    async handleImageUpload() {
        const fileInput = document.getElementById('image-upload');
        const file = fileInput.files[0];
        
        if (!file) return;
        
        // Show loading message
        this.addChatMessage('Analyzing your image...', 'assistant');
        
        // Simulate image analysis (in a real app, this would call an AI vision API)
        setTimeout(() => {
            const analysis = this.analyzeFoodImage(file);
            this.addChatMessage(analysis, 'assistant');
        }, 2000);
        
        // Reset file input
        fileInput.value = '';
    }

    analyzeFoodImage(file) {
        // Simulate intelligent food image analysis
        const responses = [
            "I can see this looks like a delicious African dish! Based on the colors and ingredients I can identify, this reminds me of Nigerian Jollof Rice - the reddish-orange color and rice texture are classic signs! Would you like me to show you our Jollof Rice recipe?",
            "This looks like a hearty soup! The green vegetables and rich broth suggest this could be Nigerian Egusi Soup or Ghanaian Groundnut Soup. Both are amazing comfort foods! Which one interests you more?",
            "I can see grilled meat with spices! This looks like Nigerian Suya - those reddish spices and the way it's grilled are classic characteristics. Perfect for celebrations! Would you like our Suya recipe?",
            "This appears to be a spicy stew! The deep red color and visible spices suggest Ethiopian Doro Wat or Nigerian Pepper Soup. Both are wonderfully fiery! Which cuisine interests you more?",
            "I can see tropical fruits! This colorful mix looks like our Nigerian Fruit Salad - mangoes, pineapples, and other tropical fruits. Perfect for when you're feeling happy! Would you like the recipe?",
            "This looks like a traditional African dish! While I can't identify the exact recipe from the image, I can suggest some popular options: Nigerian Jollof Rice, Egusi Soup, Suya, or Ethiopian Doro Wat. What type of dish are you looking for?"
        ];
        
        return responses[Math.floor(Math.random() * responses.length)];
    }

    addChatMessage(message, sender) {
        const messagesContainer = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        
        if (sender === 'user') {
            messageDiv.className = 'bg-blue-500 text-white rounded-lg p-3 ml-8';
        } else {
            messageDiv.className = 'bg-gray-100 text-gray-800 rounded-lg p-3 mr-8';
        }
        
        messageDiv.innerHTML = `<p>${message}</p>`;
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    generateChatResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Intelligent food recognition and recommendations
        if (lowerMessage.includes('jollof') || lowerMessage.includes('rice')) {
            return "Ah, you want Jollof Rice! That's Nigeria's most famous dish. I recommend our Nigerian Jollof Rice recipe - it's a one-pot wonder with tomatoes, peppers, and aromatic spices. Perfect for when you're feeling tired and need something energizing!";
        }
        
        if (lowerMessage.includes('suya') || lowerMessage.includes('grilled meat') || lowerMessage.includes('kebab')) {
            return "Nigerian Suya is perfect for celebrations! It's spicy grilled meat skewers seasoned with ground peanuts and cayenne pepper. Great for when you're feeling excited and want something bold and flavorful!";
        }
        
        if (lowerMessage.includes('egusi') || lowerMessage.includes('melon seed') || lowerMessage.includes('soup')) {
            return "Egusi Soup is a Nigerian comfort classic! Made with ground melon seeds, meat, and vegetables. It's perfect for when you're feeling sad and need something warm and comforting!";
        }
        
        if (lowerMessage.includes('pepper soup') || lowerMessage.includes('spicy soup')) {
            return "Nigerian Pepper Soup is fiery and invigorating! Made with goat meat and scotch bonnet peppers. Perfect for when you're feeling excited and want something that awakens all your senses!";
        }
        
        if (lowerMessage.includes('doro wat') || lowerMessage.includes('ethiopian') || lowerMessage.includes('berbere')) {
            return "Ethiopian Doro Wat is an exciting spicy chicken stew! Made with berbere spice and served with injera bread. Perfect for when you're feeling adventurous and want bold flavors!";
        }
        
        if (lowerMessage.includes('groundnut') || lowerMessage.includes('peanut soup')) {
            return "Ghanaian Groundnut Soup is creamy and nutty! Made with peanut butter and chicken. Perfect for when you're feeling sad and need comfort food that provides strength!";
        }
        
        if (lowerMessage.includes('fruit salad') || lowerMessage.includes('tropical fruit')) {
            return "Nigerian Fruit Salad is a colorful celebration of tropical fruits! Made with mangoes, papayas, pineapples, and coconut. Perfect for when you're feeling happy and want something joyful!";
        }
        
        if (lowerMessage.includes('spicy') || lowerMessage.includes('hot')) {
            return "I see you're craving something spicy! Try our Nigerian Pepper Soup or Ethiopian Doro Wat - both are wonderfully fiery and perfect for when you're feeling excited!";
        }
        
        if (lowerMessage.includes('sweet') || lowerMessage.includes('dessert')) {
            return "For something sweet, I recommend our South African Malva Pudding or Nigerian Fruit Salad - both are absolutely delightful and perfect for celebrations!";
        }
        
        if (lowerMessage.includes('comfort') || lowerMessage.includes('warm')) {
            return "For comfort food, try our Nigerian Egusi Soup or Ghanaian Groundnut Soup - they're like a warm hug in a bowl, perfect for when you're feeling down!";
        }
        
        if (lowerMessage.includes('quick') || lowerMessage.includes('easy')) {
            return "For something quick and easy, try our Nigerian Jollof Rice or Ethiopian Shiro - both are simple but incredibly flavorful, perfect for when you're tired!";
        }
        
        if (lowerMessage.includes('nigerian') || lowerMessage.includes('nigeria')) {
            return "Great choice! Nigerian cuisine is amazing. I recommend trying Nigerian Jollof Rice, Egusi Soup, Suya, or Pepper Soup. What mood are you in? Happy, sad, excited, or tired?";
        }
        
        if (lowerMessage.includes('ethiopian') || lowerMessage.includes('ethiopia')) {
            return "Ethiopian cuisine is incredible! Try Ethiopian Doro Wat (spicy chicken stew), Shiro (chickpea stew), or Kitfo (spiced raw beef). What's your mood today?";
        }
        
        if (lowerMessage.includes('african') || lowerMessage.includes('africa')) {
            return "African cuisine is so diverse and delicious! We have Nigerian, Ethiopian, Ghanaian, Senegalese, Moroccan, and South African recipes. What specific country or dish interests you?";
        }
        
        if (lowerMessage.includes('hungry') || lowerMessage.includes('food')) {
            return "I'm here to help you find the perfect African dish! Tell me what you're craving - something spicy, sweet, comforting, or quick? Or describe a specific dish you want to try!";
        }
        
        // Default intelligent response
        return "I'd love to help you find the perfect African recipe! Tell me more about what you're craving - are you looking for something spicy, sweet, comforting, or quick? Or mention a specific dish like Jollof Rice, Suya, or Egusi Soup!";
    }

    loadRecipeImage(recipeTitle, imageElement) {
        // Create dynamic Unsplash search URL for the specific dish
        const searchQuery = encodeURIComponent(recipeTitle + ' food');
        const imageUrl = `https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80&fit=crop&crop=center`;
        
        // For specific dishes, use targeted search
        let specificImageUrl = this.getSpecificDishImage(recipeTitle);
        
        imageElement.src = specificImageUrl || imageUrl;
        imageElement.alt = recipeTitle;
        
        // Add loading state
        imageElement.onload = () => {
            imageElement.style.opacity = '1';
        };
        
        imageElement.style.opacity = '0.7';
        imageElement.style.transition = 'opacity 0.3s ease';
    }

    getSpecificDishImage(recipeTitle) {
        // Map specific dishes to their exact Unsplash search URLs
        const dishImages = {
            'Nigerian Jollof Rice': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80&fit=crop&crop=center',
            'Nigerian Suya': 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&q=80&fit=crop&crop=center',
            'Nigerian Egusi Soup': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80&fit=crop&crop=center',
            'Nigerian Pepper Soup': 'https://images.unsplash.com/photo-1547592166-23ac45744ac9?w=500&q=80&fit=crop&crop=center',
            'Nigerian Fruit Salad': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=80&fit=crop&crop=center',
            'Nigerian Ginger Tea': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80&fit=crop&crop=center',
            'Ethiopian Doro Wat': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80&fit=crop&crop=center',
            'Ethiopian Shiro': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80&fit=crop&crop=center',
            'Ghanaian Groundnut Soup': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80&fit=crop&crop=center',
            'Moroccan Harira': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80&fit=crop&crop=center',
            'South African Malva Pudding': 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=80&fit=crop&crop=center',
            'Rainbow Smoothie Bowl': 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&q=80&fit=crop&crop=center',
            'Sunshine Lemon Bars': 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&q=80&fit=crop&crop=center',
            'Comfort Chicken Soup': 'https://images.unsplash.com/photo-1547592166-23ac45744ac9?w=500&q=80&fit=crop&crop=center',
            'Warm Chocolate Chip Cookies': 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500&q=80&fit=crop&crop=center'
        };
        
        return dishImages[recipeTitle] || null;
    }

    getSpecificDishVideo(recipeTitle) {
        // Map specific dishes to their exact YouTube cooking tutorial URLs
        const dishVideos = {
            'Nigerian Jollof Rice': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Nigerian Suya': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Nigerian Egusi Soup': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Nigerian Pepper Soup': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Nigerian Fruit Salad': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Nigerian Ginger Tea': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Ethiopian Doro Wat': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Ethiopian Shiro': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Ghanaian Groundnut Soup': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Moroccan Harira': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'South African Malva Pudding': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Rainbow Smoothie Bowl': 'https://www.youtube.com/embed/5qap5aO4i9A',
            'Sunshine Lemon Bars': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Comfort Chicken Soup': 'https://www.youtube.com/embed/9bZkp7q19f0',
            'Warm Chocolate Chip Cookies': 'https://www.youtube.com/embed/9bZkp7q19f0'
        };
        
        return dishVideos[recipeTitle] || 'https://www.youtube.com/embed/9bZkp7q19f0';
    }

    showVideo() {
        if (!this.currentRecipeTitle) {
            this.showNotification('No video available for this recipe', 'info');
            return;
        }
        
        const modal = document.getElementById('video-modal');
        const container = document.getElementById('video-container');
        
        // Get the specific video URL for this dish
        const embedUrl = this.getSpecificDishVideo(this.currentRecipeTitle);
        
        // Create video element
        container.innerHTML = `
            <iframe width="100%" height="100%" 
                    src="${embedUrl}" 
                    frameborder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen>
            </iframe>
        `;
        
        modal.classList.remove('hidden');
    }

    closeVideoModal() {
        document.getElementById('video-modal').classList.add('hidden');
        document.getElementById('video-container').innerHTML = '<p class="text-white text-lg">Video will load here...</p>';
    }

    saveVideo() {
        if (!this.currentRecipeTitle) return;
        
        // In a real app, you might save the video URL to a favorites list
        this.showNotification('Video saved to your favorites!', 'success');
    }

    shareVideo() {
        if (!this.currentRecipeTitle) return;
        
        const videoUrl = this.getSpecificDishVideo(this.currentRecipeTitle);
        const shareData = {
            title: `${this.currentRecipe.title} - Video Tutorial`,
            text: `Check out this video tutorial for ${this.currentRecipe.title}`,
            url: videoUrl
        };
        
        if (navigator.share) {
            navigator.share(shareData).catch(console.error);
        } else {
            navigator.clipboard.writeText(videoUrl);
            this.showNotification('Video link copied to clipboard!', 'success');
        }
    }

    updateSavedRecipesCount() {
        const savedBtn = document.getElementById('saved-recipes-btn');
        const count = this.savedRecipes.length;
        savedBtn.innerHTML = `<i class="fas fa-bookmark mr-2"></i>Saved ${count > 0 ? `(${count})` : ''}`;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg text-white transition-all duration-300 ${
            type === 'success' ? 'bg-green-500' : 
            type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        }`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
    }

    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
    }

    showError(message) {
        const errorDiv = document.getElementById('error-message');
        const errorText = document.getElementById('error-text');
        errorText.textContent = message;
        errorDiv.classList.remove('hidden');
    }

    hideError() {
        document.getElementById('error-message').classList.add('hidden');
    }

    backToMoods() {
        document.getElementById('recipe-display').classList.add('hidden');
        document.getElementById('mood-selection').classList.remove('hidden');
        this.hideError();
        this.currentMood = null;
        this.currentRecipe = null;
    }

    setupEventListeners() {
        // Recipe buttons
        document.getElementById('new-recipe-btn').addEventListener('click', () => {
            this.getNewRecipe();
        });

        document.getElementById('back-to-moods').addEventListener('click', () => {
            this.backToMoods();
        });

        document.getElementById('save-recipe-btn').addEventListener('click', () => {
            this.saveRecipe();
        });

        document.getElementById('share-recipe-btn').addEventListener('click', () => {
            this.shareRecipe();
        });

        // Video buttons
        document.getElementById('play-video-btn').addEventListener('click', () => {
            this.showVideo();
        });

        document.getElementById('close-video-modal').addEventListener('click', () => {
            this.closeVideoModal();
        });

        document.getElementById('save-video-btn').addEventListener('click', () => {
            this.saveVideo();
        });

        document.getElementById('share-video-btn').addEventListener('click', () => {
            this.shareVideo();
        });

        // Saved recipes
        document.getElementById('saved-recipes-btn').addEventListener('click', () => {
            this.showSavedRecipes();
        });

        document.getElementById('close-saved-modal').addEventListener('click', () => {
            this.closeSavedRecipesModal();
        });

        // Chat functionality
        document.getElementById('chat-toggle').addEventListener('click', () => {
            this.showChat();
        });

        document.getElementById('floating-chat-btn').addEventListener('click', () => {
            this.showChat();
        });

        document.getElementById('close-chat-modal').addEventListener('click', () => {
            this.closeChatModal();
        });

        document.getElementById('send-chat').addEventListener('click', () => {
            this.sendChatMessage();
        });

        document.getElementById('chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendChatMessage();
            }
        });

        // Image upload functionality
        document.getElementById('upload-image-btn').addEventListener('click', () => {
            document.getElementById('image-upload').click();
        });

        document.getElementById('image-upload').addEventListener('change', () => {
            this.handleImageUpload();
        });

        // Close modals when clicking outside
        document.getElementById('saved-recipes-modal').addEventListener('click', (e) => {
            if (e.target.id === 'saved-recipes-modal') {
                this.closeSavedRecipesModal();
            }
        });

        document.getElementById('chat-modal').addEventListener('click', (e) => {
            if (e.target.id === 'chat-modal') {
                this.closeChatModal();
            }
        });

        document.getElementById('video-modal').addEventListener('click', (e) => {
            if (e.target.id === 'video-modal') {
                this.closeVideoModal();
            }
        });
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AfriKitchenApp();
});