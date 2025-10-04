/**
 * Async handler to wrap around async route handlers
 * This eliminates the need for try/catch blocks in route handlers
 * @param {Function} fn - The async route handler function
 * @returns {Function} A middleware function that handles async/await errors
 */
const asyncHandler = fn => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Higher-order function to wrap route handlers with error handling
 * This is a more explicit version that can be used as a decorator
 * @param {Function} fn - The async route handler function
 * @returns {Function} A wrapped middleware function with error handling
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

/**
 * Error handler for API routes
 * This should be used as the last middleware in the chain
 * @param {Error} err - The error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
  // Default error response
  let error = { ...err };
  error.message = err.message;
  
  // Log to console for development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error Handler:', err.stack);
  }
  
  // Handle specific error types
  
  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = `المورد غير موجود`;
    error = new ErrorResponse(message, 404);
  }
  
  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field} مسجل مسبقاً`;
    error = new ErrorResponse(message, 400);
  }
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message);
    error = new ErrorResponse('خطأ في التحقق من صحة البيانات', 400, message);
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'رمز غير صالح';
    error = new ErrorResponse(message, 401);
  }
  
  // JWT expired
  if (err.name === 'TokenExpiredError') {
    const message = 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى';
    error = new ErrorResponse(message, 401);
  }
  
  // Send error response
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'حدث خطأ في الخادم',
    ...(error.errors && { errors: error.errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = {
  asyncHandler,
  catchAsync,
  errorHandler
};
