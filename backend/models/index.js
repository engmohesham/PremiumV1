const { sequelize, Sequelize } = require('../config/database');
const path = require('path');
const fs = require('fs');

const db = {};
const basename = path.basename(__filename);

// Import all models dynamically
fs.readdirSync(__dirname)
  .filter(file => {
    return (
      file.indexOf('.') !== 0 &&
      file !== basename &&
      file.slice(-3) === '.js' &&
      file.indexOf('.test.js') === -1
    );
  })
  .forEach(file => {
    const model = require(path.join(__dirname, file))(sequelize, Sequelize.DataTypes);
    db[model.name] = model;
  });

// Set up associations if the associate method exists on the model
Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// Add sequelize and Sequelize to the db object
db.sequelize = sequelize;
db.Sequelize = Sequelize;

// Test database connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح'.green);
    return true;
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:'.red, error.message);
    throw error;
  }
};

// Sync database
const syncDatabase = async (options = {}) => {
  try {
    await sequelize.sync(options);
    const message = options.force ? 'إعادة إنشاء' : (options.alter ? 'تحديث' : 'مزامنة');
    console.log(`✅ تم ${message} قاعدة البيانات بنجاح`.green);
    return true;
  } catch (error) {
    console.error('❌ فشل في مزامنة قاعدة البيانات:'.red, error.message);
    throw error;
  }
};

// Add utility methods
db.testConnection = testConnection;
db.syncDatabase = syncDatabase;

module.exports = db;
