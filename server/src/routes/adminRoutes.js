const express = require('express');
const admin = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin')); // admins only

router.get('/overview', admin.getOverview);

module.exports = router;
