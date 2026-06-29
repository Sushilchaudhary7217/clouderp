import { FastifyInstance } from 'fastify';

export default async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/health', async () => ({ 
    status: 'OK', 
    timestamp: new Date().toISOString() 
  }));
}
