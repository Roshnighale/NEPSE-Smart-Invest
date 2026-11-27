const express = require('express');
const { listTerms } = require('../controllers/glossaryController');

const router = express.Router();

router.get('/', listTerms);

module.exports = router;
