import { app } from './app.js';
import { port } from './config.js';
import { pool } from './db.js';

const server = app.listen(port, (error) => {
  if (error) throw error;
  console.log(`portocalla-api is listening on port ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
