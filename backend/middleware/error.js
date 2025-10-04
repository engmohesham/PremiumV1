const ErrorResponse = require('../utils/errorResponse');
const { ValidationError, UniqueConstraintError } = require('sequelize');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // تسجيل الخطأ للتطوير
  console.error(`[${new Date().toISOString()}] ${err.stack}`.red);

  // خطأ في معرف غير صالح
  if (err.name === 'CastError' || err.name === 'SequelizeDatabaseError') {
    const message = 'معرف غير صالح';
    error = new ErrorResponse(message, 400);
  }

  // خطأ في تكرار المفتاح
  if (err.name === 'SequelizeUniqueConstraintError') {
    const message = 'هذه البيانات مسجلة مسبقاً';
    error = new ErrorResponse(message, 400);
  }

  // خطأ في التحقق من صحة البيانات
  if (err.name === 'SequelizeValidationError' || err instanceof ValidationError) {
    const messages = err.errors.map(error => error.message);
    const message = `بيانات غير صالحة: ${messages.join('. ')}`;
    error = new ErrorResponse(message, 400);
  }

  // خطأ في التوكن
  if (err.name === 'JsonWebTokenError') {
    const message = 'رمز غير صالح';
    error = new ErrorResponse(message, 401);
  }

  // انتهاء صلاحية التوكن
  if (err.name === 'TokenExpiredError') {
    const message = 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى';
    error = new ErrorResponse(message, 401);
  }

  // خطأ افتراضي إذا لم يتم التعرف على نوع الخطأ
  if (!error.statusCode) {
    error.statusCode = 500;
    error.message = 'حدث خطأ في السيرفر';
  }

  // إرسال الرد
  res.status(error.statusCode).json({
    success: false,
    error: error.message || 'حدث خطأ في السيرفر',
    // إضافة مزيد من المعلومات في وضع التطوير
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
