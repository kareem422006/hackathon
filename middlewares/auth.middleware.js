const jwt = require('jsonwebtoken');
const EventUser = require('../models/EventUser');
const HackathonTeam = require('../models/HackathonTeam');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

const protectEvent = catchAsync(async (req, res, next) => {
  let token;
  if (req.headers.authorization && /^bearer/i.test(req.headers.authorization)) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Not logged in! Token missing.', 401));
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const currentUser = await EventUser.findById(decoded.id);
  
  if (!currentUser) {
    return next(new AppError('User doesnt exist.', 401));
  }

  req.user = currentUser;
  next();
});

const protectTeam = catchAsync(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Team not logged in! Token missing.', 401));
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const currentTeam = await HackathonTeam.findById(decoded.id);
  
  if (!currentTeam) {
    return next(new AppError('Team no longer exists.', 401));
  }

  req.team = currentTeam;
  next();
});

const restrictToVerified = (req, res, next) => {
  const account = req.user || req.team;
  if (!account || !account.isVerified) {
    return next(new AppError('Please verify your email address to gain access', 403));
  }
  next();
};

module.exports = { protectEvent, protectTeam, restrictToVerified };