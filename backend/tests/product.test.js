const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Product = require('../models/Product');
const { createToken } = require('../utils/auth');

// بيانات اختبارية
const testProduct = {
  name: 'قميص تجريبي',
  description: 'وصف القميص التجريبي',
  price: 99.99,
  seasons: ['summer', 'winter'],
  stock: 10,
  mainImage: '/uploads/test.jpg'
};

let adminToken;

// قبل تشغيل الاختبارات
beforeAll(async () => {
  // الاتصال بقاعدة بيانات الاختبار
  await mongoose.connect(process.env.MONGO_URI_TEST, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  // إنشاء توكن مسؤول
  adminToken = createToken({ id: 'admin1', role: 'admin' });
});

// بعد كل اختبار
afterEach(async () => {
  await Product.deleteMany();
});

// بعد انتهاء جميع الاختبارات
afterAll(async () => {
  await mongoose.connection.close();
});

describe('نموذج المنتج', () => {
  it('يجب إنشاء منتج جديد بنجاح', async () => {
    const product = new Product(testProduct);
    const savedProduct = await product.save();
    
    expect(savedProduct._id).toBeDefined();
    expect(savedProduct.name).toBe(testProduct.name);
    expect(savedProduct.seasons).toEqual(expect.arrayContaining(['summer', 'winter']));
    expect(savedProduct.status).toBe('متوفر');
  });

  it('يجب أن تفشل عند إنشاء منتج بدون حقول مطلوبة', async () => {
    const product = new Product({ name: 'منتج ناقص' });
    let error;
    
    try {
      await product.save();
    } catch (err) {
      error = err;
    }
    
    expect(error).toBeInstanceOf(mongoose.Error.ValidationError);
  });
});

describe('واجهة برمجة التطبيقات (API)', () => {
  it('يجب الحصول على جميع المنتجات', async () => {
    await Product.create(testProduct);
    
    const res = await request(app)
      .get('/api/v1/products')
      .expect(200);
    
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
  });

  it('يجب إنشاء منتج جديد', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(testProduct)
      .expect(201);
    
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe(testProduct.name);
  });

  it('يجب تحديث منتج موجود', async () => {
    const product = await Product.create(testProduct);
    
    const res = await request(app)
      .put(`/api/v1/products/${product._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stock: 5 })
      .expect(200);
    
    expect(res.body.success).toBe(true);
    expect(res.body.data.stock).toBe(5);
    expect(res.body.data.status).toBe('متوفر');
  });

  it('يجب حذف منتج', async () => {
    const product = await Product.create(testProduct);
    
    await request(app)
      .delete(`/api/v1/products/${product._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    
    const deletedProduct = await Product.findById(product._id);
    expect(deletedProduct).toBeNull();
  });
});
