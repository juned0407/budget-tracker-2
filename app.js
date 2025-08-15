// Budget Tracker App with AI Chat
class BudgetTracker {
    constructor() {
        // Configuration
        this.API_KEY = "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";
        this.API_URL = "https://api.perplexity.ai/chat/completions";
        
        // Data
        this.transactions = JSON.parse(localStorage.getItem('budget_transactions') || '[]');
        this.emis = JSON.parse(localStorage.getItem('budget_emis') || '[]');
        this.accounts = JSON.parse(localStorage.getItem('budget_accounts') || '{"savings": 0, "current": 0}');
        this.limits = JSON.parse(localStorage.getItem('budget_limits') || '{}');
        this.settings = JSON.parse(localStorage.getItem('budget_settings') || '{"theme": "light"}');
        
        // State
        this.currentTransactionType = 'out';
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.showAllTransactions = false;
        this.editingTransactionId = null;
        
        // Initialize app
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateGreeting();
        this.setDefaultDate();
        this.updateDisplay();
        this.loadTheme();
        
        // Update greeting every minute
        setInterval(() => this.updateGreeting(), 60000);
    }
    
    setupEventListeners() {
        // Transaction type buttons
        document.getElementById('btn-in').addEventListener('click', () => this.setTransactionType('in'));
        document.getElementById('btn-out').addEventListener('click', () => this.setTransactionType('out'));
        
        // Details toggle
        document.getElementById('details-toggle').addEventListener('click', this.toggleDetails);
        
        // Add transaction
        document.getElementById('add-btn').addEventListener('click', () => this.addTransaction());
        
        // History controls
        document.getElementById('view-toggle').addEventListener('click', () => this.toggleHistoryView());
        document.getElementById('export-csv').addEventListener('click', () => this.exportCSV());
        
        // Pagination
        document.getElementById('prev-page').addEventListener('click', () => this.changePage(-1));
        document.getElementById('next-page').addEventListener('click', () => this.changePage(1));
        
        // Settings
        document.getElementById('theme-toggle').addEventListener('change', (e) => this.toggleTheme(e.target.checked));
        document.getElementById('edit-accounts').addEventListener('click', () => this.editAccounts());
        document.getElementById('edit-limits').addEventListener('click', () => this.editLimits());
        document.getElementById('clear-data').addEventListener('click', () => this.clearAllData());
        
        // EMI
        document.getElementById('add-emi-btn').addEventListener('click', () => this.addEMI());
        
        // Chat
        document.getElementById('chat-toggle').addEventListener('click', () => this.toggleChat());
        document.getElementById('chat-close').addEventListener('click', () => this.closeChat());
        document.getElementById('chat-send').addEventListener('click', () => this.sendChatMessage());
        document.getElementById('chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendChatMessage();
        });
        
        // Modal
        document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-cancel').addEventListener('click', () => this.closeModal());
        
