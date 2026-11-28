export interface MongoEnv {
  uri: string;
  dbName: string;
}

export function getMongoEnv(): MongoEnv | null {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB?.trim() || "drmillets";
  return uri ? { uri, dbName } : null;
}

export function isMongoConfigured(): boolean {
  return getMongoEnv() !== null;
}
