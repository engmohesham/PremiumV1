import api from './api.js';
import { showAlert, formatPrice } from './utils.js';

export const tshirtCustomizer = {
    // عناصر واجهة المستخدم
    elements: {
        tshirtView: null,
        colorSelect: null,
        sizeSelect: null,
        styleSelect: null,
        frontDesignInput: null,
        backDesignInput: null,
        previewFront: null,
        previewBack: null,
        addToCartBtn: null,
        priceDisplay: null
    },

    // بيانات القميص
    tshirtData: {
        color: 'white',
        size: 'M',
        style: 'slim',
        frontDesign: null,
        backDesign: null,
        price: 99.99
    },

    // تهيئة المُخصِّص
    init() {
        this.cacheElements();
        this.bindEvents();
        this.updatePreview();
        this.updatePrice();
    },

    // تخزين عناصر واجهة المستخدم
    cacheElements() {
        this.elements = {
            tshirtView: document.querySelector('.tshirt-view'),
            colorSelect: document.querySelector('#color-select'),
            sizeSelect: document.querySelector('#size-select'),
            styleSelect: document.querySelector('#style-select'),
            frontDesignInput: document.querySelector('#front-design'),
            backDesignInput: document.querySelector('#back-design'),
            previewFront: document.querySelector('.preview-front'),
            previewBack: document.querySelector('.preview-back'),
            addToCartBtn: document.querySelector('#add-to-cart'),
            priceDisplay: document.querySelector('#tshirt-price')
        };
    },

    // ربط الأحداث
    bindEvents() {
        const { colorSelect, sizeSelect, styleSelect, frontDesignInput, backDesignInput, addToCartBtn } = this.elements;

        if (colorSelect) colorSelect.addEventListener('change', (e) => this.onColorChange(e));
        if (sizeSelect) sizeSelect.addEventListener('change', (e) => this.onSizeChange(e));
        if (styleSelect) styleSelect.addEventListener('change', (e) => this.onStyleChange(e));
        if (frontDesignInput) frontDesignInput.addEventListener('change', (e) => this.onDesignChange(e, 'front'));
        if (backDesignInput) backDesignInput.addEventListener('change', (e) => this.onDesignChange(e, 'back'));
        if (addToCartBtn) addToCartBtn.addEventListener('click', () => this.addToCart());
    },

    // معالجة تغيير اللون
    onColorChange(e) {
        this.tshirtData.color = e.target.value;
        this.updatePreview();
    },

    // معالجة تغيير الحجم
    onSizeChange(e) {
        this.tshirtData.size = e.target.value;
    },

    // معالجة تغيير النمط
    onStyleChange(e) {
        this.tshirtData.style = e.target.value;
        this.updatePreview();
    },

    // معالجة تحميل التصميم
    onDesignChange(e, side) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.tshirtData[`${side}Design`] = event.target.result;
            this.updatePreview();
            this.uploadDesign(file, side);
        };
        reader.readAsDataURL(file);
    },

    // رفع التصميم إلى الخادم
    async uploadDesign(file, side) {
        try {
            const formData = new FormData();
            formData.append('image', file);
            formData.append('side', side);

            const response = await fetch(api.products.uploadImage, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: formData
            });

            if (!response.ok) {
                throw new Error('فشل في تحميل التصميم');
            }

            const data = await response.json();
            this.tshirtData[`${side}DesignUrl`] = data.imageUrl;
            return data.imageUrl;
        } catch (error) {
            console.error('خطأ في تحميل التصميم:', error);
            showAlert('حدث خطأ أثناء تحميل التصميم', 'error');
            throw error;
        }
    },

    // تحديث معاينة القميص
    updatePreview() {
        const { tshirtView, previewFront, previewBack } = this.elements;
        const { color, frontDesign, backDesign } = this.tshirtData;

        // تحديث لون القميص
        if (tshirtView) {
            tshirtView.style.backgroundColor = color;
        }

        // تحديث معاينة الواجهة الأمامية
        if (previewFront) {
            previewFront.style.backgroundImage = frontDesign ? `url(${frontDesign})` : 'none';
        }

        // تحديث معاينة الواجهة الخلفية
        if (previewBack) {
            previewBack.style.backgroundImage = backDesign ? `url(${backDesign})` : 'none';
        }
    },

    // تحديث السعر
    updatePrice() {
        const { priceDisplay } = this.elements;
        if (priceDisplay) {
            priceDisplay.textContent = formatPrice(this.tshirtData.price);
        }
    },

    // إضافة إلى السلة
    async addToCart() {
        try {
            // التحقق من وجود تصميم على الأقل
            if (!this.tshirtData.frontDesign && !this.tshirtData.backDesign) {
                showAlert('الرجاء إضافة تصميم للواجهة الأمامية أو الخلفية', 'warning');
                return;
            }

            // إنشاء منتج مخصص
            const productData = {
                name: `قميص مخصص - ${this.tshirtData.color} - ${this.tshirtData.size}`,
                description: 'قميص مخصص التصميم',
                price: this.tshirtData.price,
                size: this.tshirtData.size,
                style: this.tshirtData.style,
                color: this.tshirtData.color,
                isCustom: true,
                frontImage: this.tshirtData.frontDesignUrl || this.tshirtData.frontDesign,
                backImage: this.tshirtData.backDesignUrl || this.tshirtData.backDesign,
                quantity: 1
            };

            // إضافة المنتج إلى السلة
            const cart = createCart();
            cart.addToCart(productData);

            showAlert('تمت إضافة القميص إلى السلة', 'success');
            
            // إعادة تعيين النموذج
            this.resetForm();
        } catch (error) {
            console.error('خطأ في إضافة المنتج إلى السلة:', error);
            showAlert('حدث خطأ أثناء إضافة المنتج إلى السلة', 'error');
        }
    },

    // إعادة تعيين النموذج
    resetForm() {
        this.tshirtData = {
            color: 'white',
            size: 'M',
            style: 'slim',
            frontDesign: null,
            backDesign: null,
            price: 99.99
        };

        // إعادة تعيين حقول الإدخال
        if (this.elements.colorSelect) this.elements.colorSelect.value = 'white';
        if (this.elements.sizeSelect) this.elements.sizeSelect.value = 'M';
        if (this.elements.styleSelect) this.elements.styleSelect.value = 'slim';
        if (this.elements.frontDesignInput) this.elements.frontDesignInput.value = '';
        if (this.elements.backDesignInput) this.elements.backDesignInput.value = '';

        // تحديث المعاينة
        this.updatePreview();
    }
};

// تصدير كائن tshirtCustomizer
// export default tshirtCustomizer;
