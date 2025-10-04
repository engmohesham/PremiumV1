const { Product } = require('@backend/models/Product');
const { sequelize } = require('@backend/config/db');

// بيانات اختبار المنتج
const testProductData = {
  name: 'تيشيرت صيفي',
  description: 'تيشيرت صيفي مريح',
  price: 99.99,
  stock: 50,
  seasons: ['summer'],
  is_active: true
};

describe('نموذج المنتج (Product Model)', () => {
  // قبل كل شيء، تأكد من اتصال قاعدة البيانات
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // بعد كل اختبار، نظف قاعدة البيانات
  afterEach(async () => {
    await Product.destroy({ where: {}, truncate: true });
  });

  // بعد انتهاء جميع الاختبارات، أغلق الاتصال
  afterAll(async () => {
    await sequelize.close();
  });

  describe('التحقق من صحة البيانات', () => {
    it('يجب إنشاء منتج جديد بنجاح', async () => {
      const product = await Product.create(testProductData);
      
      expect(product).toBeDefined();
      expect(product.id).toBeDefined();
      expect(product.name).toBe(testProductData.name);
      expect(product.price).toBe(parseFloat(testProductData.price));
      expect(product.stock).toBe(testProductData.stock);
      expect(product.seasons).toEqual(testProductData.seasons);
    });

    it('يجب أن يفشل عند عدم إدخال الحقول المطلوبة', async () => {
      const invalidProduct = {
        // name مفقود عمداً
        price: 99.99,
        stock: 50,
        seasons: ['summer']
      };

      await expect(Product.create(invalidProduct)).rejects.toThrow();
    });

    it('يجب أن يقوم بتحديث حالة المنتج تلقائياً بناءً على المخزون', async () => {
      const product = await Product.create({
        ...testProductData,
        stock: 0
      });

      expect(product.is_active).toBe(false);

      // تحديث المخزون إلى قيمة موجبة
      await product.update({ stock: 10 });
      expect(product.is_active).toBe(true);
    });
  });

  describe('طرق المثيل (Instance Methods)', () => {
    it('يجب أن يقلل المخزون بنجاح', async () => {
      const product = await Product.create(testProductData);
      const originalStock = product.stock;
      const quantity = 5;

      await product.decreaseStock(quantity);
      
      expect(product.stock).toBe(originalStock - quantity);
    });

    it('يجب أن يزيد المخزون بنجاح', async () => {
      const product = await Product.create(testProductData);
      const originalStock = product.stock;
      const quantity = 5;

      await product.increaseStock(quantity);
      
      expect(product.stock).toBe(originalStock + quantity);
    });
  });

  describe('الاستعلامات (Queries)', () => {
    beforeEach(async () => {
      // إنشاء بعض المنتجات للاختبار
      await Product.bulkCreate([
        { ...testProductData, price: 50, seasons: ['summer'] },
        { ...testProductData, price: 100, seasons: ['winter'] },
        { ...testProductData, price: 150, seasons: ['summer', 'winter'] }
      ]);
    });

    it('يجب أن يجلب المنتجات حسب الموسم', async () => {
      const summerProducts = await Product.findAll({
        where: {
          seasons: {
            [sequelize.Op.contains]: ['summer']
          }
        }
      });

      expect(summerProducts).toHaveLength(2);
      expect(summerProducts[0].seasons).toContain('summer');
    });

    it('يجب أن يجلب المنتجات المتوفرة فقط', async () => {
      // تعطيل منتج واحد
      await Product.update(
        { is_active: false },
        { where: { price: 100 } }
      );

      const availableProducts = await Product.findAll({
        where: { is_active: true }
      });

      expect(availableProducts).toHaveLength(2);
    });
  });
});
