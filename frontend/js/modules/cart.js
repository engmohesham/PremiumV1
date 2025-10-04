import api from './api.js';
import { showAlert } from './utils.js';

export default function createCart(options = {}) {
    const config = {
        storageKey: 'premiumCart',
        currency: 'SAR',
        ...options
    };

    // الحصول على محتوى السلة من التخزين المحلي
    const getCart = () => {
        const cart = localStorage.getItem(config.storageKey);
        return cart ? JSON.parse(cart) : [];
    };

    // حفظ السلة في التخزين المحلي
    const saveCart = (cart) => {
        localStorage.setItem(config.storageKey, JSON.stringify(cart));
        updateCartCount();
    };

    // إضافة منتج إلى السلة
    const addToCart = (item) => {
        const cart = getCart();
        const existingItem = cart.find(cartItem => 
            cartItem.id === item.id && 
            cartItem.size === item.size && 
            cartItem.style === item.style
        );

        if (existingItem) {
            existingItem.quantity += item.quantity || 1;
        } else {
            cart.push({ ...item, quantity: item.quantity || 1 });
        }

        saveCart(cart);
        showAlert('تمت إضافة المنتج إلى السلة', 'success');
    };

    // تحديث كمية منتج في السلة
    const updateItemQuantity = (itemId, newQuantity) => {
        const cart = getCart();
        const item = cart.find(item => item.id === itemId);
        
        if (item) {
            item.quantity = newQuantity;
            saveCart(cart);
        }
    };

    // إزالة منتج من السلة
    const removeFromCart = (itemId) => {
        const cart = getCart().filter(item => item.id !== itemId);
        saveCart(cart);
        showAlert('تمت إزالة المنتج من السلة', 'info');
    };

    // تفريغ السلة
    const clearCart = () => {
        saveCart([]);
    };

    // حساب المجموع الكلي للسلة
    const getTotal = () => {
        return getCart().reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);
    };

    // تحديث عداد السلة في واجهة المستخدم
    const updateCartCount = () => {
        const count = getCart().reduce((sum, item) => sum + item.quantity, 0);
        const cartCountElements = document.querySelectorAll('.cart-count');
        cartCountElements.forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'inline' : 'none';
        });
        return count;
    };

    // إتمام عملية الشراء
    const checkout = async (orderData) => {
        try {
            const response = await fetch(api.orders.create, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    ...orderData,
                    items: getCart(),
                    total: getTotal()
                })
            });

            if (!response.ok) {
                throw new Error('فشل في إتمام الطلب');
            }

            const data = await response.json();
            clearCart();
            return data;
        } catch (error) {
            console.error('خطأ في إتمام الطلب:', error);
            throw error;
        }
    };

    // تهيئة السلة
    const init = () => {
        updateCartCount();
    };

    // استدعاء التهيئة تلقائياً
    if (typeof window !== 'undefined') {
        init();
    }

    return {
        getCart,
        addToCart,
        updateItemQuantity,
        removeFromCart,
        clearCart,
        getTotal,
        updateCartCount,
        checkout,
        init
    };
}
