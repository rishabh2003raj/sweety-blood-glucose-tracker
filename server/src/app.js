import express from 'express';
import cors from 'cors';

import { authRoutes } from './routes/auth.js';
import { readingRoutes } from './routes/readings.js';
import { reportRoutes } from './routes/reports.js';

import {
  requireAuth
} from './middleware/auth.js';

import {
  ApiError,
  todayIn
} from './validation.js';

export function createApp(db, config) {
  const app = express();

  app.disable('x-powered-by');

  app.use(
    cors({
      origin: config.clientOrigin
    })
  );

  app.use(
    express.json({
      limit: '20kb'
    })
  );

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      today: todayIn(config.timeZone)
    });
  });

  // Authentication routes
  app.use(
    '/api/auth',
    authRoutes(db, config)
  );

  // Protected reading routes
  app.use(
    '/api/readings',
    requireAuth(config.jwtSecret),
    readingRoutes(db, config)
  );

  // Protected report routes
  app.use(
    '/api/reports',
    requireAuth(config.jwtSecret),
    reportRoutes(db, config)
  );

  // Unknown endpoints
  app.use((req, res, next) => {
    next(
      new ApiError(404, 'Endpoint not found.')
    );
  });

  // Centralized error handling
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({
        message: 'Invalid JSON.'
      });
    }

    if (error.type === 'entity.too.large') {
      return res.status(413).json({
        message: 'Request too large.'
      });
    }

    if (error instanceof ApiError) {
      return res.status(error.status).json({
        message: error.message
      });
    }

    console.error(error);

    return res.status(500).json({
      message: 'Something went wrong. Please try again.'
    });
  });

  return app;
}