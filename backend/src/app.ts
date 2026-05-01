import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { env, isProd } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { generalLimiter } from './middleware/rateLimiter';
import { authRouter } from './routes/auth.routes';
import { usersRouter } from './routes/users.routes';
import { questionnairesRouter } from './routes/questionnaires.routes';
import { messagesRouter } from './routes/messages.routes';

export function createApp(): express.Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  if (!isProd) app.use(morgan('dev'));
  else app.use(morgan('combined'));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  app.use('/api', generalLimiter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/questionnaires', questionnairesRouter);
  app.use('/api/conversations', messagesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
