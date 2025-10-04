/**
 * ملف JavaScript لإدارة سلة التسوق المشتركة بين الصفحات
 * يتم استدعاء هذا الملف في جميع الصفحات التي تحتوي على سلة تسوق
 */

// متغيرات عامة
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// دالة تحديث السلة في التخزين المحلي
function updateCartInStorage() {
    localStorage.setItem('cart', JSON.stringify(cart));
    // إرسال حدث مخصص لإخطار الصفحات الأخرى بالتحديث
    window.dispatchEvent(new Event('storage'));
}

// دالة إضافة منتج إلى السلة
function addToCart(product) {
    // التحقق مما إذا كان المنتج موجوداً بالفعل في السلة
    const existingItemIndex = cart.findIndex(item => 
        item.id === product.id && 
        item.type === product.type &&
        item.size === product.size &&
        item.color === product.color
    );
    
    if (existingItemIndex >= 0) {
        // زيادة الكمية إذا كان المنتج موجوداً
        cart[existingItemIndex].quantity = (cart[existingItemIndex].quantity || 1) + 1;
    } else {
        // إضافة منتج جديد
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    // حفظ السلة المحدثة وإشعار الصفحات الأخرى
    updateCartInStorage();
    
    // إظهار رسالة تأكيد
    showNotification('تمت إضافة المنتج إلى السلة');
}

// دالة إزالة منتج من السلة
function removeFromCart(index) {
    if (index >= 0 && index < cart.length) {
        cart.splice(index, 1);
        updateCartInStorage();
        showNotification('تمت إزالة المنتج من السلة');
    }
}

// دالة تحديث كمية المنتج
function updateQuantity(index, newQuantity) {
    if (index >= 0 && index < cart.length && newQuantity > 0) {
        cart[index].quantity = newQuantity;
        updateCartInStorage();
    }
}

// دالة مسح السلة بالكامل
function clearCart() {
    cart = [];
    updateCartInStorage();
}

// دالة تحديث واجهة المستخدم للسلة
function updateCartUI() {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');
    
    if (!cartItemsContainer) return;
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart" style="text-align: center; color: #666;">سلة التسوق فارغة</p>';
        if (cartCount) cartCount.textContent = '0';
        if (cartCount) cartCount.style.display = 'none';
        if (cartTotal) cartTotal.textContent = '0.00 L.E';
        return;
    }
    
    let itemsHTML = '';
    let total = 0;
    
    cart.forEach((item, index) => {
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        total += itemTotal;
        
        itemsHTML += `
            <div class="cart-item" style="display: flex; align-items: center; padding: 10px 0; border-bottom: 1px solid #eee;">
                <img src="${item.image || 'assets/images/لابتوب.png'}" 
                     alt="${item.name}" 
                     style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px; margin-left: 10px;"
                     onerror="this.onerror=null;this.src='assets/images/لابتوب.png'">
                <div class="cart-item-details" style="flex-grow: 1;">
                    <div class="cart-item-title" style="font-weight: 600; margin-bottom: 5px;">${item.name || 'منتج'}</div>
                    <div class="cart-item-info" style="font-size: 0.9rem; color: #666;">
                        ${item.size ? `المقاس: ${item.size} | ` : ''}
                        ${item.color ? `اللون: ${item.color} | ` : ''}
                        الكمية: 
                        <input type="number" 
                               min="1" 
                               value="${item.quantity || 1}" 
                               onchange="updateQuantity(${index}, parseInt(this.value))"
                               style="width: 50px; text-align: center; padding: 2px;">
                    </div>
                    <div class="cart-item-price" style="font-weight: 600; color: #2c3e50; margin-top: 5px;">${itemTotal.toFixed(2)} L.E</div>
                </div>
                <button class="remove-item" onclick="removeFromCart(${index})" style="background: none; border: none; color: #dc3545; cursor: pointer; font-size: 1.2rem; margin-right: 10px;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    });
    
    cartItemsContainer.innerHTML = itemsHTML;
    if (cartCount) {
        const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    }
    if (cartTotal) cartTotal.textContent = total.toFixed(2) + ' L.E';
}

// دالة تبديل عرض السلة
function toggleCart() {
    const cartDropdown = document.getElementById('cartDropdown');
    if (cartDropdown) {
        if (cartDropdown.style.display === 'block') {
            cartDropdown.style.display = 'none';
        } else {
            cartDropdown.style.display = 'block';
            updateCartUI();
        }
    }
}

// دالة إظهار إشعار
function showNotification(message) {
    // يمكنك تخصيص هذه الدالة لعرض إشعارات جميلة
    alert(message);
}

// دالة إتمام الشراء
function checkout() {
    if (cart.length === 0) {
        showNotification('سلة التسوق فارغة');
        return;
    }
    window.location.href = 'checkout.html';
}

// استماع لتغييرات التخزين المحلي
window.addEventListener('storage', function(event) {
    if (event.key === 'cart') {
        cart = JSON.parse(event.newValue || '[]');
        updateCartUI();
    }
});

// إغلاق السلة عند النقر خارجها
document.addEventListener('click', function(event) {
    const cartIcon = document.querySelector('.cart-icon-container');
    const cartDropdown = document.getElementById('cartDropdown');
    
    if (cartDropdown && cartIcon && 
        !cartIcon.contains(event.target) && 
        !cartDropdown.contains(event.target)) {
        cartDropdown.style.display = 'none';
    }
});

// تحديث واجهة المستخدم عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    updateCartUI();
});
