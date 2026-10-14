import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import supportRoutes from './routes/supportRoutes.js';
import globalErrorHandler from './errorController.js';

const app = express();

app.use(helmet());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});
app.use(limiter);

app.use('/api/v1/supports', supportRoutes);

app.use(globalErrorHandler);

app.get('/', (req, res) => {
  res.json({
    message: 'Support Service is running',
  });
});

export default app;
