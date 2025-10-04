// متغيرات التطبيق
const API_BASE_URL = 'http://localhost:3000/api';
let products = [];
let currentProductId = null;
let isEditMode = false;

// عناصر واجهة المستخدم
const elements = {
    // حقول النموذج
    productForm: document.getElementById('productForm'),
    productIdInput: document.getElementById('productId'),
    productNameInput: document.getElementById('productName'),
    productPriceInput: document.getElementById('productPrice'),
    productStockInput: document.getElementById('productStock'),
    productDescriptionInput: document.getElementById('productDescription'),
    
    // أزرار النموذج
    saveBtn: document.getElementById('saveBtn'),
    cancelBtn: document.getElementById('cancelBtn'),
    
    // حقول تحميل الصور
    mainImageInput: document.getElementById('mainImage'),
    backImageInput: document.getElementById('backImage'),
    sideImageInput: document.getElementById('sideImage'),
    materialImageInput: document.getElementById('materialImage'),
    mainImagePreview: document.getElementById('mainImagePreview'),
    backImagePreview: document.getElementById('backImagePreview'),
    sideImagePreview: document.getElementById('sideImagePreview'),
    materialImagePreview: document.getElementById('materialImagePreview'),
    
    // عناصر أخرى
    formTitle: document.getElementById('formTitle'),
    productFormContainer: document.getElementById('productFormContainer'),
    productsGrid: document.getElementById('productsList'),
    addProductBtn: document.getElementById('addProductBtn'),
    searchInput: document.getElementById('searchInput'),
    
    // عناصر نافذة حذف المنتج
    deleteModal: document.getElementById('deleteModal'),
    confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
    cancelDeleteBtn: document.getElementById('cancelDeleteBtn')
};

// التحقق من وجود العناصر المطلوبة
function checkRequiredElements() {
    const requiredElements = [
        'productForm', 'productFormContainer', 'productsList',
        'addProductBtn', 'cancelBtn', 'deleteModal'
    ];
    
    const missingElements = [];
    
    requiredElements.forEach(id => {
        if (!document.getElementById(id)) {
            missingElements.push(id);
        }
    });
    
    if (missingElements.length > 0) {
        console.error('العناصر المفقودة في الصفحة:', missingElements);
        return false;
    }
    
    return true;
}

// تهيئة التطبيق
function initializeApp() {
    if (!checkRequiredElements()) {
        console.error('لا يمكن بدء التطبيق بسبب عدم وجود عناصر مطلوبة');
        return;
    }
    
    try {
        setupEventListeners();
        loadProducts();
        console.log('تم تحميل لوحة التحكم بنجاح');
    } catch (error) {
        console.error('حدث خطأ أثناء تحميل لوحة التحكم:', error);
    }
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    console.log('جاري إعداد مستمعي الأحداث...');
    
    // إضافة مستمع حدث لزر إضافة منتج جديد
    if (elements.addProductBtn) {
        elements.addProductBtn.addEventListener('click', showAddForm);
        console.log('تم إضافة مستمع حدث لزر إضافة منتج جديد');
    }
    
    // إضافة مستمع حدث لنموذج المنتج
    if (elements.productForm) {
        elements.productForm.addEventListener('submit', handleFormSubmit);
        console.log('تم إضافة مستمع حدث لنموذج المنتج');
    }
    
    // إضافة مستمع حدث لزر الإلغاء
    if (elements.cancelBtn) {
        elements.cancelBtn.addEventListener('click', hideForm);
    }
    
    // إضافة مستمعات الأحداث لأزرار الحذف
    if (elements.confirmDeleteBtn && elements.cancelDeleteBtn) {
        elements.confirmDeleteBtn.addEventListener('click', confirmDelete);
        elements.cancelDeleteBtn.addEventListener('click', hideDeleteModal);
    }
    
    // إضافة مستمعات الأحداث لحقول تحميل الصور
    if (elements.mainImageInput && elements.mainImagePreview) {
        document.getElementById('mainImageBox').addEventListener('click', () => elements.mainImageInput.click());
        elements.mainImageInput.addEventListener('change', (e) => handleImageUpload(e, elements.mainImagePreview, 'mainImageBox'));
    }
    if (elements.backImageInput && elements.backImagePreview) {
        document.getElementById('backImageBox').addEventListener('click', () => elements.backImageInput.click());
        elements.backImageInput.addEventListener('change', (e) => handleImageUpload(e, elements.backImagePreview, 'backImageBox'));
    }
    if (elements.sideImageInput && elements.sideImagePreview) {
        document.getElementById('sideImageBox').addEventListener('click', () => elements.sideImageInput.click());
        elements.sideImageInput.addEventListener('change', (e) => handleImageUpload(e, elements.sideImagePreview, 'sideImageBox'));
    }
    if (elements.materialImageInput && elements.materialImagePreview) {
        document.getElementById('materialImageBox').addEventListener('click', () => elements.materialImageInput.click());
        elements.materialImageInput.addEventListener('change', (e) => handleImageUpload(e, elements.materialImagePreview, 'materialImageBox'));
    }
    
    // إضافة مستمع حدث لحقل البحث
    if (elements.searchInput) {
        elements.searchInput.addEventListener('input', debounce(handleSearch, 300));
        elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSearch();
        });
    }
}

