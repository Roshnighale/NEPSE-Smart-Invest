const express = require('express');
const { body, param } = require('express-validator');
const watchlist = require('../controllers/watchlistController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

const symbolParam = param('symbol').matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Invalid company symbol');
const noteRule = body('note').optional({ values: 'null' }).isString().withMessage('Note must be text').trim().isLength({ max: 200 }).withMessage('Note cannot exceed 200 characters');

router.use(protect);

router.get('/', watchlist.list);
router.post('/', body('symbol').isString().matches(/^[A-Za-z0-9]{2,10}$/).withMessage('Choose a valid company'), noteRule, validate, watchlist.add);
router.patch('/:symbol', symbolParam, noteRule, validate, watchlist.updateNote);
router.delete('/:symbol', symbolParam, validate, watchlist.remove);

module.exports = router;
