import { getConfig } from './config/env.js';
import { createApp } from './app.js';

const config = getConfig();
const { app, db } = createApp(config);

const server = app.listen(config.port, () => {
  console.log(`RBAC API listening on http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
