const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const EventUser = require('../models/EventUser');
const sendAndRefreshToken = require('../utils/tokens');
const sendEmail = require('../utils/email');
const emailMessages = require('../utils/actionMessages');
const {
  formatName,
  formatNumberStr,
  formatPhoneNumber,
  formatEmail
} = require('../utils/sanitizeData');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const httpStatus = require('../utils/httpStatus');

const registerEventUser = catchAsync(async (req, res, next) => {
  const cleanName = formatName(req.body.name);
  const cleanEmail = formatEmail(req.body.email);
  const cleanOfficialId = formatNumberStr(req.body.officialId);
  const cleanPhone = formatPhoneNumber(req.body.phone);

  const newUser = await EventUser.create({
    name: cleanName,
    email: cleanEmail,
    password: req.body.password,
    phone: cleanPhone,
    officialId: cleanOfficialId
  }).catch(error => {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      throw new AppError(`An account with that ${field} already exists.`, 400);
    }
    throw error;
  });

  const verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
  newUser.verificationCode = crypto.createHash('sha256').update(verifyCode).digest('hex');
  newUser.verificationExpires = Date.now() + 10 * 60 * 1000;
  await newUser.save();

  sendEmail({
    email: newUser.email,
    name: newUser.name,
    subject: 'Verify Your Email',
    actionMessage: emailMessages.VERIFY_EVENT_REGISTRATION,
    code: verifyCode
  }).catch(err => {
    console.log('Error sending verification email', err);
  });


  await sendAndRefreshToken(newUser, 201, res);
});

const verifyEventEmail = catchAsync(async (req, res, next) => {
  const cleanCode = formatNumberStr(req.body.code);

  if (!cleanCode || cleanCode.length !== 6) {
    return next(new AppError('Please provide a valid verification code.', 400));
  }
  const hashedCode = crypto.createHash('sha256').update(cleanCode).digest('hex');

  const user = req.user;

  if (!user.verificationCode || user.verificationCode !== hashedCode || user.verificationExpires <= Date.now()) {
    return next(new AppError('Verification code is invalid or has expired.', 400));
  }

  user.isVerified = true;
  user.verificationCode = undefined;
  user.verificationExpires = undefined;

  await user.save();

  res.status(200).json({ status: httpStatus.SUCCESS, data: { user }, message: 'Email verified successfully!' });
});

const loginEventUser = catchAsync(async (req, res, next) => {
  const cleanEmail = formatEmail(req.body.email);
  const { password } = req.body;

  const user = await EventUser.findOne({ email: cleanEmail });

  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError('Incorrect email or password.', 401));
  }

  await sendAndRefreshToken(user, 200, res);
});

const refreshEventToken = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) {
    return next(new AppError('Please log in.', 401));
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Invalid refresh token.', 401));
  }

  const user = await EventUser.findById(decoded.id);

  if (!user || user.refreshJti !== decoded.jti) {
    return next(new AppError('Invalid or expired refresh token.', 401));
  }

  await sendAndRefreshToken(user, 200, res);
});

const logoutEventUser = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET, { ignoreExpiration: true });
      const user = await EventUser.findById(decoded.id);
      if (user && user.refreshJti === decoded.jti) {
        user.refreshJti = undefined;
        await user.save();
      }
    } catch (err) { }
  }

  res.cookie('refreshToken', 'loggedout', { httpOnly: true, expires: new Date(Date.now() + 1000) });
  res.status(200).json({ status: httpStatus.SUCCESS, data: null, message: 'Successfully logged out' });
});

const forgotPassword = catchAsync(async (req, res, next) => {
  const cleanEmail = formatEmail(req.body.email);
  const user = await EventUser.findOne({ email: cleanEmail });

  if (!user) {
    return next(new AppError('No user found with that email.', 404));
  }

  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

  user.verificationCode = crypto.createHash('sha256').update(resetCode).digest('hex');
  user.verificationExpires = Date.now() + 10 * 60 * 1000;

  await user.save();

  await sendEmail({
    email: user.email,
    name: user.name,
    subject: 'Your Password Reset Code',
    actionMessage: emailMessages.FORGOT_PASSWORD,
    code: resetCode
  }).catch(async (err) => {
    user.verificationCode = undefined;
    user.verificationExpires = undefined;
    await user.save();
    throw new AppError('Error sending email. Try again later!', 500);
  });

  res.status(200).json({ status: httpStatus.SUCCESS, data: null, message: 'Reset code sent to email!' });
});

const resetPassword = catchAsync(async (req, res, next) => {
  const { code, password, email } = req.body;
  const cleanEmail = formatEmail(email);
  
  const cleanCode = formatNumberStr(code);
 
  if (!cleanCode || cleanCode.length !== 6 || !password) { 
    return next(new AppError('Please provide both the reset code and a new password.', 400));
  }
  
  const hashedCode = crypto.createHash('sha256').update(cleanCode).digest('hex');

  const user = await EventUser.findOne({
    email: cleanEmail,
    verificationCode: hashedCode,
    verificationExpires: { $gt: Date.now() }
  });

  if (!user) {
    return next(new AppError('code invalid or has expired.', 400));
  }

  user.password = req.body.password;

  user.verificationCode = undefined;
  user.verificationExpires = undefined;

  await user.save();
  sendAndRefreshToken(user, 200, res);
});

const updatePassword = catchAsync(async (req, res, next) => {
  const user = await EventUser.findById(req.user.id);

  if (!(await user.correctPassword(req.body.currentPassword, user.password))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = req.body.newPassword;
  await user.save();
  sendAndRefreshToken(user, 200, res);
});

const getEventProfile = catchAsync(async (req, res, next) => {
  res.status(200).json({ status: httpStatus.SUCCESS, data: { user: req.user } });
});

const updateEventProfile = catchAsync(async (req, res, next) => {
  if (req.body.password || req.body.officialId) {
    return next(new AppError('you can only update phone / name / email', 400));
  }

  const updateData = {};
  if (req.body.name) updateData.name = formatName(req.body.name);
  if (req.body.phone) updateData.phone = formatPhoneNumber(req.body.phone);

  let emailChanged = false;
  let verifyCode;

  if (req.body.email) {
    const newEmail = formatEmail(req.body.email);
    const existingUser = await EventUser.findOne({ email: newEmail });
    if (existingUser && existingUser.id != req.user.id) {
      return next(new AppError('email already exists', 400));
    }

    if (newEmail !== req.user.email) {
      updateData.email = newEmail;
      updateData.isVerified = false;

      verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
      updateData.verificationCode = crypto.createHash('sha256').update(verifyCode).digest('hex');
      updateData.verificationExpires = Date.now() + 10 * 60 * 1000;
      emailChanged = true;
    }
  }

  const updatedUser = await EventUser.findByIdAndUpdate(
    req.user.id,
    updateData,
    { returnDocument: 'after', runValidators: true }
  );

  if (emailChanged) {
    sendEmail({
      email: updatedUser.email,
      name: updatedUser.name,
      subject: 'Verify Your New Email',
      actionMessage: emailMessages.VERIFY_EVENT_REGISTRATION,
      code: verifyCode
    }).catch(err => console.log('Error sending verification email', err));
  }

  res.status(200).json({ status: httpStatus.SUCCESS, data: { user: updatedUser }, message: emailChanged ? 'Profile updated. Please verify your new email.' : undefined });
});

module.exports = {
  registerEventUser,
  verifyEventEmail,
  loginEventUser,
  refreshEventToken,
  logoutEventUser,
  forgotPassword,
  resetPassword,
  updatePassword,
  getEventProfile,
  updateEventProfile
};