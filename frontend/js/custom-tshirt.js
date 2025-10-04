// Custom T-shirt Configuration
const CONFIG = {
    PRICE: 199,
    CART_KEYS: {
        TSHIRT: 'tshirtDetailsCart',
        CUSTOM: 'customOrderCart',
        ORDER_SUMMARY: 'orderSummary'
    }
};

// Cart State
let tshirtDetailsCart = [];
let customOrderCart = [];

// DOM Elements
let domElements = {};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    setupEventListeners();
    loadCarts();
});

// Initialize DOM elements
function initializeElements() {
    domElements = {
        // Form Elements
        tshirtForm: document.getElementById('tshirtForm'),
        tshirtColor: document.getElementById('tshirtColor'),
        colorCode: document.getElementById('colorCode'),
        designDetails: document.getElementById('designDetails'),
        frontImage: document.getElementById('frontImage'),
        backImage: document.getElementById('backImage'),
        sizeOptions: document.querySelectorAll('.size-option'),
        styleOptions: document.querySelectorAll('input[name="style"]'),
        seasonOptions: document.querySelectorAll('input[name="season"]'),
        
        // Cart Elements
        cartCount: document.getElementById('cartCount'),
        cartItems: document.getElementById('cartItems'),
        cartTotal: document.getElementById('cartTotal'),
        cartDropdown: document.getElementById('cartDropdown'),
        
        // Preview Elements
        tshirtBase: document.getElementById('tshirtBase'),
        tshirtDesign: document.getElementById('tshirtDesign'),
        
        // Toast
        toast: document.getElementById('toast')
    };
}

// Setup event listeners
function setupEventListeners() {
    // Color picker
    if (domElements.tshirtColor) {
        domElements.tshirtColor.addEventListener('input', updateTshirtColor);
    }
    
    // Size selection
    if (domElements.sizeOptions.length) {
        domElements.sizeOptions.forEach(option => {
            option.addEventListener('click', function() {
                selectSize(this);
            });
        });
    }
    
    // Form submission
    if (domElements.tshirtForm) {
        domElements.tshirtForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addToCart();
        });
    }
    
    // Close cart when clicking outside
    document.addEventListener('click', function(event) {
        const cartIcon = document.querySelector('.cart-icon-container');
        if (!cartIcon.contains(event.target) && !domElements.cartDropdown.contains(event.target)) {
            domElements.cartDropdown.style.display = 'none';
        }
    });
    
    // Sync cart across tabs
    window.addEventListener('storage', function(event) {
        if (event.key === CONFIG.CART_KEYS.TSHIRT || event.key === CONFIG.CART_KEYS.CUSTOM) {
            loadCarts();
        }
    });
}

// Load cart data from localStorage
function loadCarts() {
    const tshirtCart = localStorage.getItem(CONFIG.CART_KEYS.TSHIRT);
    const customCart = localStorage.getItem(CONFIG.CART_KEYS.CUSTOM);
    
    tshirtDetailsCart = tshirtCart ? JSON.parse(tshirtCart) : [];
    customOrderCart = customCart ? JSON.parse(customCart) : [];
    
    updateCartCount();
    updateCartUI();
}

// Toggle cart dropdown
function toggleCart() {
    const combinedCart = [...tshirtDetailsCart, ...customOrderCart];
    
    if (combinedCart.length > 0) {
        window.location.href = 'personaldata.html';
        return;
    }
    
    domElements.cartDropdown.style.display = 
        domElements.cartDropdown.style.display === 'block' ? 'none' : 'block';
}

// Update cart count badge
function updateCartCount() {
    if (!domElements.cartCount) return;
    const count = tshirtDetailsCart.length + customOrderCart.length;
    domElements.cartCount.textContent = count;
}

