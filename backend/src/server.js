import app from './app.js';
import { env } from './config/env.js';
import { testConnection } from './config/database.js';

const startServer = async () => {
  try {
    await testConnection();
    console.log('PostgreSQL connected');
  } catch (error) {
    console.error('Unable to connect to PostgreSQL:', error.message || error.code || error);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

startServer();