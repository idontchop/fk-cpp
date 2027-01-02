// Every error the server can answer with. Throw one with fail() and let http/errors.js answer and log it.
const ERRORS = { bad_request: 400, not_found: 404, server_error: 500 };

export class GameError extends Error {
  constructor(code) { if (!Object.hasOwn(ERRORS, code)) throw new Error(`unknown error: ${code}`); super(code); this.code = code; this.status = ERRORS[code]; }
}
export const fail = code => { throw new GameError(code); };