// Update cart UI
function updateCartUI() {
    if (!domElements.cartItems || !domElements.cartTotal) return;
    
    let total = 0;
    let itemsHTML = '';
    
    // Add t-shirt items
    tshirtDetailsCart.forEach((item, index) => {
        total += item.price * item.quantity;
        itemsHTML += `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.title}">
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.title}</div>
                    <div class="cart-item-info">
                        ${item.size} | ${item.quantity} × ${item.price.toFixed(2)} L.E
                    </div>
                </div>
                <button class="remove-item" onclick="removeFromCart(${index}, 'tshirt')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    });
    
    // Add custom order items
    customOrderCart.forEach((item, index) => {
        total += item.price * (item.quantity || 1);
        itemsHTML += `
            <div class="cart-item">
                <img src="${item.frontImage || 'assets/images/لابتوب.png'}" 
                     alt="تصميم مخصص"
                     onerror="this.onerror=null;this.src='assets/images/لابتوب.png'">
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.title}</div>
                    <div class="cart-item-info">
                        ${item.size} | ${(item.quantity || 1)} × ${item.price.toFixed(2)} L.E
                    </div>
                </div>
                <button class="remove-item" onclick="removeFromCart(${index}, 'custom')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    });
    
    domElements.cartItems.innerHTML = itemsHTML || '<p style="text-align: center; color: #666;">سلة التسوق فارغة</p>';
    domElements.cartTotal.textContent = total.toFixed(2);
    updateCartCount();
}

// Remove item from cart
function removeFromCart(index, type) {
    if (!confirm('هل أنت متأكد من حذف هذا العنصر من السلة؟')) return;
    
    if (type === 'tshirt') {
        tshirtDetailsCart.splice(index, 1);
        localStorage.setItem(CONFIG.CART_KEYS.TSHIRT, JSON.stringify(tshirtDetailsCart));
    } else {
        customOrderCart.splice(index, 1);
        localStorage.setItem(CONFIG.CART_KEYS.CUSTOM, JSON.stringify(customOrderCart));
    }
    
    updateCartUI();
    
    // Update other tabs/windows
    const event = new Event('storage');
    window.dispatchEvent(event);
}

// Update t-shirt color in real-time
function updateTshirtColor() {
    const color = domElements.tshirtColor.value;
    domElements.colorCode.textContent = color.toUpperCase();
    domElements.tshirtBase.style.backgroundColor = color;
}

// Handle size selection
function selectSize(element) {
    document.querySelectorAll('.size-option').forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
}

// Preview uploaded image
function previewImage(input, type) {
    const previewElement = type === 'front' ? 
        document.getElementById('frontPreview') : 
        document.getElementById('backPreview');
    
    if (input.files && input.files[0]) {
        const file = input.files[0];
        const reader = new FileReader();
        
        reader.onload = function(e) {
            // Show original image in preview
            previewElement.src = e.target.result;
            previewElement.style.display = 'block';
            
            // Update t-shirt design preview if it's the front image
            if (type === 'front') {
                // Create a temporary image to get dimensions
                const img = new Image();
                img.onload = function() {
                    // Set the preview size to fit the t-shirt
                    const maxWidth = 300; // Adjust based on your t-shirt preview size
                    const maxHeight = 400;
                    let width = img.width;
                    let height = img.height;
                    
                    // Calculate new dimensions maintaining aspect ratio
                    if (width > maxWidth || height > maxHeight) {
                        const ratio = Math.min(maxWidth / width, maxHeight / height);
                        width = width * ratio;
                        height = height * ratio;
                    }
                    
                    // Apply the dimensions to the preview
                    domElements.tshirtDesign.style.width = width + 'px';
                    domElements.tshirtDesign.style.height = 'auto';
                    domElements.tshirtDesign.src = e.target.result;
                    domElements.tshirtDesign.style.display = 'block';
                };
                img.src = e.target.result;
            }
        };
        
        reader.readAsDataURL(file);
    }
}

// دالة لضغط الصورة
async function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.7) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                let width = img.width;
                let height = img.height;

                // تغيير الحجم مع الحفاظ على النسبة
                if (width > maxWidth || height > maxHeight) {
                    if (width > height) {
                        height *= maxWidth / width;
                        width = maxWidth;
                    } else {
                        width *= maxHeight / height;
                        height = maxHeight;
                    }
                }

                // إنشاء عنصر canvas لضغط الصورة
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // تحويل الصورة المضغوطة إلى base64
                const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
                resolve(compressedDataUrl);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// Add to cart function
