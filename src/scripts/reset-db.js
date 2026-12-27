// WARNING: deletes everything in the database.
// Drops it, creates the tables from database/init, then adds the users from database/seed.
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { dbConfig } from '../config.js';

// Stays in this container after it exits. Without it, pressing Start on the
// project in Docker Desktop would run this script again and wipe live data.
const MARKER = '/tmp/portocalla-reset-done';
if (existsSync(MARKER)) {
  console.error('This container has already done its reset, so nothing was wiped.');
  console.error('To wipe again, run: docker compose -f docker-compose.rebuild.yml up');
  process.exit(1);
}

// Read every file before wiping, so that a missing file cannot leave the database empty
const scripts = [];
for (const folder of ['init', 'seed']) {
  const directory = path.resolve('database', folder);
  const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    scripts.push({
      name: `${folder}/${file}`,
      sql: await readFile(path.join(directory, file), 'utf8'),
    });
  }
}

const { database, ...server } = dbConfig;
const connection = await mysql.createConnection({ ...server, multipleStatements: true });

console.log(`Wiping database ${database}`);
await connection.query('DROP DATABASE IF EXISTS ??', [database]);
for (const { name, sql } of scripts) {
  console.log(`Running ${name}`);
  await connection.query(sql);
}

await connection.end();
await writeFile(MARKER, '');
console.log('Database rebuilt');
