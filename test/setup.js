const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Setup test database connection
const setupTestDB = async () => {
  // Create a test database connection
  const sequelize = new Sequelize(
    process.env.TEST_DB_NAME || 'test_db',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || 'localhost',
      dialect: 'mysql',
      logging: false, // Disable logging for tests
      define: {
        timestamps: true,
        underscored: true
      }
    }
  );

  // Test the connection
  try {
    await sequelize.authenticate();
    console.log('Test database connection has been established successfully.');
  } catch (error) {
    console.error('Unable to connect to the test database:', error);
    process.exit(1);
  }

  // Set the global sequelize instance
  global.sequelize = sequelize;
};

// Setup function that runs before all tests
module.exports = async () => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  
  // Initialize test database
  await setupTestDB();
  
  // Increase timeout for beforeAll hooks
  jest.setTimeout(30000);
};
