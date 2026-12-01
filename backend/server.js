/**
 * QueryCoach Backend Server Entry Point (Express 5 + SQLite + Gemini AI).
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const { initDatabases } = require('./src/database/init');
const { closeAll } = require('./src/database/connection');
const { errorHandler, createError } = require('./src/middleware/errorHandler');
const { attachUser } = require('./src/middleware/auth');

const authRoutes = require('./src/routes/auth');
const sqlRoutes = require('./src/routes/sql');
const exerciseRoutes = require('./src/routes/exercises');
const assessmentRoutes = require('./src/routes/assessments');
const progressRoutes = require('./src/routes/progress');
const recommendationRoutes = require('./src/routes/recommendations');
const analyzeRoutes = require('./src/routes/analyze');
const datasetRoutes = require('./src/routes/datasets');

function createApp() {
  const app = express();

  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (curl, same-origin proxy, tests) or configured/local dev origins
        if (
          !origin ||
          origin === allowedOrigin ||
          /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use('/api/datasets', express.json({ limit: '3mb' }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(attachUser);

  // Health Check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'QueryCoach API',
      aiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      timestamp: new Date().toISOString(),
    });
  });

  // Domain API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/sql', sqlRoutes);
  app.use('/api/exercises', exerciseRoutes);
  app.use('/api/assessments', assessmentRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/recommendations', recommendationRoutes);
  app.use('/api/analyze', analyzeRoutes);
  app.use('/api/datasets', datasetRoutes);

  // 404 for unknown API routes
  app.use('/api', (req, res, next) => {
    next(createError(404, `Endpoint not found: ${req.method} ${req.originalUrl}`));
  });

  app.use(errorHandler);
  return app;
}

let serverInstance = null;

function startServer(port = process.env.PORT || 3000) {
  initDatabases();
  const app = createApp();
  serverInstance = app.listen(port, (err) => {
    if (err) {
      console.error(`[Server] Failed to start on port ${port}: ${err.message}`);
      if (err.code === 'EACCES') {
        console.error('[Server] Tip: Port may be reserved by OS/Hyper-V. Try setting PORT=3050 (or another free port) in .env.');
      }
      process.exit(1);
    }
    console.log(`[Server] QueryCoach API listening on http://localhost:${port}`);
  });
  return serverInstance;
}

if (require.main === module) {
  startServer();

  const shutdown = () => {
    console.log('[Server] Shutting down gracefully...');
    if (serverInstance) {
      serverInstance.close(() => {
        closeAll();
        process.exit(0);
      });
    } else {
      closeAll();
      process.exit(0);
    }
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { createApp, startServer };
