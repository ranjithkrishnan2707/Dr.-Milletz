import { createMongoClient, isAdminClientConfigured } from "./client";
export { isAdminClientConfigured };
export function createAdminClient() {
  return createMongoClient();
}
