import createCart from './modules/cart.js';
import { tshirtCustomizer } from './modules/tshirtCustomizer.js';
import Utils from './modules/utils.js';

// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Initialize cart
        const cart = createCart({
            storageKey: 'premiumCart',
            currency: 'SAR'
        });

        // Initialize t-shirt customizer if on the custom t-shirt page
        if (document.querySelector('.tshirt-customizer')) {
            tshirtCustomizer.init();
        }

        // Initialize cart count
        cart.updateCartCount();

        // Handle cart updated event
        window.addEventListener('cartUpdated', (event) => {
            console.log('Cart updated:', event.detail);
            cart.updateCartCount();
        });

        // Show welcome message
        Utils.showToast('مرحباً بك في متجر PREMIUM', 'success');

    } catch (error) {
        console.error('Error initializing application:', error);
        Utils.showToast('حدث خطأ أثناء تهيئة التطبيق', 'error');
    }
});

// Make cart available globally for debugging
window.cart = cart;

// Export modules for use in other files
export { cart, tshirtCustomizer, Utils };
