const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const HackathonTeam = require('../models/HackathonTeam');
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

const registerTeam = catchAsync(async (req, res, next) => {
  const cleanName = formatName(req.body.leader.name);
  const cleanEmail = formatEmail(req.body.leader.email);
  const cleanPhone = formatPhoneNumber(req.body.leader.phone);
  const cleanUniversityId = formatNumberStr(req.body.leader.universityId);

  let cleanTeamMembers = [];
  if (req.body.teamMembers && Array.isArray(req.body.teamMembers)) {
    cleanTeamMembers = req.body.teamMembers.map(name => formatName(name));
  }

  const newTeam = await HackathonTeam.create({
    leader: {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      university: req.body.leader.university,
      college: req.body.leader.college,
      major: req.body.leader.major,
      universityId: cleanUniversityId
    },
    password: req.body.password,
    category: req.body.category,
    teamMembers: cleanTeamMembers
  }).catch(error => {
    if (error.code === 11000) {
      throw new AppError('A team leader with that email already exists.', 400);
    }
    throw error;
  });

  const verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
  newTeam.verificationCode = crypto.createHash('sha256').update(verifyCode).digest('hex');
  newTeam.verificationExpires = Date.now() + 10 * 60 * 1000;
  await newTeam.save();

  sendEmail({
    email: newTeam.leader.email,
    name: newTeam.leader.name,
    subject: 'Verify Your Team Registration',
    actionMessage: emailMessages.VERIFY_TEAM_REGISTRATION,
    code: verifyCode
  }).catch(err => {
    console.log('Error sending verification email', err);
  });

  await sendAndRefreshToken(newTeam, 201, res);
});

const verifyTeamEmail = catchAsync(async (req, res, next) => {

  const cleanCode = formatNumberStr(req.body.code);

  if (!cleanCode || cleanCode.length !== 6) {
    return next(new AppError('Please provide a valid verification code.', 400));
  }
  const hashedCode = crypto.createHash('sha256').update(cleanCode).digest('hex');

  const team = req.team;

  if (!team.verificationCode || team.verificationCode !== hashedCode || team.verificationExpires <= Date.now()) {
    return next(new AppError('Verification code is invalid or has expired.', 400));
  }

  team.isVerified = true;
  team.verificationCode = undefined;
  team.verificationExpires = undefined;
  
  await team.save();

  res.status(200).json({ status: httpStatus.SUCCESS, data: { team }, message: 'Team email verified successfully!' });
});

const loginTeam = catchAsync(async (req, res, next) => {
  const cleanEmail = formatEmail(req.body.email);
  const { password } = req.body;

  const team = await HackathonTeam.findOne({ 'leader.email': cleanEmail });

  if (!team || !(await team.correctPassword(password, team.password))) {
    return next(new AppError('Incorrect email or password.', 401));
  }


  await sendAndRefreshToken(team, 200, res);
});

const refreshTeamToken = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) return next(new AppError('Please log in.', 401));

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Invalid refresh token.', 401));
  }

  const team = await HackathonTeam.findById(decoded.id);
  
  if (!team || team.refreshJti !== decoded.jti) {
    return next(new AppError('Invalid or expired refresh token.', 401));
  }

  await sendAndRefreshToken(team, 200, res);
});

const logoutTeam = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET, { ignoreExpiration: true });
      const team = await HackathonTeam.findById(decoded.id);
      if (team && team.refreshJti === decoded.jti) {
        team.refreshJti = undefined;
        await team.save();
      }
    } catch (err) {}
  }

  res.cookie('refreshToken', 'loggedout', { httpOnly: true, expires: new Date(Date.now() + 1000) });
  res.status(200).json({ status: httpStatus.SUCCESS, data: null, message: 'Successfully logged out.' });
});

