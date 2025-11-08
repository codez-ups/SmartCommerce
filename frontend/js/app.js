class SecureEcommerceApp {
    constructor() {
        this.apiBaseUrl = 'http://localhost:3000/api';
        this.token = localStorage.getItem('authToken');
        this.currentUser = null;
        this.init();
    }

    async init() {
        await this.loadCSRFTokens();
        this.setupEventListeners();
        this.checkAuthStatus();
        await this.loadProducts();
    }

    async loadCSRFTokens() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/csrf-token`);
            const data = await response.json();
            document.getElementById('login-csrf-token').value = data.csrfToken;
            document.getElementById('register-csrf-token').value = data.csrfToken;
        } catch (error) {
            console.error('Error loading CSRF tokens:', error);
        }
    }

    setupEventListeners() {
        // Auth buttons
        document.getElementById('login-btn').addEventListener('click', () => this.showModal('login-modal'));
        document.getElementById('register-btn').addEventListener('click', () => this.showModal('register-modal'));
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());
        document.getElementById('shop-now').addEventListener('click', () => this.scrollToProducts());

        // Modal close buttons
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', () => this.hideAllModals());
        });

        // Form submissions
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('register-form').addEventListener('submit', (e) => this.handleRegister(e));

        // Close modal on outside click
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideAllModals();
            }
        });
    }

    showModal(modalId) {
        this.hideAllModals();
        document.getElementById(modalId).style.display = 'block';
    }

    hideAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
    }

    checkAuthStatus() {
        if (this.token) {
            this.decodeToken();
            document.getElementById('login-btn').style.display = 'none';
            document.getElementById('register-btn').style.display = 'none';
            document.getElementById('user-menu').style.display = 'flex';
        } else {
            document.getElementById('login-btn').style.display = 'inline-block';
            document.getElementById('register-btn').style.display = 'inline-block';
            document.getElementById('user-menu').style.display = 'none';
        }
    }

    decodeToken() {
        try {
            const payload = JSON.parse(atob(this.token.split('.')[1]));
            this.currentUser = payload;
            document.getElementById('username-display').textContent = `Welcome, ${payload.username}`;
        } catch (error) {
            console.error('Error decoding token:', error);
            this.logout();
        }
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const csrfToken = document.getElementById('login-csrf-token').value;

        try {
            const response = await fetch(`${this.apiBaseUrl}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'CSRF-Token': csrfToken
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.token = data.token;
                localStorage.setItem('authToken', data.token);
                this.hideAllModals();
                this.checkAuthStatus();
                this.showNotification('Login successful!', 'success');
            } else {
                this.showNotification(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showNotification('Login failed. Please try again.', 'error');
        }
    }

    async handleRegister(event) {
        event.preventDefault();
        
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const csrfToken = document.getElementById('register-csrf-token').value;

        try {
            const response = await fetch(`${this.apiBaseUrl}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'CSRF-Token': csrfToken
                },
                body: JSON.stringify({ username, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.token = data.token;
                localStorage.setItem('authToken', data.token);
                this.hideAllModals();
                this.checkAuthStatus();
                this.showNotification('Registration successful!', 'success');
            } else {
                const errorMsg = data.errors 
                    ? data.errors.map(err => err.msg).join(', ')
                    : data.error;
                this.showNotification(errorMsg, 'error');
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showNotification('Registration failed. Please try again.', 'error');
        }
    }

    logout() {
        this.token = null;
        this.currentUser = null;
        localStorage.removeItem('authToken');
        this.checkAuthStatus();
        this.showNotification('Logged out successfully', 'success');
    }

    async loadProducts() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/products`);
            const products = await response.json();
            this.displayProducts(products);
        } catch (error) {
            console.error('Error loading products:', error);
            this.showNotification('Failed to load products', 'error');
        }
    }

    displayProducts(products) {
        const grid = document.getElementById('products-grid');
        
        if (products.length === 0) {
            grid.innerHTML = '<p class="no-products">No products available at the moment.</p>';
            return;
        }

        grid.innerHTML = products.map(product => `
            <div class="product-card">
                <h3>${this.escapeHtml(product.name)}</h3>
                <div class="price">$${product.price}</div>
                <p class="description">${this.escapeHtml(product.description)}</p>
                <div class="category">Category: ${this.escapeHtml(product.category)}</div>
            </div>
        `).join('');
    }

    scrollToProducts() {
        document.getElementById('products').scrollIntoView({ 
            behavior: 'smooth' 
        });
    }

    escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    showNotification(message, type) {
        // Remove existing notifications
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            padding: 1rem 2rem;
            border-radius: 5px;
            color: white;
            font-weight: bold;
            z-index: 3000;
            animation: slideIn 0.3s ease-out;
            background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SecureEcommerceApp();
});