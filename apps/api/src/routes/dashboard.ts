import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';

export function registerDashboardRoutes(server: FastifyInstance, getPool: () => Pool) {

  server.get('/dashboard/stats', async (_req, reply) => {
    try {
      const [users, products, employees, customers, orders, invoices] = await Promise.all([
        getPool().query('SELECT COUNT(*) FROM users'),
        getPool().query('SELECT COUNT(*) FROM products'),
        getPool().query("SELECT COUNT(*) FROM employees WHERE status='active'"),
        getPool().query("SELECT COUNT(*) FROM customers WHERE status='active'"),
        getPool().query('SELECT COUNT(*), COALESCE(SUM(total_amount),0) AS revenue FROM orders'),
        getPool().query("SELECT COUNT(*) FROM invoices WHERE status='paid'"),
      ]);

      return {
        success: true,
        data: {
          total_users:      Number(users.rows[0].count),
          total_products:   Number(products.rows[0].count),
          active_employees: Number(employees.rows[0].count),
          active_customers: Number(customers.rows[0].count),
          total_orders:     Number(orders.rows[0].count),
          total_revenue:    Number(orders.rows[0].revenue),
          paid_invoices:    Number(invoices.rows[0].count),
        },
      };
    } catch (e: any) {
      return reply.code(500).send({ success: false, error: e.message });
    }
  });
}
