const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const colors = require('colors'); 
      colors.enable();
const dotenv = require('dotenv');
const { sequelize } = require('./models');
const errorHandler = require('./middleware/error');

// Load env vars
dotenv.config({ path: './.env' });

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const guestOrderRoutes = require('./routes/guestOrderRoutes');
const categoryRoutes = require('./routes/categories');

// Create Express app
const app = express();

// Set static folder with additional options
app.use(express.static(path.join(__dirname, '../frontend'), {
    extensions: ['html', 'htm'],
    index: 'Index.html',
    setHeaders: (res, path) => {
        if (path.endsWith('.html')) {
            res.setHeader('Content-Type', 'text/html; charset=UTF-8');
        }
    }
}));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use(cookieParser());

// Enable CORS
app.use(cors());

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/guest', guestOrderRoutes);
app.use('/api/categories', categoryRoutes);

// Handle 404 - Keep this as a last route
app.use(function(req, res) {
    res.status(404).sendFile(path.join(__dirname, '../frontend/404.html'));
});

// Serve static assets in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../frontend', 'index.html'));
  });
}

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Sync database and start server
const startServer = async () => {
  try {
    // Test database connection
    await sequelize.authenticate();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح'.green.bold);
    
    // Sync all models
    await sequelize.sync({ alter: true });
    console.log('✅ تم مزامنة قاعدة البيانات بنجاح'.green.bold);

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 الخادم يعمل في وضع ${process.env.NODE_ENV} على المنفذ ${PORT}`.yellow.bold);
      console.log(`🌐 يمكنك الوصول عبر: http://localhost:${PORT}`.cyan.bold);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err) => {
      console.log(`❌ خطأ: ${err.message}`.red);
      // Close server & exit process
      server.close(() => process.exit(1));
    });
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:'.red, error.message);
    process.exit(1);
  }
};

// Start the server
startServer();
