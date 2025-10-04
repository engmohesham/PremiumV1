const { chromium } = require('playwright');
const { expect } = require('@playwright/test');
const { sequelize } = require('@backend/config/db');
const { User } = require('@backend/models/User');
const { Product } = require('@backend/models/Product');
const { createToken } = require('@backend/utils/auth');

// بيانات اختبارية
const adminCredentials = {
  email: 'admin@example.com',
  password: 'admin123',
  role: 'admin'
};

const testProduct = {
  name: 'تيشيرت اختباري',
  description: 'وصف المنتج الاختباري',
  price: 99.99,
  stock: 100,
  seasons: ['summer'],
  is_active: true
};

describe('واجهة إدارة المنتجات', () => {
  let browser;
  let page;
  let baseUrl = 'http://localhost:3000';

  beforeAll(async () => {
    // مزامنة قاعدة البيانات وإنشاء مستخدم مسؤول
    await sequelize.sync({ force: true });
    
    // إنشاء مستخدم مسؤول
    const admin = await User.create({
      name: 'مدير النظام',
      email: adminCredentials.email,
      password: adminCredentials.password,
      role: 'admin'
    });

    // إنشاء بعض المنتجات للاختبار
    await Product.bulkCreate([
      { ...testProduct, name: 'منتج 1' },
      { ...testProduct, name: 'منتج 2' },
      { ...testProduct, name: 'منتج شتوي', seasons: ['winter'] }
    ]);

    // بدء المتصفح
    browser = await chromium.launch({
      headless: process.env.HEADLESS !== 'false',
      slowMo: process.env.SLOWMO ? parseInt(process.env.SLOWMO) : 0
    });
    
    const context = await browser.newContext();
    page = await context.newPage();
  });

  afterAll(async () => {
    // إغلاق المتصفح
    if (browser) {
      await browser.close();
    }
    
    // تنظيف قاعدة البيانات
    await sequelize.close();
  });

  const loginAsAdmin = async () => {
    await page.goto(`${baseUrl}/admin/login`);
    await page.fill('input[name="email"]', adminCredentials.email);
    await page.fill('input[name="password"]', adminCredentials.password);
    await page.click('button[type="submit"]');
    await page.waitForNavigation();
  };

  describe('صفحة قائمة المنتجات', () => {
    beforeEach(async () => {
      await loginAsAdmin();
      await page.goto(`${baseUrl}/admin/products`);
    });

    it('يجب أن تظهر قائمة المنتجات', async () => {
      await page.waitForSelector('.product-list');
      const productItems = await page.$$('.product-item');
      expect(productItems.length).toBeGreaterThan(0);
    });

    it('يجب أن يظهر زر إضافة منتج جديد', async () => {
      const addButton = await page.$('a[href="/admin/products/new"]');
      expect(addButton).not.toBeNull();
    });
  });

  describe('إضافة منتج جديد', () => {
    beforeEach(async () => {
      await loginAsAdmin();
      await page.goto(`${baseUrl}/admin/products/new`);
    });

    it('يجب أن يسمح بإضافة منتج جديد', async () => {
      // ملء نموذج إضافة منتج
      await page.fill('input[name="name"]', 'منتج جديد');
      await page.fill('textarea[name="description"]', 'وصف المنتج الجديد');
      await page.fill('input[name="price"]', '149.99');
      await page.fill('input[name="stock"]', '50');
      
      // اختيار المواسم
      await page.check('input[name="seasons"][value="summer"]');
      
      // النقر على زر الحفظ
      await page.click('button[type="submit"]');
      
      // الانتظار للانتقال إلى صفحة المنتجات
      await page.waitForNavigation();
      
      // التحقق من ظهور رسالة النجاح
      const successMessage = await page.$('.alert-success');
      expect(successMessage).not.toBeNull();
    });
  });

  describe('تعديل منتج', () => {
    let productId;

    beforeEach(async () => {
      await loginAsAdmin();
      
      // إنشاء منتج للتعديل
      const product = await Product.create({
        ...testProduct,
        name: 'منتج للتعديل'
      });
      productId = product.id;
      
      await page.goto(`${baseUrl}/admin/products/${productId}/edit`);
    });

    it('يجب أن يسمح بتعديل المنتج', async () => {
      // تعديل البيانات
      await page.fill('input[name="name"]', 'منتج معدل');
      await page.click('button[type="submit"]');
      
      // الانتظار للانتقال إلى صفحة المنتجات
      await page.waitForNavigation();
      
      // التحقق من ظهور رسالة النجاح
      const successMessage = await page.$('.alert-success');
      expect(successMessage).not.toBeNull();
    });
  });

  describe('حذف منتج', () => {
    let productId;

    beforeEach(async () => {
      await loginAsAdmin();
      
      // إنشاء منتج للحذف
      const product = await Product.create({
        ...testProduct,
        name: 'منتج للحذف'
      });
      productId = product.id;
      
      await page.goto(`${baseUrl}/admin/products`);
    });

    it('يجب أن يطلب تأكيداً قبل الحذف', async () => {
      // النقر على زر الحذف
      const deleteButton = await page.$(`button[data-product-id="${productId}"][data-action="delete"]`);
      await deleteButton.click();
      
      // التحقق من ظهور نافذة التأكيد
      const confirmDialog = await page.$('.modal-dialog');
      expect(confirmDialog).not.toBeNull();
      
      // إلغاء الحذف
      const cancelButton = await page.$('.modal-dialog .btn-secondary');
      await cancelButton.click();
    });
  });

  describe('تصفية المنتجات', () => {
    beforeEach(async () => {
      await loginAsAdmin();
      await page.goto(`${baseUrl}/admin/products`);
    });

    it('يجب أن يسمح بتصفية المنتجات حسب الموسم', async () => {
      // اختيار تصفية حسب الموسم الشتوي
      await page.selectOption('select[name="season"]', 'winter');
      
      // النقر على زر التصفية
      await page.click('button[type="submit"]');
      
      // الانتظار لتحديث القائمة
      await page.waitForTimeout(1000);
      
      // التحقق من ظهور المنتجات المصفاة فقط
      const productItems = await page.$$('.product-item');
      expect(productItems.length).toBe(1); // يجب أن يكون هناك منتج شتوي واحد فقط
    });
  });
});
