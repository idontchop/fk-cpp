// Builds the server without starting it, so tests can send it requests directly.
import { fileURLToPath } from 'node:url';
import fastify, { LogController } from 'fastify';
import files from '@fastify/static';
import { health } from '../services/health.js';
import { answerError, handleErrors } from './errors.js';

export function buildApp({ commit, page, clock, openDatabase, logger = true }) {
  // Fastify's own request log holds the whole address, which will carry Google's answer at sign-in. The line below holds the route instead.
  const app = fastify({ logger, logController: new LogController({ disableRequestLogging: true }), bodyLimit: 16 * 1024, frameworkErrors: answerError });
  const database = openDatabase(app.log);
  app.decorate('clock', clock);
  app.addHook('onResponse', async (request, reply) => request.log.info({ method: request.method, route: request.routeOptions.url, status: reply.statusCode, ms: Math.round(reply.elapsedTime) }, 'answered'));
  app.addHook('onClose', () => database.close());
  handleErrors(app);

  app.register(files, { root: fileURLToPath(page) });
  app.get('/api/health', async (request, reply) => {
    const state = await health({ commit, database });
    return reply.code(state.database ? 200 : 503).header('cache-control', 'no-store').send(state);
  });
  return app;
}
