import { createMongoClient } from "./client";
export function createPublicClient() {
  return createMongoClient();
}