// بدء التطبيق عند تحميل الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

// تحميل المنتجات من الخادم
async function loadProducts() {
    try {
        const response = await fetch(`${API_BASE_URL}/products`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) throw new Error(`فشل في تحميل المنتجات: ${response.statusText}`);
        
        const results = await response.json();

        // --- DEBUGGING START ---
        console.log('Server Response:', results);
        // --- DEBUGGING END ---

        // Defensive check to ensure products is an array
        if (results && Array.isArray(results.data)) {
            products = results.data;
        } else {
            console.warn('Warning: Server response did not contain a data array. Defaulting to empty array.', results);
            products = [];
        }

        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
        showNotification('حدث خطأ أثناء تحميل المنتجات', 'error');
    }
}

// عرض المنتجات في الشبكة
function displayProducts(productsToDisplay) {
    if (!productsToDisplay || productsToDisplay.length === 0) {
        elements.productsGrid.innerHTML = `
            <div class="no-products">
                <i class="fas fa-box-open"></i>
                <p>لا توجد منتجات مطابقة للبحث</p>
            </div>
        `;
        return;
    }

    elements.productsGrid.innerHTML = productsToDisplay.map(product => `
        <div class="product-card" data-id="${product.id}">
            <div class="product-image">
                <img src="${product.mainImage || 'assets/images/default-product.png'}" alt="${product.name}">
                <div class="product-actions">
                    <button class="btn-icon" onclick="editProduct('${product.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon danger" onclick="showDeleteModal('${product.id}')" title="حذف">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <div class="product-meta">
                    <span class="price">${product.price} L.E</span>
                    <span class="stock ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                        ${product.stock > 0 ? `متوفر (${product.stock})` : 'نفذت الكمية'}
                    </span>
                </div>
                <p class="description">${product.description}</p>
            </div>
        </div>
    `).join('');
}

// معالجة إرسال النموذج (إضافة/تعديل منتج)
async function handleFormSubmit(e) {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    try {
        const formData = new FormData();
        
        // إضافة بيانات النموذج
        formData.append('name', elements.productNameInput.value);
        formData.append('price', elements.productPriceInput.value);
        formData.append('stock', elements.productStockInput.value);
        formData.append('description', elements.productDescriptionInput.value);
        
        // إضافة الصور
        if (elements.mainImageInput.files[0]) {
            formData.append('mainImage', elements.mainImageInput.files[0]);
        }
        if (elements.backImageInput.files[0]) {
            formData.append('backImage', elements.backImageInput.files[0]);
        }
        if (elements.sideImageInput.files[0]) {
            formData.append('sideImage', elements.sideImageInput.files[0]);
        }
        if (elements.materialImageInput.files[0]) {
            formData.append('materialImage', elements.materialImageInput.files[0]);
        }
        
        const url = isEditMode ? `${API_BASE_URL}/products/${currentProductId}` : `${API_BASE_URL}/products`;
        const method = isEditMode ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            body: formData,
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error.message || 'فشل في حفظ المنتج');
        }
        
        showNotification('تم حفظ المنتج بنجاح', 'success');
        hideForm();
        loadProducts();
        
    } catch (error) {
        console.error('Error saving product:', error);
        showNotification(error.message || 'حدث خطأ أثناء حفظ المنتج', 'error');
    }
}

