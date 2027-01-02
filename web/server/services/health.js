export const health = async ({ commit, database }) => ({ commit, database: await database.ping() });
