/*
 * Express application: security middleware, routes and error handling.
 * Kept separate from server.js so tests can use the app without starting a server.
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');

const { env } = require('./config/env');
const { sanitizeRequest } = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const learnRoutes = require('./routes/learnRoutes');
const glossaryRoutes = require('./routes/glossaryRoutes');
const searchRoutes = require('./routes/searchRoutes');
const companyRoutes = require('./routes/companyRoutes');
const marketRoutes = require('./routes/marketRoutes');
const analysisRoutes = require('./routes/analysisRoutes');
const tradingRoutes = require('./routes/tradingRoutes');
const watchlistRoutes = require('./routes/watchlistRoutes');
const journalRoutes = require('./routes/journalRoutes');
const calculatorRoutes = require('./routes/calculatorRoutes');
const announcementRoutes = require('./routes/announcementRoutes');

const app = express();

// Render/Vercel put the app behind a proxy; this makes req.ip the real visitor IP.
app.set('trust proxy', 1);

// ---- Security & parsing ----
app.use(helmet()); // secure HTTP headers
app.use(cors({ origin: env.clientUrl })); // only our frontend may call the API from a browser
// Parse JSON bodies with a 100 KB limit. The one exception is the admin price
// CSV upload, which has its own 2 MB parser inside adminRoutes (after the admin check).
const PRICE_UPLOAD_PATH = /^\/api\/admin\/companies\/[A-Za-z0-9]{2,10}\/prices\/?$/;
const jsonParser = express.json({ limit: '100kb' });
app.use((req, res, next) => (req.method === 'POST' && PRICE_UPLOAD_PATH.test(req.path) ? next() : jsonParser(req, res, next)));
app.use(sanitizeRequest); // block NoSQL-injection keys like $ne
if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev')); // request logging

// ---- Routes ----
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    time: new Date().toISOString(),
  });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/learn', learnRoutes);
app.use('/api/glossary', glossaryRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/trading', tradingRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/calculators', calculatorRoutes);
app.use('/api/announcements', announcementRoutes);

// ---- Errors (must be last) ----
app.use(notFound);
app.use(errorHandler);

module.exports = app;
