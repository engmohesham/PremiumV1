// Cart Module
export class Cart {
    constructor(config) {
        this.config = config;
        this.cart = {
            items: [],
            total: 0
        };
        this.loadCart();
    }

    loadCart() {
        const savedCart = localStorage.getItem(this.config.storageKey);
        if (savedCart) {
            this.cart = JSON.parse(savedCart);
        }
        return this.cart;
    }

    saveCart() {
        localStorage.setItem(this.config.storageKey, JSON.stringify(this.cart));
        this.updateCartCount();
        this.dispatchCartUpdated();
    }

    addItem(item) {
        return new Promise((resolve, reject) => {
            try {
                const existingItemIndex = this.cart.items.findIndex(i => i.id === item.id);
                
                if (existingItemIndex > -1) {
                    this.cart.items[existingItemIndex].quantity += (item.quantity || 1);
                } else {
                    this.cart.items.push({
                        ...item,
                        quantity: item.quantity || 1
                    });
                }
                
                this.calculateTotal();
                this.saveCart();
                resolve(this.cart);
            } catch (error) {
                console.error('Error adding item to cart:', error);
                reject(error);
            }
        });
    }

    removeItem(itemId) {
        return new Promise((resolve, reject) => {
            try {
                this.cart.items = this.cart.items.filter(item => item.id !== itemId);
                this.calculateTotal();
                this.saveCart();
                resolve(this.cart);
            } catch (error) {
                console.error('Error removing item from cart:', error);
                reject(error);
            }
        });
    }

    updateQuantity(itemId, quantity) {
        return new Promise((resolve, reject) => {
            try {
                const item = this.cart.items.find(i => i.id === itemId);
                if (item) {
                    item.quantity = Math.max(1, quantity);
                    this.calculateTotal();
                    this.saveCart();
                }
                resolve(this.cart);
            } catch (error) {
                console.error('Error updating item quantity:', error);
                reject(error);
            }
        });
    }

    clearCart() {
        return new Promise((resolve, reject) => {
            try {
                this.cart = { items: [], total: 0 };
                this.saveCart();
                resolve(this.cart);
            } catch (error) {
                console.error('Error clearing cart:', error);
                reject(error);
            }
        });
    }

    calculateTotal() {
        this.cart.total = this.cart.items.reduce((total, item) => {
            return total + (item.price * (item.quantity || 1));
        }, 0);
        return this.cart.total;
    }

    getCart() {
        return { ...this.cart };
    }

    updateCartCount() {
        const cartCountElement = document.getElementById('cartCount');
        if (cartCountElement) {
            const totalItems = this.cart.items.reduce((count, item) => count + (item.quantity || 1), 0);
            cartCountElement.textContent = totalItems;
            cartCountElement.style.display = totalItems > 0 ? 'flex' : 'none';
        }
    }

    dispatchCartUpdated() {
        const event = new CustomEvent('cartUpdated', { detail: this.cart });
        window.dispatchEvent(event);
    }

    // Initialize event listeners for cart updates
    initCartListeners() {
        window.addEventListener('storage', (event) => {
            if (event.key === this.config.storageKey) {
                this.loadCart();
                this.updateCartCount();
            }
        });
    }
}

// Default export
const createCart = (config) => {
    return new Cart(config);
};

export default createCart;
