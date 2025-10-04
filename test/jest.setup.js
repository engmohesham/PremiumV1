const request = require('supertest');
const app = require('../backend/app');
const { createToken } = require('../backend/utils/auth');

// إنشاء توكن وهمي للاختبار
const testUser = {
  id: 'testuser123',
  role: 'admin',
  email: 'test@example.com'
};

global.testToken = createToken(testUser);
global.request = request;
global.app = app;
