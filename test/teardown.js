const mongoose = require('mongoose');

module.exports = async () => {
  // Close database connection if it exists
  if (global.sequelize) {
    try {
      // Drop all tables in the test database
      await global.sequelize.drop();
      // Close the connection
      await global.sequelize.close();
      console.log('Test database connection closed.');
    } catch (error) {
      console.error('Error during test teardown:', error);
      process.exit(1);
    }
  }

  // Clear any remaining timers or async operations
  jest.clearAllTimers();
  
  // Reset any global state
  global.sequelize = null;
  
  // Force garbage collection
  if (global.gc) {
    global.gc();
  }
};