const forgotPassword = catchAsync(async (req, res, next) => {
  const cleanEmail = formatEmail(req.body.email);
  const team = await HackathonTeam.findOne({ 'leader.email': cleanEmail });
  
  if (!team) return next(new AppError('No team leader found with that email.', 404));

  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  
  team.verificationCode = crypto.createHash('sha256').update(resetCode).digest('hex');
  team.verificationExpires = Date.now() + 10 * 60 * 1000;
  
  await team.save();

  await sendEmail({
    email: team.leader.email,
    name: team.leader.name,
    subject: 'Your Password Reset Code',
    actionMessage: emailMessages.FORGOT_PASSWORD,
    code: resetCode
  }).catch(async (err) => {
    team.verificationCode = undefined;
    team.verificationExpires = undefined;
    await team.save();
    throw new AppError('Error sending email. Try again later!', 500);
  });

  res.status(200).json({ status: httpStatus.SUCCESS, data: null, message: 'Reset code sent to leader email!' });
});

const resetPassword = catchAsync(async (req, res, next) => {
  const { code, password, email } = req.body;
  const cleanEmail = formatEmail(email);
  
  const cleanCode = formatNumberStr(code);

  if (!cleanCode || cleanCode.length !== 6 || !password) {
    return next(new AppError('Please provide both the reset code and a new password.', 400));
  }

  const hashedCode = crypto.createHash('sha256').update(cleanCode).digest('hex');

  const team = await HackathonTeam.findOne({
    'leader.email': cleanEmail,
    verificationCode: hashedCode,
    verificationExpires: { $gt: Date.now() }
  });

  if (!team) return next(new AppError('Code is invalid or has expired.', 400));

  team.password = req.body.password;
  
  team.verificationCode = undefined;
  team.verificationExpires = undefined;
  
  await team.save();
  sendAndRefreshToken(team, 200, res);
});

const updatePassword = catchAsync(async (req, res, next) => {
  const team = await HackathonTeam.findById(req.user.id);
  
  if (!(await team.correctPassword(req.body.currentPassword, team.password))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  team.password = req.body.newPassword;
  await team.save();
  sendAndRefreshToken(team, 200, res);
});

const getTeamProfile = catchAsync(async (req, res, next) => {
  res.status(200).json({ status: httpStatus.SUCCESS, data: { team: req.team } });
});

const updateTeamProfile = catchAsync(async (req, res, next) => {
  const updateData = {};

  if (req.body.teamMembers) {
    if (!Array.isArray(req.body.teamMembers)) {
      return next(new AppError('teamMembers must be an array of strings.', 400));
    }
    updateData.teamMembers = req.body.teamMembers.map(name => formatName(name));
  }
  
  let emailChanged = false;
  let verifyCode;

  if (req.body.leader && req.body.leader.email) {
    const newEmail = formatEmail(req.body.leader.email);
    if (newEmail !== req.team.leader.email) {
      updateData['leader.email'] = newEmail;
      updateData.isVerified = false;
      
      verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
      updateData.verificationCode = crypto.createHash('sha256').update(verifyCode).digest('hex');
      updateData.verificationExpires = Date.now() + 10 * 60 * 1000;
      emailChanged = true;
    }
  }

  const updatedTeam = await HackathonTeam.findByIdAndUpdate(
    req.team.id,
    updateData,
    { returnDocument: 'after', runValidators: true }
  );

  if (emailChanged) {
    sendEmail({
      email: updatedTeam.leader.email,
      name: updatedTeam.leader.name,
      subject: 'Verify Your New Email',
      actionMessage: emailMessages.VERIFY_TEAM_REGISTRATION,
      code: verifyCode
    }).catch(err => console.log('Error sending verification email', err));
  }

  res.status(200).json({ status: httpStatus.SUCCESS, data: { team: updatedTeam }, message: emailChanged ? 'Profile updated. Please verify your new email.' : undefined });
});

module.exports = {
  registerTeam,
  verifyTeamEmail,
  loginTeam,
  refreshTeamToken,
  logoutTeam,
  forgotPassword,
  resetPassword,
  updatePassword,
  getTeamProfile,
  updateTeamProfile
};