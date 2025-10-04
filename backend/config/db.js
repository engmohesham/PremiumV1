const { Sequelize } = require('sequelize');
require('colors'); // Add colors for console output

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
      underscored: true
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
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
    throw error;
  }
};

module.exports = {
  sequelize,
  testConnection
};
