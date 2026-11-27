const express = require('express');
const users = require('../controllers/userController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const rules = require('../validators/authValidators');

const router = express.Router();

router.use(protect); // every route below needs a logged-in user

router.patch('/me', rules.updateProfileRules, validate, users.updateProfile);
router.patch('/me/password', rules.changePasswordRules, validate, users.changePassword);

module.exports = router;
