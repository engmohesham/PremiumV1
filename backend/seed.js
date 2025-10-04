const db = require('./models');
const { hashPassword } = require('./utils/auth');

async function seedDatabase() {
  try {
    console.log('🚀 Starting database seeding...');
    
    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await db.sequelize.sync({ force: true });
    
    // Reset auto-increment counters
    await db.sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    await Promise.all([
      db.sequelize.query('TRUNCATE TABLE categories'),
      db.sequelize.query('TRUNCATE TABLE products')
    ]);
    await db.sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    
    console.log('✅ Database connected and cleared');

    // 1. Create Categories
    console.log('🏷️ Creating categories...');
    const categories = await db.Category.bulkCreate([
      {
        name: 'تيشيرتات رجالي',
        slug: 'mens-tshirts',
        description: 'تشكيلة من التيشيرتات الرجالية الأنيقة',
        isActive: true,
        displayOrder: 1
      },
      {
        name: 'تيشيرتات حريمي',
        slug: 'womens-tshirts',
        description: 'أحدث موديلات التيشيرتات النسائية',
        isActive: true,
        displayOrder: 2
      },
      {
        name: 'تيشيرتات أطفال',
        slug: 'kids-tshirts',
        description: 'تيشيرتات مريحة وعصرية للأطفال',
        isActive: true,
        displayOrder: 3
      },
      {
        name: 'تيشيرتات مخصصة',
        slug: 'custom-tshirts',
        description: 'تيشيرتات مخصصة بتصاميم فريدة',
        isActive: true,
        displayOrder: 4
      }
    ]);
    console.log('✅ Categories created successfully');

    // 2. Create Products
    console.log('👕 Creating products...');
    await db.Product.bulkCreate([
      {
        name: 'تيشيرت أبيض كلاسيك',
        description: 'تيشيرت قطن 100% عالي الجودة',
        price: 199.99,
        category: 'regular',
        size: 'L',
        style: 'slim',
        color: 'أبيض',
        material: 'قطن 100%',
        frontImage: '/images/products/white-front.jpg',
        backImage: '/images/products/white-back.jpg',
        sideImage: '/images/products/white-side.jpg',
        displayImage: '/images/products/white-display.jpg',
        stock: 50,
        isActive: true,
        categoryId: 1
      },
      {
        name: 'تيشيرت أسود أنيق',
        description: 'تيشيرت أسود أنيق من القطن العضوي',
        price: 249.99,
        category: 'summer',
        size: 'M',
        style: 'oversize',
        color: 'أسود',
        material: 'قطن عضوي',
        frontImage: '/images/products/black-front.jpg',
        backImage: '/images/products/black-back.jpg',
        sideImage: '/images/products/black-side.jpg',
        displayImage: '/images/products/black-display.jpg',
        stock: 30,
        isActive: true,
        categoryId: 1
      },
      {
        name: 'تيشيرت رمادي فاتح',
        description: 'تيشيرت رمادي فاتح مريح للارتداء اليومي',
        price: 179.99,
        category: 'regular',
        size: 'XL',
        style: 'slim',
        color: 'رمادي',
        material: 'قطن وبوليستر',
        frontImage: '/images/products/gray-front.jpg',
        backImage: '/images/products/gray-back.jpg',
        sideImage: '/images/products/gray-side.jpg',
        displayImage: '/images/products/gray-display.jpg',
        stock: 40,
        isActive: true,
        categoryId: 2
      }
    ]);
    console.log('✅ Products created successfully');

    console.log('🎉 Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    // Close the database connection
    await db.sequelize.close();
  }
}

// Run the seeder
seedDatabase();
