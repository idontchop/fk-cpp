// The only place the server reads the time. Services are given this, so tests can pass in any day.
export const clock = { now: () => new Date() };