// حذف المنتج
async function deleteProduct(productId) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) throw new Error('فشل في حذف المنتج');
        
        showNotification('تم حذف المنتج بنجاح', 'success');
        loadProducts();
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('حدث خطأ أثناء حذف المنتج', 'error');
    }
}

// البحث عن المنتجات
function handleSearch() {
    const searchTerm = elements.searchInput.value.trim().toLowerCase();
    
    if (!searchTerm) {
        displayProducts(products);
        return;
    }
    
    const filteredProducts = products.filter(product => 
        product.name.toLowerCase().includes(searchTerm) ||
        (product.description && product.description.toLowerCase().includes(searchTerm))
    );
    
    displayProducts(filteredProducts);
}

// وظائف مساعدة
function resetValidation() {
    // إزالة جميع رسائل الخطأ السابقة
    const errorMessages = document.querySelectorAll('.error-message');
    errorMessages.forEach(msg => msg.remove());
    
    // إزالة صنف الخطأ من جميع حقول الإدخال
    const errorInputs = document.querySelectorAll('.form-group .error');
    errorInputs.forEach(input => input.classList.remove('error'));
}

function validateForm() {
    // إعادة تعيين رسائل الخطأ
    resetValidation();
    
    let isValid = true;
    
    // التحقق من اسم المنتج
    if (!elements.productNameInput.value.trim()) {
        showError(elements.productNameInput, 'يرجى إدخال اسم المنتج');
        isValid = false;
    }
    
    // التحقق من السعر
    if (!elements.productPriceInput.value || parseFloat(elements.productPriceInput.value) <= 0) {
        showError(elements.productPriceInput, 'يرجى إدخال سعر صحيح');
        isValid = false;
    }
    
    // التحقق من الكمية المتاحة
    if (!elements.productStockInput.value || parseInt(elements.productStockInput.value) < 0) {
        showError(elements.productStockInput, 'يرجى إدخال كمية صحيحة');
        isValid = false;
    }
    
    return isValid;
}

function showError(input, message) {
    // إنشاء عنصر رسالة الخطأ إذا لم يكن موجودًا
    let errorElement = input.nextElementSibling;
    if (!errorElement || !errorElement.classList.contains('error-message')) {
        errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        input.parentNode.insertBefore(errorElement, input.nextSibling);
    }
    
    // تعيين نص رسالة الخطأ وإظهارها
    errorElement.textContent = message;
    errorElement.style.display = 'block';
    
    // إضافة صنف الخطأ لحقل الإدخال
    input.classList.add('error');
    
    // إزالة صنف الخطأ عند تصحيح الحقل
    input.addEventListener('input', function onInput() {
        input.classList.remove('error');
        errorElement.style.display = 'none';
        input.removeEventListener('input', onInput);
    }, { once: true });
}

