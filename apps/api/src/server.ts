import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import dotenv from 'dotenv';
import healthRoutes from './routes/health';
import { pool } from './config/db';

dotenv.config();
const server = Fastify({ logger: true });

server.register(cors, { origin: '*' });
server.register(helmet);
server.register(healthRoutes);

const start = async () => {
  try {
    await server.listen({ 
      port: Number(process.env.PORT) || 3000, 
      host: process.env.HOST || '0.0.0.0' 
    });
    console.log('CloudERP API running at http://localhost:' + process.env.PORT);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};
start();
