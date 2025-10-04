const express = require('express');
const path = require('path');
const cors = require('cors');
const colors = require('colors');
const { testConnection } = require('./backend/config/database');
const { syncDatabase } = require('./backend/models');
const ErrorResponse = require('./backend/utils/errorResponse');
const fileUpload = require('express-fileupload');

// Load environment variables
require('dotenv').config({ path: './config/config.env' });

const app = express();
const PORT = process.env.PORT || 3000;

// Test database connection on startup
const initializeDatabase = async () => {
  try {
    await testConnection();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح'.green);
    // Sync database schema
    await syncDatabase({ alter: true });
  } catch (error) {
    console.error('❌ فشل تهيئة قاعدة البيانات:'.red, error.message);
    process.exit(1);
  }
};

// Initialize database connection
initializeDatabase();

// Enable file uploading
app.use(fileUpload());

// Enable CORS with additional options
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Body Parser
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Set security HTTP headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, 'frontend'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
    }
  }
}));

// API Routes
const authRoutes = require('./backend/routes/auth');
const productRoutes = require('./backend/routes/products');
const orderRoutes = require('./backend/routes/orders');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Test API route
app.get('/api/test', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'واجهة برمجة التطبيقات تعمل بنجاح',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'frontend', 'build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'frontend', 'build', 'index.html'));
  });
}

// Handle 404 - Not Found
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'لم يتم العثور على الصفحة المطلوبة',
    error: {
      code: 404,
      message: 'الرابط غير صحيح أو غير موجود'
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  // Default error values
  let error = { ...err };
  error.message = err.message;
  
  // Handle Sequelize validation errors
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    const message = 'خطأ في التحقق من صحة البيانات';
    error = new ErrorResponse(message, 400);
    error.errors = err.errors.map(e => ({
      field: e.path,
      message: e.message
    }));
  }
  
  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'رمز غير صالح';
    error = new ErrorResponse(message, 401);
  }
  
  // Handle JWT expired error
  if (err.name === 'TokenExpiredError') {
    const message = 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى';
    error = new ErrorResponse(message, 401);
  }
  
  // Handle Sequelize database errors
  if (err.name === 'SequelizeDatabaseError') {
    const message = 'حدث خطأ في قاعدة البيانات';
    error = new ErrorResponse(message, 500);
  }
  
  // Handle 404 errors
  if (err.name === 'SequelizeEmptyResultError') {
    const message = 'لم يتم العثور على المورد المطلوب';
    error = new ErrorResponse(message, 404);
  }
  
  // Send error response
  res.status(error.statusCode || 500).json({
    success: false,
    error: {
      message: error.message || 'حدث خطأ في الخادم',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
      ...(error.errors && { errors: error.errors })
    }
  });
});

const server = app.listen(
  PORT,
  console.log(`✅ الخادم يعمل على المنفذ ${PORT} في وضع ${process.env.NODE_ENV || 'development'}`.cyan.bold)
);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.error(`❌ خطأ: ${err.message}`.red);
  // Close server & exit process
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`❌ خطأ غير معالج: ${err.message}`.red);
  // Close server & exit process
  server.close(() => process.exit(1));
});

module.exports = server;
