/**
 * تنسيق السعر بإضافة العملة
 * @param {number} price - السعر المراد تنسيقه
 * @param {string} currency - رمز العملة (الافتراضي: SAR)
 * @returns {string} السعر المنسق
 */
export const formatPrice = (price, currency = 'SAR') => {
    return new Intl.NumberFormat('ar-SA', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2
    }).format(price);
};

/**
 * عرض رسالة تنبيه للمستخدم
 * @param {string} message - نص الرسالة
 * @param {string} type - نوع الرسالة (success, error, warning, info)
 * @param {number} duration - مدة عرض الرسالة بالمللي ثانية (الافتراضي: 3000)
 */
export const showAlert = (message, type = 'info', duration = 3000) => {
    // إنشاء عنصر التنبيه
    const alertElement = document.createElement('div');
    alertElement.className = `alert alert-${type} alert-dismissible fade show`;
    alertElement.role = 'alert';
    alertElement.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    // إضافة التنبيه إلى الصفحة
    const container = document.querySelector('.alerts-container') || createAlertsContainer();
    container.appendChild(alertElement);

    // إخفاء التنبيه تلقائياً بعد المدة المحددة
    if (duration > 0) {
        setTimeout(() => {
            alertElement.classList.remove('show');
            setTimeout(() => alertElement.remove(), 150);
        }, duration);
    }

    // إمكانية إغلاق التنبيه يدوياً
    const closeBtn = alertElement.querySelector('.btn-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            alertElement.classList.remove('show');
            setTimeout(() => alertElement.remove(), 150);
        });
    }
};

/**
 * إنشاء حاوية للتنبيهات إذا لم تكن موجودة
 * @returns {HTMLElement} عنصر حاوية التنبيهات
 */
const createAlertsContainer = () => {
    const container = document.createElement('div');
    container.className = 'alerts-container';
    container.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        max-width: 400px;
    `;
    document.body.appendChild(container);
    return container;
};

/**
 * التحقق من صحة البريد الإلكتروني
 * @param {string} email - البريد الإلكتروني للتحقق منه
 * @returns {boolean} صحيح إذا كان البريد الإلكتروني صالحاً
 */
export const isValidEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
};

/**
 * التحقق من صحة كلمة المرور
 * @param {string} password - كلمة المرور للتحقق منها
 * @returns {Object} كائن يحتوي على نتيجة التحقق ورسالة الخطأ
 */
export const validatePassword = (password) => {
    if (password.length < 8) {
        return {
            valid: false,
            message: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل'
        };
    }
    if (!/[A-Z]/.test(password)) {
        return {
            valid: false,
            message: 'يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل'
        };
    }
    if (!/[0-9]/.test(password)) {
        return {
            valid: false,
            message: 'يجب أن تحتوي كلمة المرور على رقم واحد على الأقل'
        };
    }
    return { valid: true };
};

/**
 * الحصول على معلمة من عنوان URL
 * @param {string} name - اسم المعلمة
 * @returns {string|null} قيمة المعلمة أو null إذا لم تكن موجودة
 */
export const getUrlParameter = (name) => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
};

/**
 * إضافة معلمات إلى عنوان URL
 * @param {Object} params - كائن يحتوي على المعلمات المطلوب إضافتها
 * @returns {string} عنوان URL الجديد مع المعلمات المضافة
 */
export const addUrlParameters = (params) => {
    const url = new URL(window.location.href);
    const searchParams = new URLSearchParams(url.search);
    
    for (const [key, value] of Object.entries(params)) {
        searchParams.set(key, value);
    }
    
    url.search = searchParams.toString();
    return url.toString();
};

/**
 * إعادة توجيه المستخدم إلى عنوان URL محدد
 * @param {string} url - عنوان URL الهدف
 * @param {number} delay - التأخير بالمللي ثانية قبل إعادة التوجيه (الافتراضي: 0)
 */
export const redirectTo = (url, delay = 0) => {
    if (delay > 0) {
        setTimeout(() => {
            window.location.href = url;
        }, delay);
    } else {
        window.location.href = url;
    }
};

/**
 * نسخ النص إلى الحافظة
 * @param {string} text - النص المراد نسخه
 * @returns {Promise<boolean>} وعد يحل إلى true إذا تم النسخ بنجاح
 */
export const copyToClipboard = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        console.error('فشل في نسخ النص: ', err);
        return false;
    }
};
