const express = require('express');
const router = express.Router();
const { protectEvent, restrictToVerified } = require('../middlewares/auth.middleware');
const {
  validateEventRegistration,
  validateEventLogin,
  validateForgotPassword,
  validateResetPassword,
  validateUpdatePassword,
  checkValidationErrors
} = require('../middlewares/validation.middleware');

const {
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
} = require('../controllers/event.controller');

router.route('/register')
  .post(validateEventRegistration, checkValidationErrors, registerEventUser);
router.route('/login')
  .post(validateEventLogin, checkValidationErrors, loginEventUser);

router.route('/refresh').post(refreshEventToken);
router.route('/logout').post(logoutEventUser);


router.route('/forgotPassword')
  .post(validateForgotPassword, checkValidationErrors, forgotPassword);
router.route('/resetPassword')
  .patch(validateResetPassword, checkValidationErrors, resetPassword);



router.use(protectEvent);

router.route('/verify')
  .post(verifyEventEmail);
router.route('/updatePassword')
  .patch(validateUpdatePassword, checkValidationErrors, updatePassword);
router.route('/profile')
  .get(restrictToVerified, getEventProfile)
  .patch(restrictToVerified, updateEventProfile);


module.exports = router;