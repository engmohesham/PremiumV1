const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const ErrorResponse = require('../utils/errorResponse');
const sendEmail = require('../utils/sendEmail');

// @desc    تسجيل مستخدم جديد
// @route   POST /api/auth/register
// @access  عام
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // التحقق من وجود المستخدم
    const userExists = await User.findOne({ where: { email } });
    if (userExists) {
      return next(new ErrorResponse('البريد الإلكتروني مسجل مسبقاً', 400));
    }

    // إنشاء مستخدم جديد
    const user = await User.create({
      name,
      email,
      password
    });

    // إنشاء توكن
    const token = user.getSignedJwtToken();

    // إرسال الرد
    sendTokenResponse(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// @desc    تسجيل الدخول
// @route   POST /api/auth/login
// @access  عام
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // التحقق من صحة البريد الإلكتروني وكلمة المرور
    if (!email || !password) {
      return next(new ErrorResponse('الرجاء إدخال البريد الإلكتروني وكلمة المرور', 400));
    }

    // البحث عن المستخدم
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return next(new ErrorResponse('بيانات الاعتماد غير صحيحة', 401));
    }

    // التحقق من صحة كلمة المرور
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return next(new ErrorResponse('بيانات الاعتماد غير صحيحة', 401));
    }

    // إرسال الرد مع التوكن
    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc    الحصول على بيانات المستخدم الحالي
// @route   GET /api/auth/me
// @access  خاص
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    تحديث بيانات المستخدم
// @route   PUT /api/auth/updatedetails
// @access  خاص
exports.updateDetails = async (req, res, next) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      email: req.body.email
    };

    const user = await User.findByPk(req.user.id);
    
    // تحديث البيانات
    await user.update(fieldsToUpdate);

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    تحديث كلمة المرور
// @route   PUT /api/auth/updatepassword
// @access  خاص
exports.updatePassword = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);

    // التحقق من صحة كلمة المرور الحالية
    if (!(await user.matchPassword(req.body.currentPassword))) {
      return next(new ErrorResponse('كلمة المرور الحالية غير صحيحة', 401));
    }

    // تعيين كلمة المرور الجديدة
    user.password = req.body.newPassword;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc    طلب إعادة تعيين كلمة المرور
// @route   POST /api/auth/forgotpassword
// @access  عام
exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ where: { email: req.body.email } });

    if (!user) {
      return next(new ErrorResponse('لا يوجد حساب بهذا البريد الإلكتروني', 404));
    }

    // إنشاء رمز إعادة التعيين
    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    // إنشاء رابط إعادة التعيين
    const resetUrl = `${req.protocol}://${req.get('host')}/api/auth/resetpassword/${resetToken}`;

    // نص الرسالة
    const message = `لقد تلقيت طلب إعادة تعيين كلمة المرور. الرجاء إرسال طلب PUT إلى: \n\n ${resetUrl}`;

    try {
      await sendEmail({
        email: user.email,
        subject: 'إعادة تعيين كلمة المرور',
        message
      });

      res.status(200).json({ success: true, data: 'تم إرسال البريد الإلكتروني' });
    } catch (err) {
      console.error(err);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(new ErrorResponse('تعذر إرسال البريد الإلكتروني', 500));
    }
  } catch (err) {
    next(err);
  }
};

// @desc    إعادة تعيين كلمة المرور
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  عام
exports.resetPassword = async (req, res, next) => {
  try {
    // الحصول على المستخدم باستخدام الرمز
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      where: {
        resetPasswordToken,
        resetPasswordExpire: { [Op.gt]: Date.now() }
      }
    });

    if (!user) {
      return next(new ErrorResponse('رمز غير صالح أو منتهي الصلاحية', 400));
    }

    // تعيين كلمة المرور الجديدة
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    // إرسال الرد مع التوكن
    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// مساعد لإنشاء التوكن وإرسال الرد
const sendTokenResponse = (user, statusCode, res) => {
  // إنشاء التوكن
  const token = user.getSignedJwtToken();

  const options = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  };

  res
    .status(statusCode)
    .cookie('token', token, options)
    .json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
};
