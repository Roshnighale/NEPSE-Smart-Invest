const express = require('express');
const { param } = require('express-validator');
const companies = require('../controllers/companyController');
const validate = require('../middleware/validate');

const router = express.Router();

const symbolRule = param('symbol').matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid company symbol');

router.get('/', companies.listCompanies);
router.get('/sectors', companies.listSectors);
router.get('/compare', companies.compareCompanies); // must be before /:symbol
router.get('/:symbol', symbolRule, validate, companies.getCompany);
router.get('/:symbol/prices', symbolRule, validate, companies.getPrices);

module.exports = router;
