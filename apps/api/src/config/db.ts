import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'Admin@123456789##',
  database: process.env.DB_NAME || 'clouderp_db',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.query('SELECT NOW()', (err) => {
  if (err) {
    console.error('DB Connection Failed:', err.message);
  } else {
    console.log('PostgreSQL Connected Successfully');
  }
});
