// The one place errors are answered and logged. The caller gets a fixed code and never the reason.
import { GameError } from '../errors.js';

const known = err => err instanceof GameError ? err : new GameError(err.statusCode >= 400 && err.statusCode < 500 ? 'bad_request' : 'server_error');

export function answerError(err, request, reply) {
  const { code, status } = known(err);
  if (status >= 500) request.log.error({ err, code }, 'failed'); else request.log.info({ code }, 'refused');
  return reply.code(status).send({ error: code });
}
export function handleErrors(app) {
  app.setErrorHandler(answerError);
  app.setNotFoundHandler(() => { throw new GameError('not_found'); });
}
