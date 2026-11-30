const config = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error(`Could not connect to MongoDB (${err.message}). Check MONGODB_URI in server/.env and that MongoDB is running.`);
    process.exit(1);
  }
  const server = app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port} (${config.env})`));
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start();
