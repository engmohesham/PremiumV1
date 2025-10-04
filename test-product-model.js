require('dotenv').config();
const path = require('path');

// Load environment variables from the root .env file
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Import models
const { Product, sequelize, testConnection, syncDatabase } = require('./backend/models');

async function testProductModel() {
  try {
    // Test connection
    await testConnection();

    // Sync models without forcing (don't drop tables)
    await syncDatabase(false);

    // Create a test product
    const testProduct = await Product.create({
      name: 'Test T-Shirt',
      description: 'A test product',
      price: 99.99,
      stock: 10,
      seasons: ['summer'],
      mainImage: 'test.jpg',
      sku: 'TEST123',
      isActive: true
    });
    console.log('✅ Test product created:', testProduct.toJSON());

    // Find the test product
    const foundProduct = await Product.findByPk(testProduct.id);
    console.log('✅ Found product:', foundProduct.toJSON());

    // Find all products
    const allProducts = await Product.findAll();
    console.log(`✅ Found ${allProducts.length} products`);

    // Clean up
    await testProduct.destroy({ force: true });
    console.log('✅ Test product deleted');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    // Close the connection
    await sequelize.close();
  }
}

// Run the test
testProductModel();
