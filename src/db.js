import mysql from 'mysql2/promise';
import { dbConfig } from './config.js';

export const pool = mysql.createPool({
  ...dbConfig,
  connectionLimit: 10,
  decimalNumbers: true, // return prices as numbers instead of strings
});

export async function query(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return result;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

export async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
