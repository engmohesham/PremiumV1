const request = require('supertest');
const { sequelize } = require('@backend/config/db');
const { Product } = require('@backend/models/Product');
const app = require('@backend/app');
const { createToken } = require('@backend/utils/auth');

// بيانات اختبارية للمنتج
const testProduct = {
  name: 'تيشيرت صيفي',
  description: 'تيشيرت صيفي مريح',
  price: 99.99,
  stock: 50,
  seasons: ['summer'],
  is_active: true
};

// بيانات المسؤول
const adminUser = {
  id: 1,
  email: 'admin@example.com',
  role: 'admin'
};

// إنشاء توكن وصول
const adminToken = createToken(adminUser);

describe('واجهة برمجة التطبيقات للمنتجات', () => {
  // قبل كل الاختبارات
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // بعد كل اختبار
  afterEach(async () => {
    await Product.destroy({ where: {}, truncate: true });
  });

  // بعد انتهاء جميع الاختبارات
  afterAll(async () => {
    await sequelize.close();
  });

  describe('GET /api/products', () => {
    it('يجب أن يعيد قائمة المنتجات', async () => {
      // إنشاء منتجين للاختبار
      await Product.bulkCreate([
        { ...testProduct, name: 'منتج 1' },
        { ...testProduct, name: 'منتج 2' }
      ]);

      const res = await request(app)
        .get('/api/products')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(Array.isArray(res.body)).toBeTruthy();
      expect(res.body.length).toBe(2);
      expect(res.body[0]).toHaveProperty('id');
      expect(res.body[0]).toHaveProperty('name');
    });
  });

  describe('GET /api/products/:id', () => {
    it('يجب أن يعيد منتجاً واحداً', async () => {
      const product = await Product.create(testProduct);
      
      const res = await request(app)
        .get(`/api/products/${product.id}`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(res.body).toHaveProperty('id', product.id);
      expect(res.body).toHaveProperty('name', testProduct.name);
    });

    it('يجب أن يعيد خطأ 404 إذا لم يتم العثور على المنتج', async () => {
      const res = await request(app)
        .get('/api/products/999999')
        .expect('Content-Type', /json/)
        .expect(404);

      expect(res.body).toHaveProperty('message', 'المنتج غير موجود');
    });
  });

  describe('POST /api/products', () => {
    it('يجب أن يقوم المسؤول بإنشاء منتج جديد', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(testProduct)
        .expect('Content-Type', /json/)
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('name', testProduct.name);
      expect(res.body).toHaveProperty('price', testProduct.price.toString());
    });

    it('يجب أن يرفض طلب إنشاء منتج بدون مصادقة', async () => {
      const res = await request(app)
        .post('/api/products')
        .send(testProduct)
        .expect('Content-Type', /json/)
        .expect(401);

      expect(res.body).toHaveProperty('message', 'غير مصرح به - لا يوجد توكن');
    });
  });

  describe('PUT /api/products/:id', () => {
    it('يجب أن يقوم المسؤول بتحديث منتج موجود', async () => {
      const product = await Product.create(testProduct);
      const updatedData = { name: 'منتج محدث', price: 149.99 };

      const res = await request(app)
        .put(`/api/products/${product.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updatedData)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(res.body).toHaveProperty('name', updatedData.name);
      expect(res.body).toHaveProperty('price', updatedData.price.toString());
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('يجب أن يقوم المسؤول بحذف منتج', async () => {
      const product = await Product.create(testProduct);

      await request(app)
        .delete(`/api/products/${product.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      // التحقق من حذف المنتج
      const deletedProduct = await Product.findByPk(product.id);
      expect(deletedProduct).toBeNull();
    });
  });
});