async function addToCart() {
    try {
        console.log('بدء إضافة منتج إلى السلة...');
        
        // التحقق من تهيئة العناصر
        if (!domElements.tshirtColor) {
            console.error('عناصر DOM غير مهيأة بشكل صحيح');
            showToast('حدث خطأ في تهيئة الصفحة. يرجى تحديث الصفحة والمحاولة مرة أخرى.');
            return;
        }
        
        // الحصول على قيم النموذج مع قيم افتراضية
        const color = domElements.tshirtColor.value || '';
        const size = document.querySelector('.size-option.selected')?.textContent || '';
        const style = document.querySelector('input[name="style"]:checked')?.value || '';
        const season = document.querySelector('input[name="season"]:checked')?.value || '';
        const designDetails = domElements.designDetails?.value || '';
        const frontImage = domElements.frontImage?.files[0];
        const backImage = domElements.backImage?.files[0];
        
        console.log('قيم النموذج:', { color, size, style, season, designDetails, frontImage, backImage });
        
        // التحقق من الحقول المطلوبة
        if (!size) { 
            console.error('لم يتم اختيار المقاس');
            showToast('الرجاء اختيار مقاس التيشرت'); 
            return; 
        }
        if (!style || !season) { 
            console.error('لم يتم اختيار النوع أو الموسم');
            showToast('الرجاء اختيار الاستايل ونوع التيشرت'); 
            return; 
        }
        if (!designDetails.trim()) { 
            console.error('تفاصيل التصميم فارغة');
            showToast('الرجاء إدخال تفاصيل التصميم'); 
            return; 
        }
        if (!frontImage) { 
            console.error('لم يتم رفع صورة أمامية');
            showToast('الرجاء رفع صورة أمامية للتيشرت'); 
            return; 
        }
        
        // معالجة الصور مع ضغطها
        showToast('جاري معالجة الصور...');
        console.log('بدء معالجة الصور...');
        
        let frontImageData, backImageData;
        
        try {
            frontImageData = await compressImage(frontImage);
            console.log('تم ضغط الصورة الأمامية بنجاح');
            
            if (backImage) {
                backImageData = await compressImage(backImage);
                console.log('تم ضغط الصورة الخلفية بنجاح');
            }
        } catch (error) {
            console.error('خطأ في معالجة الصور:', error);
            showToast('حدث خطأ في معالجة الصور. يرجى المحاولة بصور أصغر.');
            return;
        }
        
        // إنشاء كائن الطلب
        const orderData = {
            id: 'custom-' + Date.now(),
            type: 'custom',
            color: color,
            size: size,
            style: style,
            season: season,
            designDetails: designDetails,
            frontImage: frontImageData,
            backImage: backImageData || null,
            price: CONFIG.PRICE,
            quantity: 1,
            timestamp: new Date().toISOString(),
            title: `تيشرت مخصص - ${size} - ${color.toUpperCase()}`  // Add a descriptive title with color
        };
        
        console.log('بيانات الطلب الجاهزة:', orderData);
        
        // الحصول على السلة الحالية
        let customOrders = [];
        try {
            const storedOrders = localStorage.getItem(CONFIG.CART_KEYS.CUSTOM);
            customOrders = storedOrders ? JSON.parse(storedOrders) : [];
            console.log('تم تحميل السلة الحالية. عدد العناصر:', customOrders.length);
        } catch (error) {
            console.error('خطأ في تحميل السلة:', error);
            customOrders = [];
        }
        
        // إضافة الطلب الجديد
        customOrders.push(orderData);
        
        // حفظ الطلبات المحدثة
        try {
            localStorage.setItem(CONFIG.CART_KEYS.CUSTOM, JSON.stringify(customOrders));
            console.log('تم حفظ الطلب في السلة');
            
            // تحديث واجهة المستخدم
            customOrderCart = customOrders;
            updateCartCount();
            updateCartUI();
            
            showToast('تمت إضافة المنتج إلى السلة بنجاح!');
            
            // إعادة التوجيه بعد ثانية ونصف
            setTimeout(() => {
                console.log('إعادة التوجيه إلى صفحة الدفع...');
                window.location.href = 'personaldata.html';
            }, 1500);
            
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                console.error('تجاوز سعة التخزين المحلي');
                showToast('عذراً، لقد تجاوزت سعة التخزين. يرجى حذف بعض العناصر من السلة.');
            } else {
                console.error('خطأ غير متوقع في حفظ السلة:', error);
                showToast('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
            }
        }
        
    } catch (error) {
        console.error('خطأ غير متوقع في addToCart:', error);
        showToast('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
    }
}

// Helper function to read file as data URL
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// Show toast notification
function showToast(message = '') {
    if (!domElements.toast) return;
    
    if (message) {
        domElements.toast.textContent = message;
    }
    
    domElements.toast.classList.add('show');
    
    setTimeout(() => {
        domElements.toast.classList.remove('show');
    }, 3000);
}

// Checkout function
function checkout() {
    const combinedCart = [...tshirtDetailsCart, ...customOrderCart];
    if (combinedCart.length === 0) {
        showToast('سلة التسوق فارغة');
        return;
    }
    
    // Save order summary for checkout page
    const orderSummary = {
        items: combinedCart,
        total: combinedCart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0),
        date: new Date().toISOString()
    };
    
    localStorage.setItem(CONFIG.CART_KEYS.ORDER_SUMMARY, JSON.stringify(orderSummary));
    window.location.href = 'personaldata.html';
}

// Make functions available globally
window.toggleCart = toggleCart;
window.removeFromCart = removeFromCart;
window.checkout = checkout;
window.previewImage = previewImage;
window.selectSize = selectSize;
