const http = require('http');
const env = require('./config/env');
const { checkConnection } = require('./config/db');
const app = require('./app');
const { initSocket } = require('./sockets');

const server = http.createServer(app);
initSocket(server);

async function startServer() {
  try {
    await checkConnection();
    console.log('Connected to PostgreSQL database.');
  } catch (err) {
    console.error('Warning: Unable to verify PostgreSQL connection on startup:', err.message);
    console.error('Verify DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD (or DATABASE_URL) in backend/.env');
  }

  server.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
