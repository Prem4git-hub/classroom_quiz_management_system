import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.disable('x-powered-by'); // don't advertise the framework to attackers

app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

app.use('/api', routes);

// These two must stay LAST, in this order.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;