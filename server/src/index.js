import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { query } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import geographyRoutes from './routes/geography.routes.js';
import farmersRoutes from './routes/farmers.routes.js';
import extensionRoutes from './routes/extension.routes.js';
import programmesRoutes from './routes/programmes.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import ussdRoutes from './routes/ussd.routes.js';
import publicRoutes from './routes/public.routes.js';
import aiRoutes from './routes/ai.routes.js';
import newsRoutes from './routes/news.routes.js';
import syncRoutes from './routes/sync.routes.js';
import { ensureNewsReady } from './services/newsBootstrap.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      if (env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS policy');
      err.status = 403;
      return callback(err);
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' },
});

app.use('/api', apiRateLimiter);
app.use('/api/auth/login', loginRateLimiter);

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    return res.status(200).json({
      status: 'ok',
      service: 'padp-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Health check failed:', error.message);
    return res.status(503).json({
      status: 'degraded',
      service: 'padp-api',
      database: 'disconnected',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/geography', geographyRoutes);
app.use('/api/farmers', farmersRoutes);
app.use('/api/extension', extensionRoutes);
app.use('/api/programmes', programmesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/ussd', ussdRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/sync', syncRoutes);

// 404 handler
app.use((_req, res) => {
  return res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }

  if (err?.code === '23505') {
    return res.status(409).json({ error: 'A record with the same unique value already exists' });
  }

  if (err?.code === '23503') {
    return res.status(400).json({ error: 'Referenced record does not exist' });
  }

  if (err?.code === '22P02') {
    return res.status(400).json({ error: 'Invalid identifier or input format' });
  }

  const status = Number.isInteger(err?.status) ? err.status : 500;

  if (status >= 500) {
    console.error('Unhandled API error:', err);
    return res.status(500).json({
      error: env.isProduction ? 'Internal server error' : err.message || 'Internal server error',
    });
  }

  const payload = { error: err.message || 'Request failed' };
  if (err.details !== undefined) {
    payload.details = err.details;
  }
  return res.status(status).json(payload);
});

app.listen(env.PORT, () => {
  console.log(`PADP API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

// Ensure the public News & Updates table exists and is seeded. Failure is
// logged and never blocks API startup.
ensureNewsReady();

export default app;