function showNotification(message, type = 'info') {
    // تنفيذ عرض الإشعار
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// وظائف خاصة بالمنتجات
async function editProduct(productId) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) throw new Error('فشل في تحميل بيانات المنتج');
        
        const responseData = await response.json();
        const product = responseData.data; // Correctly extract product from the data property
        
        // تعبئة النموذج ببيانات المنتج
        currentProductId = product.id;
        isEditMode = true;
        
        elements.productIdInput.value = product.id;
        elements.productNameInput.value = product.name;
        elements.productPriceInput.value = product.price;
        elements.productStockInput.value = product.stock;
        elements.productDescriptionInput.value = product.description || '';
        
        // تعيين معاينات الصور
        if (product.mainImage) elements.mainImagePreview.src = product.mainImage;
        if (product.backImage) elements.backImagePreview.src = product.backImage;
        if (product.sideImage) elements.sideImagePreview.src = product.sideImage;
        if (product.materialImage) elements.materialImagePreview.src = product.materialImage;
        
        // عرض النموذج
        showForm();
        
    } catch (error) {
        console.error('Error loading product:', error);
        showNotification('حدث خطأ أثناء تحميل بيانات المنتج', 'error');
    }
}

function showDeleteModal(productId) {
    currentProductId = productId;
    elements.deleteModal.style.display = 'flex';
}

function hideDeleteModal() {
    elements.deleteModal.style.display = 'none';
    currentProductId = null;
}

async function confirmDelete() {
    if (!currentProductId) return;
    
    try {
        await deleteProduct(currentProductId);
        hideDeleteModal();
    } catch (error) {
        console.error('Error confirming delete:', error);
        showNotification('حدث خطأ أثناء حذف المنتج', 'error');
    }
}

function showAddForm() {
    // تعيين حالة التحرير إلى false
    isEditMode = false;
    
    // إعادة تعيين النموذج
    elements.productForm.reset();
    
    // تعيين عنوان النموذج
    document.getElementById('formTitle').textContent = 'إضافة منتج جديد';
    
    // إعادة تعيين معرف المنتج
    elements.productIdInput.value = '';
    currentProductId = null;
    
    // إعادة تعيين معاينات الصور
    if (elements.mainImagePreview) elements.mainImagePreview.src = '';
    if (elements.backImagePreview) elements.backImagePreview.src = '';
    if (elements.sideImagePreview) elements.sideImagePreview.src = '';
    if (elements.materialImagePreview) elements.materialImagePreview.src = '';
    
    // إظهار النموذج
    showForm();
    
    // التمرير لأعلى النموذج
    elements.productFormContainer.scrollIntoView({ behavior: 'smooth' });
}

function showForm() {
    if (elements.productFormContainer) {
        elements.productFormContainer.style.display = 'block';
        // إضافة فئة active للتحريك
        setTimeout(() => {
            elements.productFormContainer.classList.add('active');
        }, 10);
    }
}

function hideForm() {
    if (elements.productFormContainer) {
        elements.productFormContainer.classList.remove('active');
        // الانتظار حتى تنتهي الحركة قبل إخفاء النموذج
        setTimeout(() => {
            elements.productFormContainer.style.display = 'none';
            // إعادة تعيين النموذج
            elements.productForm.reset();
        }, 300);
    }
}

function handleImageUpload(event, previewElement, boxId) {
    const file = event.target.files[0];
    if (!file) return;
    
    // التحقق من نوع الملف
    if (!file.type.match('image.*')) {
        showNotification('الرجاء تحميل ملف صورة صالح', 'error');
        return;
    }
    
    // التحقق من حجم الملف (5 ميجابايت كحد أقصى)
    if (file.size > 5 * 1024 * 1024) {
        showNotification('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت', 'error');
        return;
    }
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        // عرض معاينة الصورة
        previewElement.src = e.target.result;
        previewElement.style.display = 'block';
        
        // إخفاء الأيقونة والنص
        const box = document.getElementById(boxId);
        if (box) {
            const icon = box.querySelector('i');
            const text = box.querySelector('span');
            if (icon) icon.style.display = 'none';
            if (text) text.style.display = 'none';
        }
    };
    
    reader.onerror = function() {
        showNotification('حدث خطأ أثناء قراءة الملف', 'error');
    };
    
    reader.readAsDataURL(file);
}

// دالة مساعدة لإضافة تأخير للبحث (Debounce)
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// جعل الدوال متاحة عالميًا
window.editProduct = editProduct;
window.showDeleteModal = showDeleteModal;
