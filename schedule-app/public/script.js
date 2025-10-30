class ScheduleManager {
    constructor() {
        this.currentView = 'dashboard';
        this.currentDate = new Date();
        this.tasks = [];
        this.scheduleBlocks = [];
        this.categories = [];
        this.productivityData = [];
        this.productivityChart = null;
        this.currentUser = null;
        this.authToken = null;
        this.alertsCheckInterval = null;
        this.integrityScore = 0;
        this.alertCheckInterval = null;
        this.currentConflictData = null;
        this.activeTimer = null;
        this.timerInterval = null;
        this.notifications = [];
        this.notificationCheckInterval = null;
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadCategories();
        this.showLoginModal();
        this.requestNotificationPermission();
    }

    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    showLoginModal() {
        document.getElementById('login-modal').classList.remove('hidden');
        document.getElementById('main-nav').style.display = 'none';
        document.querySelector('.container').style.display = 'none';
    }

    hideLoginModal() {
        document.getElementById('login-modal').classList.add('hidden');
        document.getElementById('main-nav').style.display = 'flex';
        document.querySelector('.container').style.display = 'block';
    }

    setupEventListeners() {
        // Auth event listeners
        document.getElementById('tab-login').addEventListener('click', () => this.switchTab('login'));
        document.getElementById('tab-signup').addEventListener('click', () => this.switchTab('signup'));
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('signup-form').addEventListener('submit', (e) => this.handleSignup(e));
        document.getElementById('demo-login').addEventListener('click', () => this.handleDemoLogin());

        // Navigation buttons
        document.getElementById('dashboard-btn').addEventListener('click', () => this.showView('dashboard'));
        document.getElementById('calendar-btn').addEventListener('click', () => this.showView('calendar'));
        document.getElementById('tasks-btn').addEventListener('click', () => this.showView('tasks'));
        document.getElementById('add-task-btn').addEventListener('click', () => this.showAddTaskModal());
        document.getElementById('logout-btn').addEventListener('click', () => this.handleLogout());

        // Calendar navigation
        document.getElementById('prev-day').addEventListener('click', () => this.navigateDate(-1));
        document.getElementById('next-day').addEventListener('click', () => this.navigateDate(1));
        document.getElementById('today-btn').addEventListener('click', () => this.goToToday());

        // Task filters
        document.getElementById('filter-all').addEventListener('click', () => this.filterTasks('all'));
        document.getElementById('filter-pending').addEventListener('click', () => this.filterTasks('pending'));
        document.getElementById('filter-completed').addEventListener('click', () => this.filterTasks('completed'));

        // Quick actions
        document.getElementById('quick-focus').addEventListener('click', () => this.startFocusSession());
        document.getElementById('quick-break').addEventListener('click', () => this.startBreak());
        document.getElementById('quick-review').addEventListener('click', () => this.reviewSchedule());

        // Modal controls
        document.getElementById('close-add-modal')?.addEventListener('click', () => this.hideAddTaskModal());
        document.getElementById('close-details-modal')?.addEventListener('click', () => this.hideTaskDetailsModal());
        document.getElementById('cancel-add-task')?.addEventListener('click', () => this.hideAddTaskModal());
        document.getElementById('close-edit-modal')?.addEventListener('click', () => this.hideEditTaskModal());
        document.getElementById('cancel-edit-task')?.addEventListener('click', () => this.hideEditTaskModal());
        document.getElementById('timer-banner-stop')?.addEventListener('click', () => this.stopTimer());

        // Form submission
        document.getElementById('add-task-form')?.addEventListener('submit', (e) => this.handleAddTask(e));
        document.getElementById('edit-task-form')?.addEventListener('submit', (e) => this.handleEditTask(e));
        document.getElementById('category-filter')?.addEventListener('change', () => this.filterAllTasks());
        document.getElementById('priority-filter')?.addEventListener('change', () => this.filterAllTasks());

        // Conflict resolution modal
        document.getElementById('resolve-swap')?.addEventListener('click', () => this.handleConflictResolution('swap'));
        document.getElementById('resolve-delete')?.addEventListener('click', () => this.handleConflictResolution('delete'));
        document.getElementById('resolve-cancel')?.addEventListener('click', () => this.hideConflictModal());

        // Notification bell
        document.getElementById('notification-bell')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleNotificationDropdown();
        });

        // Close notification dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const dropdown = document.getElementById('notification-dropdown');
            const bell = document.getElementById('notification-bell');
            if (dropdown && bell && !dropdown.contains(e.target) && !bell.contains(e.target)) {
                dropdown.classList.add('hidden');
            }
        });
    }

    toggleNotificationDropdown() {
        const dropdown = document.getElementById('notification-dropdown');
        if (dropdown) {
            dropdown.classList.toggle('hidden');
            if (!dropdown.classList.contains('hidden')) {
                this.renderNotifications();
            }
        }
    }

    renderNotifications() {
        const list = document.getElementById('notification-list');
        if (!list) return;

        if (this.notifications.length === 0) {
            list.innerHTML = '<div class="p-4 text-center text-gray-500">No notifications</div>';
            return;
        }

        list.innerHTML = this.notifications.map((notif, index) => `
            <div class="notification-item p-4 ${notif.unread ? 'notification-unread' : ''}" onclick="scheduleManager.handleNotificationClick(${index})">
                <div class="flex items-start space-x-3">
                    <div class="flex-shrink-0">
                        <div class="w-10 h-10 rounded-full flex items-center justify-center ${notif.type === 'critical' ? 'bg-red-100' : 'bg-blue-100'}">
                            <i class="fas ${notif.type === 'critical' ? 'fa-exclamation-triangle text-red-600' : 'fa-info-circle text-blue-600'}"></i>
                        </div>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-medium text-gray-900">${notif.title}</p>
                        <p class="text-sm text-gray-500 mt-1">${notif.message}</p>
                        <p class="text-xs text-gray-400 mt-1">${this.formatDateTime(notif.timestamp)}</p>
                    </div>
                </div>
            </div>
        `).join('');
    }

    handleLogout() {
        this.authToken = null;
        this.currentUser = null;
        if (this.alertCheckInterval) {
            clearInterval(this.alertCheckInterval);
        }
        this.showLoginModal();
        this.showSuccess('Logged out successfully');
    }

    switchTab(tab) {
        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');
        const loginTab = document.getElementById('tab-login');
        const signupTab = document.getElementById('tab-signup');

        if (tab === 'login') {
            loginForm.classList.remove('hidden');
            signupForm.classList.add('hidden');
            loginTab.className = 'flex-1 pb-2 text-blue-500 font-semibold border-b-2 border-blue-500';
            signupTab.className = 'flex-1 pb-2 text-gray-400';
        } else {
            loginForm.classList.add('hidden');
            signupForm.classList.remove('hidden');
            loginTab.className = 'flex-1 pb-2 text-gray-400';
            signupTab.className = 'flex-1 pb-2 text-blue-500 font-semibold border-b-2 border-blue-500';
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();
            
            if (response.ok) {
                this.authToken = data.token;
                this.currentUser = data.user;
                this.showSuccess(`Welcome, ${data.user.username}!`);
                this.hideLoginModal();
                await this.loadDashboardData();
                this.startAlertsChecker();
                this.updateCurrentDate();
                document.getElementById('user-greeting').textContent = `Hi, ${data.user.username}!`;
            } else {
                this.showError(data.error || 'Login failed');
            }
        } catch (error) {
            this.showError('Login failed. Please try again.');
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        const username = document.getElementById('signup-username').value;
        const password = document.getElementById('signup-password').value;
        const email = document.getElementById('signup-email').value;

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, email })
            });

            const data = await response.json();
            
            if (response.ok) {
                this.authToken = data.token;
                this.currentUser = data.user;
                this.showSuccess('Account created successfully!');
                this.hideLoginModal();
                await this.loadDashboardData();
                this.startAlertsChecker();
                this.updateCurrentDate();
                document.getElementById('user-greeting').textContent = `Hi, ${data.user.username}!`;
            } else {
                this.showError(data.error || 'Signup failed');
            }
        } catch (error) {
            this.showError('Signup failed. Please try again.');
        }
    }

    async handleDemoLogin() {
        document.getElementById('login-username').value = 'Demo User';
        document.getElementById('login-password').value = 'demo123';
        
        const e = { preventDefault: () => {} };
        await this.handleLogin(e);
    }

    startNotificationChecker() {
        // Check every minute for upcoming tasks
        this.notificationCheckInterval = setInterval(() => {
            this.checkUpcomingTasks();
        }, 60000);
        
        // Initial check
        this.checkUpcomingTasks();
    }

    checkUpcomingTasks() {
        const now = new Date();
        
        this.tasks.forEach(task => {
            if (!task.due_date || task.status === 'completed' || task.status === 'cancelled') return;
            
            const taskTime = new Date(task.due_date);
            const timeDiff = taskTime.getTime() - now.getTime();
            const minutesDiff = timeDiff / 60000;
            
            // Check if task is starting in 15 minutes
            if (minutesDiff > 13 && minutesDiff < 17 && !this.notifications.some(n => n.taskId === task.id && n.type === 'upcoming')) {
                this.addNotification({
                    taskId: task.id,
                    title: `Task Starting Soon: ${task.title}`,
                    message: `Your task "${task.title}" will start in 15 minutes!`,
                    type: 'upcoming',
                    timestamp: new Date(),
                    unread: true
                });
            }
            
            // Check if task hasn't started but should have
            if (minutesDiff < -10 && task.status === 'pending') {
                this.addNotification({
                    taskId: task.id,
                    title: `⚠️ Task Not Started: ${task.title}`,
                    message: `Your task "${task.title}" was due to start but hasn't been started yet!`,
                    type: 'critical',
                    timestamp: new Date(),
                    unread: true
                });
            }
            
            // Check if task is ending soon
            const taskEnd = new Date(taskTime.getTime() + (task.estimated_duration || 30) * 60000);
            const endDiff = (taskEnd.getTime() - now.getTime()) / 60000;
            
            if (endDiff > 4 && endDiff < 6) {
                this.addNotification({
                    taskId: task.id,
                    title: `⏰ Task Ending Soon: ${task.title}`,
                    message: `Your task "${task.title}" will end in 5 minutes!`,
                    type: 'upcoming',
                    timestamp: new Date(),
                    unread: true
                });
            }
        });
    }

    addNotification(notification) {
        this.notifications.unshift(notification);
        
        // Limit to 50 notifications
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }
        
        // Update badge
        this.updateNotificationBadge();
        
        // Play sound
        this.playNotificationSound();
        
        // Animate bell
        this.animateBell();
        
        // Send browser notification
        this.sendBrowserNotification(notification);
    }

    updateNotificationBadge() {
        const badge = document.getElementById('notification-badge');
        const unreadCount = this.notifications.filter(n => n.unread).length;
        
        if (badge) {
            if (unreadCount > 0) {
                badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }
    }

    playNotificationSound() {
        const audio = document.getElementById('notification-sound');
        if (audio) {
            audio.volume = 0.3;
            audio.play().catch(() => {}); // Ignore autoplay restrictions
        }
    }

    animateBell() {
        const bell = document.getElementById('notification-bell');
        if (bell) {
            bell.classList.add('bell-animate');
            setTimeout(() => bell.classList.remove('bell-animate'), 500);
        }
    }

    sendBrowserNotification(notification) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(notification.title, {
                body: notification.message,
                icon: '/favicon.ico',
                tag: notification.taskId
            });
        }
    }

    handleNotificationClick(index) {
        const notification = this.notifications[index];
        
        // Mark as read
        notification.unread = false;
        
        // Update badge
        this.updateNotificationBadge();
        
        // Navigate to task if it exists
        if (notification.taskId && this.tasks.find(t => t.id === notification.taskId)) {
            this.showTaskDetails(notification.taskId);
        }
        
        // Re-render notifications
        this.renderNotifications();
    }

    startAlertsChecker() {
        // Check for time-based alerts every minute
        this.alertCheckInterval = setInterval(() => {
            this.checkTimeBasedAlerts();
        }, 60000); // Check every minute
        
        // Initial check
        this.checkTimeBasedAlerts();
    }

    async checkTimeBasedAlerts() {
        if (!this.authToken) return;

        try {
            const response = await fetch('/api/alerts', {
                headers: { 'Authorization': `Bearer ${this.authToken}` }
            });

            const alerts = await response.json();
            
            alerts.forEach(alert => {
                this.displayTimeAlert(alert);
            });
        } catch (error) {
            console.error('Error checking alerts:', error);
        }
    }

    displayTimeAlert(alert) {
        // Create a persistent alert if it's a critical task
        if (alert.priority === 5) {
            const alertDiv = document.createElement('div');
            alertDiv.id = `alert-${alert.id}`;
            alertDiv.className = 'fixed top-20 left-1/2 transform -translate-x-1/2 z-50 alert-critical alert-pulse rounded-xl shadow-2xl p-4 max-w-md';
            alertDiv.innerHTML = `
                <div class="flex items-center space-x-4">
                    <div class="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                        <i class="fas fa-exclamation-triangle text-red-600 text-xl"></i>
                    </div>
                    <div class="flex-1 text-white">
                        <h3 class="font-bold text-lg">Critical Task Alert!</h3>
                        <p class="text-sm">"${alert.title}" was due 15 minutes ago and is still incomplete!</p>
                    </div>
                    <button onclick="scheduleManager.dismissAlert(${alert.id}, '${alert.task_id}')" 
                            class="text-white hover:text-red-200">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
            `;
            document.body.appendChild(alertDiv);
        }
    }

    async dismissAlert(alertId, taskId) {
        try {
            await fetch(`/api/alerts/${alertId}/dismiss`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${this.authToken}` }
            });
            
            document.getElementById(`alert-${alertId}`)?.remove();
        } catch (error) {
            console.error('Error dismissing alert:', error);
        }
    }

    getAuthHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.authToken}`
        };
    }

    async loadCategories() {
        try {
            const response = await fetch('/api/categories');
            this.categories = await response.json();
            this.populateCategorySelects();
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }

    populateCategorySelects() {
        const selects = ['task-category', 'category-filter'].filter(id => document.getElementById(id));
        selects.forEach(selectId => {
            const select = document.getElementById(selectId);
            while (select.children.length > 1) {
                select.removeChild(select.lastChild);
            }
            
            this.categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.name.toLowerCase();
                option.textContent = category.name;
                select.appendChild(option);
            });
        });
    }

    async loadDashboardData() {
        if (!this.authToken) return;
        
        this.showLoading(true);
        try {
            const response = await fetch('/api/dashboard', {
                headers: this.getAuthHeaders()
            });
            const data = await response.json();
            
            this.tasks = data.todayTasks;
            this.scheduleBlocks = data.todayBlocks;
            this.productivityData = data.productivityData;
            this.integrityScore = data.summary.scheduleIntegrityScore;
            
            this.updateDashboard(data.summary);
            this.renderTodayTasks();
            this.renderUpcomingTasks(data.summary.upcomingTasks);
            this.renderProductivityChart();
            this.renderIntegrityScoreCard();
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showError('Failed to load dashboard data');
        } finally {
            this.showLoading(false);
        }
    }

    updateDashboard(summary) {
        const totalTasksEl = document.getElementById('total-tasks');
        const completedTasksEl = document.getElementById('completed-tasks');
        const focusTimeEl = document.getElementById('focus-time');
        const productivityScoreEl = document.getElementById('productivity-score');
        const criticalTasksEl = document.getElementById('critical-tasks-count');
        const criticalCompletedEl = document.getElementById('critical-completed');
        const criticalStatusEl = document.getElementById('critical-tasks-status');

        if (totalTasksEl) totalTasksEl.textContent = summary.totalTasks;
        if (completedTasksEl) completedTasksEl.textContent = summary.completedTasks;
        if (focusTimeEl) focusTimeEl.textContent = `${Math.round(summary.totalFocusTime / 60)}h`;
        if (productivityScoreEl) productivityScoreEl.textContent = `${Math.round(summary.completionRate)}%`;
        if (criticalTasksEl) criticalTasksEl.textContent = summary.criticalTasksTotal || 0;
        if (criticalCompletedEl) criticalCompletedEl.textContent = summary.criticalTasksCompleted || 0;
        if (criticalStatusEl) {
            const criticalCompletion = summary.criticalTasksTotal > 0 
                ? Math.round((summary.criticalTasksCompleted / summary.criticalTasksTotal) * 100) 
                : 0;
            criticalStatusEl.textContent = `${criticalCompletion}% critical tasks completed`;
        }
    }

    renderIntegrityScoreCard() {
        const scoreEl = document.getElementById('integrity-score-value');
        const suggestionEl = document.getElementById('integrity-suggestion');
        
        if (scoreEl) scoreEl.textContent = `${this.integrityScore}%`;
        if (suggestionEl) {
            suggestionEl.textContent = this.integrityScore < 70 
                ? '⚠️ Try reducing low-priority tasks to improve your Schedule Integrity Score' 
                : '✅ Great job maintaining your schedule integrity!';
        }
    }

    renderTodayTasks() {
        const container = document.getElementById('today-tasks-list');
        if (!container) return;
        
        container.innerHTML = '';

        if (this.tasks.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">No tasks for today. Great job!</p>';
            return;
        }

        this.tasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            container.appendChild(taskElement);
        });
    }

    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = `task-card glass-effect rounded-lg p-4 priority-${this.getPriorityClass(task.priority)}`;
        
        const statusClass = `status-${task.status}`;
        const categoryClass = `category-${task.category}`;
        
        div.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex-1">
                    <div class="flex items-center space-x-3">
                        <input type="checkbox" ${task.status === 'completed' ? 'checked' : ''} 
                               onchange="scheduleManager.toggleTaskStatus(${task.id}, this.checked)"
                               class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500">
                        <h3 class="font-medium text-gray-800 ${task.status === 'completed' ? 'line-through' : ''}">${task.title}</h3>
                        <span class="px-2 py-1 text-xs rounded-full ${categoryClass} text-white">${task.category}</span>
                        ${task.priority === 5 ? '<span class="px-2 py-1 text-xs rounded-full bg-red-600 text-white font-bold">CRITICAL</span>' : ''}
                    </div>
                    ${task.description ? `<p class="text-sm text-gray-600 mt-1">${task.description}</p>` : ''}
                    <div class="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                        <span><i class="fas fa-clock mr-1"></i>${task.estimated_duration}min</span>
                        <span><i class="fas fa-exclamation-circle mr-1"></i>Priority ${task.priority}</span>
                        ${task.due_date ? `<span><i class="fas fa-calendar mr-1"></i>${this.formatDateTime(task.due_date)}</span>` : ''}
                    </div>
                </div>
                <div class="flex items-center space-x-2">
                    <button onclick="scheduleManager.showTaskDetails(${task.id})" 
                            class="text-blue-500 hover:text-blue-700 transition-colors">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="scheduleManager.editTask(${task.id})" 
                            class="text-green-500 hover:text-green-700 transition-colors">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="scheduleManager.deleteTask(${task.id})" 
                            class="text-red-500 hover:text-red-700 transition-colors">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        
        return div;
    }

    renderUpcomingTasks(upcomingTasks) {
        const container = document.getElementById('upcoming-tasks');
        if (!container) return;
        
        container.innerHTML = '';

        if (!upcomingTasks || upcomingTasks.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-4">No upcoming tasks</p>';
            return;
        }

        upcomingTasks.forEach(task => {
            const div = document.createElement('div');
            div.className = 'glass-effect rounded-lg p-3';
            div.innerHTML = `
                <div class="flex items-center justify-between">
                    <div>
                        <h4 class="font-medium text-gray-800">${task.title}</h4>
                        <p class="text-xs text-gray-500">${this.formatDateTime(task.due_date)}</p>
                    </div>
                    <span class="px-2 py-1 text-xs rounded-full category-${task.category} text-white">${task.category}</span>
                </div>
            `;
            container.appendChild(div);
        });
    }

    renderProductivityChart() {
        const canvas = document.getElementById('productivityChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        if (this.productivityChart) {
            this.productivityChart.destroy();
        }

        // Generate sample data if no real data exists
        let chartData = this.productivityData;
        if (!chartData || chartData.length === 0) {
            const today = new Date();
            chartData = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                chartData.push({
                    date: date.toISOString().split('T')[0],
                    tasks_completed: Math.floor(Math.random() * 8) + 2,
                    total_tasks: Math.floor(Math.random() * 5) + 8,
                    focus_time_minutes: Math.floor(Math.random() * 120) + 60
                });
            }
        }

        const labels = chartData.map(item => this.formatDate(item.date));
        const completionRates = chartData.map(item => 
            item.total_tasks > 0 ? (item.tasks_completed / item.total_tasks) * 100 : 0
        );
        const focusTimes = chartData.map(item => item.focus_time_minutes || 0);

        const last7Labels = labels.length > 7 ? labels.slice(-7) : labels;
        const last7Rates = completionRates.length > 7 ? completionRates.slice(-7) : completionRates;
        const last7Times = focusTimes.length > 7 ? focusTimes.slice(-7) : focusTimes;

        this.productivityChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last7Labels,
                datasets: [{
                    label: 'Completion Rate (%)',
                    data: last7Rates,
                    borderColor: '#3B82F6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    yAxisID: 'y'
                }, {
                    label: 'Focus Time (min)',
                    data: last7Times,
                    borderColor: '#10B981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: false,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                aspectRatio: 3,
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            stepSize: 25
                        },
                        title: {
                            display: true,
                            text: 'Completion Rate (%)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        beginAtZero: true,
                        ticks: {
                            stepSize: 30
                        },
                        title: {
                            display: true,
                            text: 'Focus Time (min)'
                        },
                        grid: {
                            drawOnChartArea: false
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        enabled: true,
                        mode: 'index',
                        intersect: false
                    }
                }
            }
        });
    }

    async showView(viewName) {
        const views = ['dashboard-view', 'calendar-view', 'tasks-view'];
        views.forEach(view => {
            const el = document.getElementById(view);
            if (el) el.classList.add('hidden');
        });

        const selectedView = document.getElementById(`${viewName}-view`);
        if (selectedView) selectedView.classList.remove('hidden');
        
        this.currentView = viewName;

        if (viewName === 'calendar') {
            await this.loadCalendarData();
        } else if (viewName === 'tasks') {
            await this.loadAllTasks();
        }
    }

    async loadCalendarData() {
        if (!this.authToken) return;
        
        this.showLoading(true);
        try {
            const dateStr = this.formatDate(this.currentDate);
            const response = await fetch(`/api/schedule-blocks?date=${dateStr}`, {
                headers: this.getAuthHeaders()
            });
            this.scheduleBlocks = await response.json();
            this.renderCalendar();
        } catch (error) {
            console.error('Error loading calendar data:', error);
            this.showError('Failed to load calendar data');
        } finally {
            this.showLoading(false);
        }
    }

    renderCalendar() {
        const container = document.getElementById('calendar-container');
        if (!container) return;
        
        container.innerHTML = '';

        const hours = Array.from({ length: 24 }, (_, i) => i);
        
        hours.forEach(hour => {
            const hourDiv = document.createElement('div');
            hourDiv.className = 'calendar-hour';
            hourDiv.innerHTML = `<div class="hour-label">${hour.toString().padStart(2, '0')}:00</div>`;
            container.appendChild(hourDiv);
        });

        this.scheduleBlocks.forEach(block => {
            this.addScheduleBlockToCalendar(block, container);
        });
    }

    addScheduleBlockToCalendar(block, container) {
        const startHour = parseInt(block.start_time.split(':')[0]);
        const startMinute = parseInt(block.start_time.split(':')[1]);
        const endHour = parseInt(block.end_time.split(':')[0]);
        const endMinute = parseInt(block.end_time.split(':')[1]);

        const startPosition = startHour * 60 + startMinute;
        const endPosition = endHour * 60 + endMinute;
        const duration = endPosition - startPosition;

        const blockDiv = document.createElement('div');
        blockDiv.className = 'schedule-block';
        blockDiv.style.top = `${(startPosition / 60) * 60}px`;
        blockDiv.style.height = `${(duration / 60) * 60}px`;
        blockDiv.style.backgroundColor = block.color;
        blockDiv.innerHTML = `
            <div class="font-medium">${block.title}</div>
            ${block.description ? `<div class="text-xs opacity-90">${block.description}</div>` : ''}
        `;

        const hourDiv = container.children[startHour];
        if (hourDiv) {
            hourDiv.appendChild(blockDiv);
        }
    }

    async loadAllTasks() {
        if (!this.authToken) return;
        
        this.showLoading(true);
        try {
            const response = await fetch('/api/tasks', {
                headers: this.getAuthHeaders()
            });
            this.tasks = await response.json();
            this.renderAllTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            this.showError('Failed to load tasks');
        } finally {
            this.showLoading(false);
        }
    }

    renderAllTasks() {
        const container = document.getElementById('all-tasks-list');
        if (!container) return;
        
        container.innerHTML = '';

        if (this.tasks.length === 0) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8">No tasks found</p>';
            return;
        }

        this.tasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            container.appendChild(taskElement);
        });
    }

    filterTasks(status) {
        const buttons = ['filter-all', 'filter-pending', 'filter-completed'];
        buttons.forEach(btn => {
            const button = document.getElementById(btn);
            if (button) {
                if (btn === `filter-${status}`) {
                    button.className = 'px-3 py-1 bg-blue-500 text-white rounded-full text-sm';
                } else {
                    button.className = 'px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-sm';
                }
            }
        });

        const container = document.getElementById('today-tasks-list');
        if (!container) return;
        
        const tasks = container.querySelectorAll('.task-card');
        
        tasks.forEach(task => {
            const checkbox = task.querySelector('input[type="checkbox"]');
            const isCompleted = checkbox?.checked;
            
            if (status === 'all' || 
                (status === 'pending' && !isCompleted) || 
                (status === 'completed' && isCompleted)) {
                task.style.display = 'block';
            } else {
                task.style.display = 'none';
            }
        });
    }

    filterAllTasks() {
        const categoryFilter = document.getElementById('category-filter')?.value;
        const priorityFilter = document.getElementById('priority-filter')?.value;
        
        const container = document.getElementById('all-tasks-list');
        if (!container) return;
        
        const tasks = container.querySelectorAll('.task-card');
        
        tasks.forEach(task => {
            const taskId = parseInt(task.getAttribute('data-task-id') || '0');
            const taskData = this.tasks.find(t => t.id === taskId);
            if (!taskData) return;
            
            const matchesCategory = !categoryFilter || taskData.category.toLowerCase() === categoryFilter;
            const matchesPriority = !priorityFilter || taskData.priority.toString() === priorityFilter;
            
            if (matchesCategory && matchesPriority) {
                task.style.display = 'block';
            } else {
                task.style.display = 'none';
            }
        });
    }

    showAddTaskModal() {
        const modal = document.getElementById('add-task-modal');
        if (modal) modal.classList.remove('hidden');
        const now = new Date();
        now.setHours(now.getHours() + 1);
        const dueDateInput = document.getElementById('task-due-date');
        if (dueDateInput) {
            dueDateInput.value = now.toISOString().slice(0, 16);
        }
    }

    hideAddTaskModal() {
        const modal = document.getElementById('add-task-modal');
        if (modal) modal.classList.add('hidden');
        const form = document.getElementById('add-task-form');
        if (form) form.reset();
    }

    async handleAddTask(e) {
        e.preventDefault();
        
        if (!this.authToken) {
            this.showError('Please log in first');
            return;
        }

        const formData = {
            title: document.getElementById('task-title').value,
            description: document.getElementById('task-description').value,
            priority: parseInt(document.getElementById('task-priority').value),
            category: document.getElementById('task-category').value,
            estimated_duration: parseInt(document.getElementById('task-duration').value),
            due_date: document.getElementById('task-due-date').value,
            start_time: document.getElementById('task-start-time').value,
            end_time: document.getElementById('task-end-time').value
        };

        try {
            const response = await fetch('/api/tasks', {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok) {
            // Check for conflicts
            if (data.hasConflicts && data.conflicts.length > 0) {
                this.showConflictModal(data.conflicts, data.id);
            } else {
                this.hideAddTaskModal();
                await this.loadDashboardData();
                this.showSuccess('Task added successfully!');
            }
            } else {
                this.showError(data.error || 'Failed to add task');
            }
        } catch (error) {
            console.error('Error adding task:', error);
            this.showError('Failed to add task');
        }
    }

    showConflictModal(conflicts, taskId) {
        this.currentConflictData = { conflicts, taskId };
        
        const detailsEl = document.getElementById('conflict-details');
        if (detailsEl) {
            detailsEl.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                    <h4 class="font-semibold text-red-800 mb-2">Conflicting Tasks:</h4>
                    <ul class="space-y-2">
                        ${conflicts.map(task => `
                            <li class="flex items-center space-x-2">
                                <span class="px-2 py-1 bg-red-100 text-red-800 rounded text-sm">${task.title}</span>
                                <span class="text-sm text-gray-600">Priority ${task.priority}</span>
                                <span class="text-sm text-gray-600">${this.formatDateTime(task.due_date)}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
                <p class="text-gray-700">
                    <strong>Swap Priorities:</strong> Demote conflicting tasks and suggest rescheduling<br>
                    <strong>Delete Tasks:</strong> Remove conflicting tasks completely
                </p>
            `;
        }
        
        const modal = document.getElementById('conflict-modal');
        if (modal) modal.classList.remove('hidden');
    }

    hideConflictModal() {
        const modal = document.getElementById('conflict-modal');
        if (modal) modal.classList.add('hidden');
        this.currentConflictData = null;
    }

    async handleConflictResolution(resolution) {
        if (!this.currentConflictData) return;
        
        const { conflicts, taskId } = this.currentConflictData;
        await this.resolveConflict(taskId, conflicts.map(t => t.id), resolution);
        this.hideConflictModal();
    }

    async resolveConflict(taskId, conflictIds, resolution) {
        try {
            const response = await fetch('/api/tasks/resolve-conflict', {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    taskId,
                    conflictingTaskIds: conflictIds,
                    resolution
                })
            });

            if (response.ok) {
                this.hideAddTaskModal();
                await this.loadDashboardData();
                this.showSuccess(`Conflict resolved by ${resolution === 'swap' ? 'swapping priorities' : 'deleting conflicting tasks'}`);
            }
        } catch (error) {
            console.error('Error resolving conflict:', error);
        }
    }

    async toggleTaskStatus(taskId, completed) {
        const status = completed ? 'completed' : 'pending';
        
        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                method: 'PUT',
                headers: this.getAuthHeaders(),
                body: JSON.stringify({ status })
            });

            if (response.ok) {
                await this.loadDashboardData();
                this.showSuccess(`Task ${completed ? 'completed' : 'reopened'}!`);
            }
        } catch (error) {
            console.error('Error updating task:', error);
        }
    }

    async showTaskDetails(taskId) {
        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                headers: this.getAuthHeaders()
            });
            const task = await response.json();
            
            this.hideTaskDetailsModal();
        } catch (error) {
            this.showError('Failed to load task details');
        }
    }

    hideTaskDetailsModal() {
        const modal = document.getElementById('task-details-modal');
        if (modal) modal.classList.add('hidden');
    }

    async deleteTask(taskId) {
        if (!confirm('Are you sure you want to delete this task?')) {
            return;
        }

        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders()
            });

            if (response.ok) {
                await this.loadDashboardData();
                this.showSuccess('Task deleted successfully!');
            }
        } catch (error) {
            console.error('Error deleting task:', error);
        }
    }

    async editTask(taskId) {
        if (!this.authToken) return;
        
        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                headers: this.getAuthHeaders()
            });
            
            if (!response.ok) {
                this.showError('Failed to load task');
                return;
            }
            
            const task = await response.json();
            
            // Populate form
            document.getElementById('edit-task-title').value = task.title;
            document.getElementById('edit-task-description').value = task.description || '';
            document.getElementById('edit-task-priority').value = task.priority;
            document.getElementById('edit-task-duration').value = task.estimated_duration || 30;
            
            if (task.due_date) {
                const dueDate = new Date(task.due_date);
                document.getElementById('edit-task-due-date').value = dueDate.toISOString().slice(0, 16);
            }
            
            // Populate category dropdown
            const categorySelect = document.getElementById('edit-task-category');
            this.categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.name.toLowerCase();
                option.textContent = category.name;
                if (task.category === category.name.toLowerCase()) {
                    option.selected = true;
                }
                categorySelect.appendChild(option);
            });
            
            // Store task ID
            document.getElementById('edit-task-form').dataset.taskId = taskId;
            
            // Show modal
            document.getElementById('edit-task-modal').classList.remove('hidden');
            
        } catch (error) {
            console.error('Error loading task:', error);
            this.showError('Failed to load task details');
        }
    }

    async handleEditTask(e) {
        e.preventDefault();
        
        if (!this.authToken) return;
        
        const taskId = document.getElementById('edit-task-form').dataset.taskId;
        const formData = {
            title: document.getElementById('edit-task-title').value,
            description: document.getElementById('edit-task-description').value,
            priority: parseInt(document.getElementById('edit-task-priority').value),
            category: document.getElementById('edit-task-category').value,
            estimated_duration: parseInt(document.getElementById('edit-task-duration').value),
            due_date: document.getElementById('edit-task-due-date').value
        };

        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                method: 'PUT',
                headers: this.getAuthHeaders(),
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.hideEditTaskModal();
                await this.loadDashboardData();
                this.showSuccess('Task updated successfully!');
            } else {
                const error = await response.json();
                this.showError(error.error || 'Failed to update task');
            }
        } catch (error) {
            console.error('Error updating task:', error);
            this.showError('Failed to update task');
        }
    }

    hideEditTaskModal() {
        document.getElementById('edit-task-modal').classList.add('hidden');
        const form = document.getElementById('edit-task-form');
        if (form) {
            form.reset();
            delete form.dataset.taskId;
        }
    }

    navigateDate(direction) {
        this.currentDate.setDate(this.currentDate.getDate() + direction);
        this.updateCurrentDate();
        if (this.currentView === 'calendar') {
            this.loadCalendarData();
        }
    }

    goToToday() {
        this.currentDate = new Date();
        this.updateCurrentDate();
        if (this.currentView === 'calendar') {
            this.loadCalendarData();
        }
    }

    updateCurrentDate() {
        const dateEl = document.getElementById('current-date');
        if (dateEl) dateEl.textContent = this.formatDate(this.currentDate);
    }

    startFocusSession() {
        this.startTimer('Focus Session', 25); // 25 minutes Pomodoro
    }

    startBreak() {
        this.startTimer('Break Time', 5); // 5 minutes break
    }

    reviewSchedule() {
        this.showView('calendar');
    }

    startTimer(type, minutes) {
        // Clear any existing timer
        this.stopTimer();
        
        let seconds = minutes * 60;
        const endTime = Date.now() + (seconds * 1000);
        
        // Create or update timer modal
        let timerModal = document.getElementById('timer-modal');
        if (!timerModal) {
            this.createTimerModal();
            timerModal = document.getElementById('timer-modal');
        }
        
        // Update timer display
        const timerDisplay = document.getElementById('timer-display');
        const timerType = document.getElementById('timer-type');
        
        timerType.textContent = type;
        timerModal.classList.remove('hidden');
        
        // Start countdown
        this.activeTimer = {
            type: type,
            endTime: endTime,
            totalSeconds: seconds
        };
        
        // Show banner timer
        const banner = document.getElementById('active-timer-banner');
        const bannerType = document.getElementById('timer-banner-type');
        if (banner && bannerType) {
            banner.classList.remove('hidden');
            bannerType.textContent = type;
        }
        
        this.timerInterval = setInterval(() => {
            const now = Date.now();
            const remaining = endTime - now;
            const timeString = `${Math.floor(remaining / 60000).toString().padStart(2, '0')}:${Math.floor((remaining % 60000) / 1000).toString().padStart(2, '0')}`;
            
            if (remaining <= 0) {
                this.stopTimer();
                this.showTimerCompleteModal(type);
                this.showSuccess(`${type} completed!`);
                return;
            }
            
            const mins = Math.floor(remaining / 60000);
            const secs = Math.floor((remaining % 60000) / 1000);
            
            // Update modal timer
            if (timerDisplay) {
                timerDisplay.textContent = timeString;
            }
            
            // Update banner timer (always visible while navigating)
            const bannerTime = document.getElementById('timer-banner-time');
            if (bannerTime) {
                bannerTime.textContent = timeString;
            }
            
            // Update progress bar
            const progress = ((seconds * 1000 - remaining) / (seconds * 1000)) * 100;
            const progressBar = document.getElementById('timer-progress');
            if (progressBar) {
                progressBar.style.width = `${progress}%`;
            }
        }, 100);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.activeTimer = null;
        
        // Hide banner
        const banner = document.getElementById('active-timer-banner');
        if (banner) {
            banner.classList.add('hidden');
        }
        
        // Hide modal
        const modal = document.getElementById('timer-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    createTimerModal() {
        const timerHTML = `
            <div id="timer-modal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                <div class="glass-effect rounded-xl shadow-2xl max-w-md w-full">
                    <div class="bg-gradient-to-r from-blue-500 to-purple-500 text-white p-6 rounded-t-xl">
                        <div class="flex justify-between items-center">
                            <h3 id="timer-type" class="text-2xl font-bold">Timer</h3>
                            <button id="timer-close" class="text-white hover:text-gray-200">
                                <i class="fas fa-times text-xl"></i>
                            </button>
                        </div>
                    </div>
                    <div class="p-8 text-center">
                        <div class="mb-6">
                            <div id="timer-display" class="text-6xl font-bold text-blue-600 mb-4">00:00</div>
                            <div class="w-full bg-gray-200 rounded-full h-3">
                                <div id="timer-progress" class="bg-blue-500 h-3 rounded-full transition-all duration-100" style="width: 0%"></div>
                            </div>
                        </div>
                        <div class="flex justify-center space-x-4">
                            <button id="timer-pause" class="bg-yellow-500 text-white px-6 py-3 rounded-lg hover:bg-yellow-600 transition-all duration-300">
                                <i class="fas fa-pause mr-2"></i>Pause
                            </button>
                            <button id="timer-stop" class="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 transition-all duration-300">
                                <i class="fas fa-stop mr-2"></i>Stop
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', timerHTML);
        
        // Add event listeners
        document.getElementById('timer-close')?.addEventListener('click', () => this.stopTimer());
        document.getElementById('timer-stop')?.addEventListener('click', () => this.stopTimer());
        document.getElementById('timer-pause')?.addEventListener('click', () => this.pauseTimer());
    }

    pauseTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    showTimerCompleteModal(type) {
        const modal = document.getElementById('timer-modal');
        if (modal) modal.classList.add('hidden');
        
        // Create completion notification
        const completionDiv = document.createElement('div');
        completionDiv.className = 'fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center';
        completionDiv.innerHTML = `
            <div class="glass-effect rounded-xl p-8 text-center max-w-md">
                <div class="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i class="fas fa-check text-white text-3xl"></i>
                </div>
                <h3 class="text-2xl font-bold text-gray-800 mb-2">${type} Complete!</h3>
                <p class="text-gray-600 mb-4">Great job staying focused!</p>
                <button id="close-completion" class="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-all duration-300">
                    Continue
                </button>
            </div>
        `;
        
        document.body.appendChild(completionDiv);
        
        document.getElementById('close-completion')?.addEventListener('click', () => {
            completionDiv.remove();
        });
        
        setTimeout(() => completionDiv.remove(), 5000);
    }

    formatDate(date) {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    formatDateTime(dateTime) {
        return new Date(dateTime).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    getPriorityClass(priority) {
        if (priority >= 4) return 'high';
        if (priority >= 3) return 'medium';
        return 'low';
    }

    showLoading(show) {
        const loadingEl = document.getElementById('loading');
        if (loadingEl) loadingEl.classList.toggle('hidden', !show);
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        errorDiv.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-exclamation-triangle mr-2"></i>
                ${message}
            </div>
        `;
        document.body.appendChild(errorDiv);
        
        setTimeout(() => errorDiv.remove(), 5000);
    }

    showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
        successDiv.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-check-circle mr-2"></i>
                ${message}
            </div>
        `;
        document.body.appendChild(successDiv);
        
        setTimeout(() => successDiv.remove(), 3000);
    }

    filterByCritical() {
        this.showView('tasks');
        // Filter to show only critical tasks
        const priorityFilter = document.getElementById('priority-filter');
        if (priorityFilter) {
            priorityFilter.value = '5';
            priorityFilter.dispatchEvent(new Event('change'));
        }
    }
}

let scheduleManager;
document.addEventListener('DOMContentLoaded', () => {
    scheduleManager = new ScheduleManager();
});