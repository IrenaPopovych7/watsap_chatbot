import './polyfill';

const minNodeMajor = 18;
const nodeMajor = Number(process.versions?.node?.split('.')?.[0] ?? 0);
if (Number.isNaN(nodeMajor) || nodeMajor < minNodeMajor) {
  console.error(`\nERROR: Unsupported Node.js version: ${process.version}\n` +
    `This project requires Node.js >= ${minNodeMajor}. Please upgrade Node and retry.\n` +
    `Recommended: install and use Node 18+ (LTS) or Node 20+.`);
  process.exit(1);
}

import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import whatsappRoutes from './routes/whatsapp.routes';
import webhookRoutes from './routes/webhook.routes';
import { logger } from './utils/logger';

dotenv.config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

// Routes
app.use('/whatsapp', whatsappRoutes);
app.use('/webhook', webhookRoutes);

//error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err?.stack || err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const port = process.env.PORT || 3000;
app.listen(Number(port), () => {
  logger.info(`WhatsApp Taxi Bot backend listening on port ${port}`);
});

import('./services/whatsapp/whatsapp.service').then(() => {
  logger.info('WhatsApp service module loaded');
}).catch(err => {
  logger.error('Failed to load WhatsApp service', err);
});
