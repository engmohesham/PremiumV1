const { Sequelize } = require('sequelize');
require('dotenv').config();
require('colors');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'premium_tshirts',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '1234',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    define: {
      timestamps: true,
      underscored: true,
      paranoid: true, // Enable soft deletes
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      freezeTableName: true // Prevent pluralization
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    timezone: '+02:00', // Set timezone to Egypt/Cairo
    dialectOptions: {
      decimalNumbers: true,
      supportBigNumbers: true
    },
    retry: {
      max: 3, // Maximum retry count
      match: [
        /SequelizeConnectionError/,
        /SequelizeConnectionRefusedError/,
        /SequelizeHostNotFoundError/,
        /SequelizeHostNotReachableError/,
        /SequelizeInvalidConnectionError/,
        /SequelizeConnectionTimedOutError/
      ]
    }
  }
);

// Test the connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح'.green);
    return true;
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:'.red, error.original?.message || error.message);
    
    // Provide more detailed error information
    if (error.original) {
      console.error('كود الخطأ:', error.original.code);
      console.error('رقم الخطأ:', error.original.errno);
      console.error('حالة SQL:', error.original.sqlState);
    }
    
    throw error;
  }
};

// Handle connection events
sequelize
  .authenticate()
  .then(() => {
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح'.green);
  })
  .catch(err => {
    console.error('❌ فشل الاتصال بقاعدة البيانات:'.red, err);
  });

module.exports = {
  sequelize,
  testConnection,
  Sequelize // Export Sequelize for model definitions
};
