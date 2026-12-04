import "server-only";

export interface MongoEnv {
  uri: string;
  dbName: string;
}

export function getMongoEnv(): MongoEnv | null {
  const env = process.env;
  const uri = env.MONGODB_URI?.trim();
  const dbName = env.MONGODB_DB?.trim();
  return uri && dbName ? { uri, dbName } : null;
}

export function isMongoConfigured(): boolean {
  return getMongoEnv() !== null;
}
