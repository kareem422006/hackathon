const express = require('express');
const router = express.Router();
const { protectTeam, restrictToVerified } = require('../middlewares/auth.middleware');
const {
  validateTeamRegistration,
  validateTeamLogin,
  validateForgotPassword,
  validateResetPassword,
  validateUpdatePassword,
  checkValidationErrors
} = require('../middlewares/validation.middleware');

const {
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
} = require('../controllers/hackathon.controller');


router.route('/register')
  .post(validateTeamRegistration, checkValidationErrors, registerTeam);
router.route('/login')
  .post(validateTeamLogin, checkValidationErrors, loginTeam);

router.route('/refresh').post(refreshTeamToken);
router.route('/logout').post(logoutTeam);



router.route('/forgotPassword')
  .post(validateForgotPassword, checkValidationErrors, forgotPassword);
router.route('/resetPassword')
  .patch(validateResetPassword, checkValidationErrors, resetPassword);


router.use(protectTeam);

router.route('/verify')
  .post(verifyTeamEmail);
router.route('/updatePassword')
  .patch(validateUpdatePassword, checkValidationErrors, updatePassword);
router.route('/profile')
  .get(restrictToVerified, getTeamProfile)
  .patch(restrictToVerified, updateTeamProfile);

module.exports = router;