const { body, validationResult } = require('express-validator');
const AppError = require('../utils/appError');

const validateEventRegistration = [
  body('name')
    .notEmpty().withMessage('Please provide your full name')
    .matches(/^[a-zA-Z]+(?:['-][a-zA-Z]+)*(?: +[a-zA-Z]+(?:['-][a-zA-Z]+)*)+$/)
    .withMessage('not valid first and last name'),
  
  body('email')
    .isEmail().withMessage('Not a valid email')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  
  body('phone')
    .matches(/^\+?\s*2?\s*0?\s*1\s*[0125](?:\s*\d){8}\s*$/).withMessage('not a valid egyptian phone number'),
  
  body('officialId')
    .matches(/^\s*([23])\s*(\d\s*\d)\s*([01]\s*\d)\s*([0-3]\s*\d)\s*([0-8]\s*\d)\s*(\d\s*){4}\s*(\d)\s*$/).withMessage('Enter a valid national ID number')
];


const validateTeamRegistration = [
  body('leader.name')
    .notEmpty().withMessage('Leader name is required')
    .matches(/^[a-zA-Z]+(?:['-][a-zA-Z]+)*(?: +[a-zA-Z]+(?:['-][a-zA-Z]+)*)+$/)
    .withMessage('First and last name must have no special characters'),
  
  body('leader.email')
    .isEmail().withMessage('Not a valid email')
    .normalizeEmail(),
  
  body('leader.phone')
    .matches(/^\+?\s*2?\s*0?\s*1\s*[0125](?:\s*\d){8}\s*$/).withMessage('Enter valid Egyptian phone number'),
  
  body('leader.university')
    .notEmpty().withMessage('University is required'),
  
  body('leader.college')
    .notEmpty().withMessage('College is required'),
  
  body('leader.major')
    .notEmpty().withMessage('Major is required'),
  
  body('leader.universityId')
    .notEmpty().withMessage('University ID is required'),

  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  
  body('category')
    .isIn(['choice_1', 'choice_2', 'choice_3']).withMessage('must be one of the provided catigories'),

  body('teamMembers')
    .optional()
    .isArray().withMessage('Team members must be a list (array)'),

  body('teamMembers.*')
    .matches(/^[a-zA-Z]+(?:['-][a-zA-Z]+)*(?: +[a-zA-Z]+(?:['-][a-zA-Z]+)*)+$/)
    .withMessage('invalide first and last initials')
];

const validateEventLogin = [
  body('email').isEmail().withMessage('Please provide a valid email to log in'),
  body('password').notEmpty().withMessage('Please provide your password')
];

const validateTeamLogin = [
  body('email').isEmail().withMessage('Please provide the leader email to log in'),
  body('password').notEmpty().withMessage('Please provide the team password')
];

const validateForgotPassword = [
  body('email').isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail()
];

const validateResetPassword = [
  body('email').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
    .notEmpty().withMessage('Please provide a new password')
];

const validateUpdatePassword = [
  body('currentPassword').notEmpty().withMessage('Please provide your current password'),
  body('newPassword')
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
    .notEmpty().withMessage('Please provide a new password')
];

const checkValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const message = errors.array().map(err => `(${err.path}) ${err.msg}`).join(', ');
    return next(new AppError(message, 400));
  }
  next();
};

module.exports = {
  validateEventRegistration,
  validateTeamRegistration,
  validateEventLogin,
  validateTeamLogin,
  validateForgotPassword,
  validateResetPassword,
  validateUpdatePassword,
  checkValidationErrors
};