        // Amount input enter key
        document.getElementById('amount').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTransaction();
        });
        
        // Set initial transaction type
        this.setTransactionType('out');
    }
    
    // Greeting and Time
    updateGreeting() {
        const now = new Date();
        const hour = now.getHours();
        let greeting = "Good evening";
        
        if (hour < 12) greeting = "Good morning";
        else if (hour < 18) greeting = "Good afternoon";
        
        document.getElementById('greeting-text').textContent = `${greeting}, Juned`;
        document.getElementById('current-date-time').textContent = now.toLocaleString('en-IN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Asia/Kolkata'
        });
    }
    
    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('transaction-date').value = today;
    }
    
    // Transaction Management
    setTransactionType(type) {
        this.currentTransactionType = type;
        
        document.getElementById('btn-in').classList.toggle('active', type === 'in');
        document.getElementById('btn-out').classList.toggle('active', type === 'out');
    }
    
    toggleDetails() {
        const content = document.getElementById('details-content');
        const btn = document.getElementById('details-toggle');
        
        if (content.classList.contains('hidden')) {
            content.classList.remove('hidden');
            btn.textContent = '- Hide Details';
        } else {
            content.classList.add('hidden');
            btn.textContent = '+ Add Details';
        }
    }
    
    addTransaction() {
        const amount = parseFloat(document.getElementById('amount').value);
        const description = document.getElementById('description').value || 'Transaction';
        const category = document.getElementById('category').value || this.guessCategory(description);
        const date = document.getElementById('transaction-date').value;
        
        if (!amount || amount <= 0) {
            alert('Please enter a valid amount');
            return;
        }
        
        const transaction = {
            id: Date.now(),
            type: this.currentTransactionType,
            amount: amount,
            description: description,
            category: category,
            date: date,
            timestamp: new Date().toISOString()
        };
        
        this.transactions.unshift(transaction);
        this.saveTransactions();
        this.updateDisplay();
        this.clearForm();
        
        // Show success message
        this.showNotification(`${this.currentTransactionType === 'in' ? 'Income' : 'Expense'} of ₹${amount} added successfully!`);
    }
    
    editTransaction(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (!transaction) return;
        
        this.editingTransactionId = id;
        
        // Fill form with transaction data
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('description').value = transaction.description;
        document.getElementById('category').value = transaction.category;
        document.getElementById('transaction-date').value = transaction.date;
        
        this.setTransactionType(transaction.type);
        
        // Show details section
        document.getElementById('details-content').classList.remove('hidden');
        document.getElementById('details-toggle').textContent = '- Hide Details';
        
        // Change button text
        document.getElementById('add-btn').textContent = 'Update Transaction';
        
        // Scroll to form
        document.querySelector('.card').scrollIntoView({ behavior: 'smooth' });
    }
    
    updateTransaction() {
        if (!this.editingTransactionId) return;
        
        const amount = parseFloat(document.getElementById('amount').value);
        const description = document.getElementById('description').value || 'Transaction';
        const category = document.getElementById('category').value || this.guessCategory(description);
        const date = document.getElementById('transaction-date').value;
        
        if (!amount || amount <= 0) {
            alert('Please enter a valid amount');
            return;
        }
        
        const transactionIndex = this.transactions.findIndex(t => t.id === this.editingTransactionId);
        if (transactionIndex !== -1) {
            this.transactions[transactionIndex] = {
                ...this.transactions[transactionIndex],
                type: this.currentTransactionType,
                amount: amount,
                description: description,
                category: category,
                date: date
            };
            
            this.saveTransactions();
            this.updateDisplay();
            this.clearForm();
            this.cancelEdit();
            
            this.showNotification('Transaction updated successfully!');
        }
    }
    
    cancelEdit() {
        this.editingTransactionId = null;
        document.getElementById('add-btn').textContent = 'Add Transaction';
    }
    
    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveTransactions();
            this.updateDisplay();
            this.showNotification('Transaction deleted successfully!');
        }
    }
    
    clearForm() {
        document.getElementById('amount').value = '';
        document.getElementById('description').value = '';
        document.getElementById('category').value = '';
        this.setDefaultDate();
        
        // Hide details section
        document.getElementById('details-content').classList.add('hidden');
        document.getElementById('details-toggle').textContent = '+ Add Details';
    }
    
    // Category Guessing
    guessCategory(description) {
        const lower = description.toLowerCase();
        
        if (lower.includes('food') || lower.includes('restaurant') || lower.includes('grocery')) return 'Food';
        if (lower.includes('transport') || lower.includes('uber') || lower.includes('bus') || lower.includes('petrol')) return 'Transport';
        if (lower.includes('bill') || lower.includes('electricity') || lower.includes('rent') || lower.includes('internet')) return 'Bills';
        if (lower.includes('movie') || lower.includes('entertainment') || lower.includes('game')) return 'Entertainment';
        if (lower.includes('shop') || lower.includes('clothes') || lower.includes('amazon')) return 'Shopping';
        if (lower.includes('doctor') || lower.includes('medicine') || lower.includes('hospital')) return 'Health';
        if (lower.includes('book') || lower.includes('course') || lower.includes('education')) return 'Education';
        
        return 'Other';
    }
    
    // Display Updates
    updateDisplay() {
        this.updateBalanceDisplay();
        this.updateMonthlySummary();
        this.updateTransactionHistory();
        this.updateEMIList();
    }
    
    updateBalanceDisplay() {
        const totalBalance = this.calculateTotalBalance();
        const savingsBalance = this.accounts.savings || 0;
        const currentBalance = this.accounts.current || 0;
        
        document.getElementById('total-balance').textContent = this.formatCurrency(totalBalance);
        document.getElementById('savings-balance').textContent = this.formatCurrency(savingsBalance);
        document.getElementById('current-balance').textContent = this.formatCurrency(currentBalance);
    }
    
    updateMonthlySummary() {
        const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
        
        const monthlyIncome = this.transactions
            .filter(t => t.type === 'in' && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);
            
        const monthlyExpense = this.transactions
            .filter(t => t.type === 'out' && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);
        
        document.getElementById('monthly-income').textContent = this.formatCurrency(monthlyIncome);
        document.getElementById('monthly-expense').textContent = this.formatCurrency(monthlyExpense);
    }
    
    updateTransactionHistory() {
        const historyList = document.getElementById('history-list');
        const emptyState = document.getElementById('empty-state');
        const pagination = document.getElementById('pagination');
        
        if (this.transactions.length === 0) {
            emptyState.classList.remove('hidden');
            historyList.innerHTML = '<div id="empty-state" class="empty-state"><p>No transactions yet. Add your first transaction above!</p></div>';
            pagination.classList.add('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        
        let displayTransactions = [...this.transactions];
        
        if (!this.showAllTransactions) {
            displayTransactions = displayTransactions.slice(0, 5);
            pagination.classList.add('hidden');
        } else {
            const startIndex = (this.currentPage - 1) * this.itemsPerPage;
            const endIndex = startIndex + this.itemsPerPage;
            displayTransactions = displayTransactions.slice(startIndex, endIndex);
            
            this.updatePagination();
            pagination.classList.remove('hidden');
        }
        
        historyList.innerHTML = displayTransactions.map(transaction => this.createTransactionHTML(transaction)).join('');
        
        // Add event listeners for edit/delete buttons
        displayTransactions.forEach(transaction => {
            document.getElementById(`edit-${transaction.id}`)?.addEventListener('click', () => this.editTransaction(transaction.id));
            document.getElementById(`delete-${transaction.id}`)?.addEventListener('click', () => this.deleteTransaction(transaction.id));
        });
    }
    
    createTransactionHTML(transaction) {
        const date = new Date(transaction.timestamp).toLocaleDateString('en-IN');
        const time = new Date(transaction.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div class="transaction-item">
                <div class="transaction-details">
                    <div class="transaction-desc">${transaction.description}</div>
                    <div class="transaction-meta">
                        <span>📅 ${date}</span>
                        <span>🕒 ${time}</span>
                        <span>📂 ${transaction.category}</span>
                    </div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'in' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                </div>
                <div class="transaction-actions">
                    <button id="edit-${transaction.id}" class="action-btn">✏️</button>
                    <button id="delete-${transaction.id}" class="action-btn delete">🗑️</button>
                </div>
            </div>
        `;
    }
    
    updatePagination() {
        const totalPages = Math.ceil(this.transactions.length / this.itemsPerPage);
        
        document.getElementById('page-info').textContent = `Page ${this.currentPage} of ${totalPages}`;
        document.getElementById('prev-page').disabled = this.currentPage <= 1;
        document.getElementById('next-page').disabled = this.currentPage >= totalPages;
    }
    
    changePage(direction) {
        const totalPages = Math.ceil(this.transactions.length / this.itemsPerPage);
        const newPage = this.currentPage + direction;
        
        if (newPage >= 1 && newPage <= totalPages) {
            this.currentPage = newPage;
            this.updateTransactionHistory();
        }
    }
    
    toggleHistoryView() {
        this.showAllTransactions = !this.showAllTransactions;
        this.currentPage = 1;
        
        const toggleBtn = document.getElementById('view-toggle');
        toggleBtn.textContent = this.showAllTransactions ? 'Show Recent' : 'View All';
        
        this.updateTransactionHistory();
    }
    
    // EMI Management
    updateEMIList() {
        const emiList = document.getElementById('emi-list');
        
        if (this.emis.length === 0) {
            emiList.innerHTML = '<p class="empty-state">No EMIs added yet.</p>';
            return;
        }
        
        emiList.innerHTML = this.emis.map(emi => `
            <div class="emi-item">
                <div class="emi-details">
                    <h4>${emi.name}</h4>
                    <p>Monthly: ${this.formatCurrency(emi.amount)} | Remaining: ${emi.remainingMonths} months</p>
                    <p>Next Due: ${emi.nextDueDate}</p>
                </div>
                <button onclick="app.deleteEMI(${emi.id})" class="action-btn delete">🗑️</button>
            </div>
        `).join('');
    }
    
    addEMI() {
        // This would open a modal for EMI details
        this.showNotification('EMI feature coming soon!');
    }
    
    deleteEMI(id) {
        if (confirm('Are you sure you want to delete this EMI?')) {
            this.emis = this.emis.filter(e => e.id !== id);
            localStorage.setItem('budget_emis', JSON.stringify(this.emis));
            this.updateEMIList();
        }
    }
    
    // Settings
    editAccounts() {
        const savings = prompt('Enter Savings Account Balance:', this.accounts.savings || 0);
        const current = prompt('Enter Current Account Balance:', this.accounts.current || 0);
        
        if (savings !== null && current !== null) {
            this.accounts.savings = parseFloat(savings) || 0;
            this.accounts.current = parseFloat(current) || 0;
            localStorage.setItem('budget_accounts', JSON.stringify(this.accounts));
            this.updateDisplay();
        }
    }
    
    editLimits() {
        this.showNotification('Monthly limits feature coming soon!');
    }
    
    clearAllData() {
        if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
            localStorage.clear();
            location.reload();
        }
    }
    
    toggleTheme(isDark) {
        const theme = isDark ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        this.settings.theme = theme;
        localStorage.setItem('budget_settings', JSON.stringify(this.settings));
    }
    
    loadTheme() {
        const isDark = this.settings.theme === 'dark';
        document.getElementById('theme-toggle').checked = isDark;
        document.documentElement.setAttribute('data-theme', this.settings.theme);
    }
    
    // Export
    exportCSV() {
        if (this.transactions.length === 0) {
            alert('No transactions to export');
            return;
        }
        
        const headers = ['Date', 'Type', 'Amount', 'Description', 'Category'];
        const rows = this.transactions.map(t => [
            t.date,
            t.type === 'in' ? 'Income' : 'Expense',
            t.amount,
            t.description,
            t.category
        ]);
        
        const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget-tracker-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showNotification('CSV exported successfully!');
    }
    
    // Chat Management
    toggleChat() {
        const chatModal = document.getElementById('chat-modal');
        chatModal.classList.remove('hidden');
        document.getElementById('chat-input').focus();
    }
    
    closeChat() {
        document.getElementById('chat-modal').classList.add('hidden');
    }
    
    async sendChatMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message) return;
        
        // Add user message to chat
        this.addChatMessage(message, 'user');
        input.value = '';
        
        // Show typing indicator
        const sendBtn = document.getElementById('chat-send');
        sendBtn.disabled = true;
        sendBtn.textContent = 'Sending...';
        
        try {
            // Process command locally first
            const localResponse = this.processLocalCommand(message);
            if (localResponse) {
                this.addChatMessage(localResponse, 'bot');
                return;
            }
            
            // Send to AI API
            const response = await this.sendToAI(message);
            this.addChatMessage(response, 'bot');
            
        } catch (error) {
            console.error('Chat error:', error);
            this.addChatMessage('Sorry, I encountered an error. Please try again.', 'bot');
        } finally {
            sendBtn.disabled = false;
            sendBtn.textContent = 'Send';
        }
    }
    
    processLocalCommand(message) {
        const lower = message.toLowerCase();
        
        // Delete last transaction
        if (lower.includes('delete last') || lower.includes('remove last')) {
            if (this.transactions.length > 0) {
                const deleted = this.transactions.shift();
                this.saveTransactions();
                this.updateDisplay();
                return `Deleted last transaction: ${deleted.description} (₹${deleted.amount})`;
            }
            return 'No transactions to delete.';
        }
        
        // Show balance
        if (lower.includes('balance') || lower.includes('total')) {
            const balance = this.calculateTotalBalance();
            return `Your current balance is ${this.formatCurrency(balance)}`;
        }
        
        // Show this month's summary
        if (lower.includes('this month') || lower.includes('monthly')) {
            const currentMonth = new Date().toISOString().substring(0, 7);
            const income = this.transactions
                .filter(t => t.type === 'in' && t.date.startsWith(currentMonth))
                .reduce((sum, t) => sum + t.amount, 0);
            const expense = this.transactions
                .filter(t => t.type === 'out' && t.date.startsWith(currentMonth))
                .reduce((sum, t) => sum + t.amount, 0);
            
            return `This month:\n• Income: ${this.formatCurrency(income)}\n• Expenses: ${this.formatCurrency(expense)}\n• Net: ${this.formatCurrency(income - expense)}`;
        }
        
        // Show recent transactions
        if (lower.includes('recent') || lower.includes('history')) {
            if (this.transactions.length === 0) {
                return 'No transactions found.';
            }
            
            const recent = this.transactions.slice(0, 5);
            const list = recent.map(t => 
                `• ${t.description}: ${t.type === 'in' ? '+' : '-'}₹${t.amount}`
            ).join('\n');
            
            return `Recent transactions:\n${list}`;
        }
        
        // Add quick expense
        const expenseMatch = message.match(/add expense (\d+(?:\.\d{2})?)(?: for (.+))?/i);
        if (expenseMatch) {
            const amount = parseFloat(expenseMatch[1]);
            const description = expenseMatch[2] || 'Quick expense';
            
            this.transactions.unshift({
                id: Date.now(),
                type: 'out',
                amount: amount,
                description: description,
                category: this.guessCategory(description),
                date: new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString()
            });
            
            this.saveTransactions();
            this.updateDisplay();
            return `Added expense: ${description} (₹${amount})`;
        }
        
        // Add quick income
        const incomeMatch = message.match(/add income (\d+(?:\.\d{2})?)(?: for (.+))?/i);
        if (incomeMatch) {
            const amount = parseFloat(incomeMatch[1]);
            const description = incomeMatch[2] || 'Quick income';
            
            this.transactions.unshift({
                id: Date.now(),
                type: 'in',
                amount: amount,
                description: description,
                category: 'Other',
                date: new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString()
            });
            
            this.saveTransactions();
            this.updateDisplay();
            return `Added income: ${description} (₹${amount})`;
        }
        
        return null; // No local command matched
    }
    
    async sendToAI(message) {
        const context = this.generateContextForAI();
        
        const systemPrompt = `You are a helpful budget assistant for Juned. You have access to his financial data and can help with budget analysis, financial advice, and transaction management.

Current data:
${context}

Respond in a helpful, conversational way. Keep responses concise but informative. If the user asks about specific transactions or wants to modify data, explain what you would do but mention that they can use the app interface for actual changes.`;

        const response = await fetch(this.API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.1-sonar-small-128k-online',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: message }
                ],
                max_tokens: 500,
                temperature: 0.7
            })
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content;
    }
    
    generateContextForAI() {
        const totalBalance = this.calculateTotalBalance();
        const currentMonth = new Date().toISOString().substring(0, 7);
        
        const monthlyIncome = this.transactions
            .filter(t => t.type === 'in' && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);
            
        const monthlyExpense = this.transactions
            .filter(t => t.type === 'out' && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);
        
        const recentTransactions = this.transactions.slice(0, 10);
        
        return `
Total Balance: ₹${totalBalance}
Savings Account: ₹${this.accounts.savings}
Current Account: ₹${this.accounts.current}

This Month:
- Income: ₹${monthlyIncome}
- Expenses: ₹${monthlyExpense}
- Net: ₹${monthlyIncome - monthlyExpense}

Recent Transactions (last 10):
${recentTransactions.map(t => 
    `- ${t.date}: ${t.description} (${t.type === 'in' ? '+' : '-'}₹${t.amount}) [${t.category}]`
).join('\n')}

Total Transactions: ${this.transactions.length}
        `;
    }
    
    addChatMessage(message, sender) {
        const messagesContainer = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.textContent = message;
        
        messageDiv.appendChild(contentDiv);
        messagesContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    // Utility Functions
    calculateTotalBalance() {
        return this.transactions.reduce((sum, transaction) => {
            return transaction.type === 'in' ? sum + transaction.amount : sum - transaction.amount;
        }, 0);
    }
    
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount);
    }
    
    saveTransactions() {
        localStorage.setItem('budget_transactions', JSON.stringify(this.transactions));
    }
    
    showNotification(message) {
        // Simple notification - you can enhance this
        alert(message);
    }
    
    closeModal() {
        document.getElementById('modal').classList.add('hidden');
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new BudgetTracker();
});