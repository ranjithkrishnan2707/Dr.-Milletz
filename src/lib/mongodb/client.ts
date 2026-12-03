import crypto from "node:crypto";
import { io } from "next/cache";
import { MongoClient, type Db, type Document } from "mongodb";
import { getMongoEnv, isMongoConfigured } from "./config";

let clientPromise: Promise<MongoClient> | null = null;
let clientConnectionError: string | null = null;

export async function getMongoClient(): Promise<MongoClient | null> {
  const env = getMongoEnv();
  if (!env) {
    clientConnectionError = "MongoDB is not configured";
    return null;
  }

  try {
    if (!clientPromise) {
      clientPromise = new MongoClient(env.uri, {
        serverSelectionTimeoutMS: 10_000,
      }).connect();
    }
    const client = await clientPromise;
    clientConnectionError = null;
    return client;
  } catch (error) {
    clientPromise = null;
    console.error("[mongodb] Connection failed", error);
    const authenticationFailed =
      error instanceof Error && /bad auth|authentication failed/i.test(error.message);
    clientConnectionError = authenticationFailed
      ? "MongoDB rejected the configured credentials. Check the Atlas database username and password in MONGODB_URI."
      : "Unable to connect to MongoDB. Check the connection settings and network access.";
    return null;
  }
}

export async function getMongoDb(): Promise<Db | null> {
  const env = getMongoEnv();
  if (!env) {
    clientConnectionError = "MongoDB is not configured";
    return null;
  }
  const client = await getMongoClient();
  return client?.db(env.dbName) ?? null;
}

export function getMongoConnectionError(): string | null {
  return clientConnectionError;
}

function normalized(row: Document): Record<string, unknown> {
  const copy = { ...row };
  delete copy._id;
  if (!copy.id) copy.id = crypto.randomUUID();
  return copy;
}

type Filter = { field: string; op: string; value: unknown };

// The MongoQuery intentionally preserves the dynamic shape used by existing
// storefront records while normalizing MongoDB documents to application rows.
export interface MongoResult {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  error: { message: string } | null;
  count?: number | null;
}

export function createMongoClient() {
  if (!getMongoEnv()) return null;
  return { from: (table: string): MongoQuery => new MongoQuery(table) };
}

export function isAdminClientConfigured(): boolean {
  return isMongoConfigured();
}

export class MongoQuery {
  private filters: Filter[] = [];
  private orders: { field: string; ascending: boolean }[] = [];
  private limitValue: number | null = null;
  private selectFields = "*";
  private countExact = false;
  private headOnly = false;
  private mode: "select" | "insert" | "update" | "delete" | "upsert" =
    "select";
  private payload: unknown = null;
  private maybeSingleMode = false;
  private upsertKey = "id";

  constructor(private table: string) {}

  select(fields = "*", options?: { count?: "exact"; head?: boolean }) {
    this.selectFields = fields;
    this.countExact = options?.count === "exact";
    this.headOnly = Boolean(options?.head);
    return this;
  }

  insert(payload: unknown) {
    this.mode = "insert";
    this.payload = payload;
    return this;
  }

  update(payload: Record<string, unknown>) {
    this.mode = "update";
    this.payload = payload;
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  upsert(payload: unknown, options?: { onConflict?: string }) {
    this.mode = "upsert";
    this.payload = payload;
    this.upsertKey = options?.onConflict?.split(",")[0] || "id";
    return this;
  }

  eq(field: string, value: unknown) {
    this.filters.push({ field, op: "eq", value });
    return this;
  }
  neq(field: string, value: unknown) {
    this.filters.push({ field, op: "neq", value });
    return this;
  }
  gte(field: string, value: unknown) {
    this.filters.push({ field, op: "gte", value });
    return this;
  }
  lte(field: string, value: unknown) {
    this.filters.push({ field, op: "lte", value });
    return this;
  }
  ilike(field: string, value: unknown) {
    this.filters.push({ field, op: "ilike", value });
    return this;
  }
  in(field: string, values: unknown[]) {
    this.filters.push({ field, op: "in", value: values });
    return this;
  }
  or(expression: string) {
    this.filters.push({ field: "__or__", op: "or", value: expression });
    return this;
  }
  order(field: string, options?: { ascending?: boolean }) {
    this.orders.push({ field, ascending: options?.ascending !== false });
    return this;
  }
  limit(value: number) {
    this.limitValue = value;
    return this;
  }

  maybeSingle() {
    this.limitValue = 1;
    this.maybeSingleMode = true;
    return this;
  }

  single() {
    this.limitValue = 1;
    this.maybeSingleMode = true;
    return this;
  }

  private matches(row: Record<string, unknown>, filter: Filter): boolean {
    if (filter.field === "__or__") {
      const parts = String(filter.value).split(",");
      return parts.some((part) => {
        const dot = part.indexOf(".ilike.");
        if (dot < 0) return false;
        const field = part.slice(0, dot);
        const needle = part.slice(dot + 7).replace(/^%|%$/g, "").toLowerCase();
        return String(row[field] ?? "").toLowerCase().includes(needle);
      });
    }
    const actual = row[filter.field];
    switch (filter.op) {
      case "eq": return actual === filter.value;
      case "neq": return actual !== filter.value;
      case "gte": return String(actual ?? "") >= String(filter.value ?? "");
      case "lte": return String(actual ?? "") <= String(filter.value ?? "");
      case "ilike": return String(actual ?? "").toLowerCase() === String(filter.value ?? "").toLowerCase();
      case "in": return Array.isArray(filter.value) && filter.value.includes(actual);
      default: return true;
    }
  }

  private async populate(rows: Record<string, unknown>[]): Promise<Record<string, unknown>[]> {
    const db = await getMongoDb();
    if (!db) return rows;
    const plain = this.selectFields.includes("*");
    if (!plain && this.selectFields === "id") return rows;

    if (this.table === "products") {
      const ids = rows.map((r) => r.id).filter(Boolean);
      const categories = await db.collection("categories").find({}).toArray();
      const variants = await db.collection("product_variants").find({ product_id: { $in: ids } }).toArray();
      return rows.map((row) => ({
        ...row,
        categories: categories.find((c) => c.id === row.category_id) ?? null,
        product_variants: variants.filter((v) => v.product_id === row.id).map(normalized),
      }));
    }
    if (this.table === "product_variants" && this.selectFields.includes("products(")) {
      const productIds = rows.map((r) => r.product_id).filter(Boolean);
      const products = await db.collection("products").find({ id: { $in: productIds } }).toArray();
      return rows.map((row) => ({
        ...row,
        products: products.find((p) => p.id === row.product_id) ? normalized(products.find((p) => p.id === row.product_id)!) : null,
      }));
    }
    if (this.table === "orders") {
      const ids = rows.map((r) => r.id).filter(Boolean);
      const items = await db.collection("order_items").find({ order_id: { $in: ids } }).toArray();
      return rows.map((row) => ({ ...row, order_items: items.filter((i) => i.order_id === row.id).map(normalized) }));
    }
    if (this.table === "combos") {
      const ids = rows.map((r) => r.id).filter(Boolean);
      const items = await db.collection("combo_items").find({ combo_id: { $in: ids } }).toArray();
      return rows.map((row) => ({ ...row, combo_items: items.filter((i) => i.combo_id === row.id).map(normalized) }));
    }
    if (this.table === "combo_items" && this.selectFields.includes("product_variants")) {
      const variantIds = rows.map((r) => r.variant_id).filter(Boolean);
      const variants = await db.collection("product_variants").find({ id: { $in: variantIds } }).toArray();
      return rows.map((row) => ({
        ...row,
        product_variants: variants.find((v) => v.id === row.variant_id) ? normalized(variants.find((v) => v.id === row.variant_id)!) : null,
      }));
    }
    if (this.table === "reviews") {
      const productIds = rows.map((r) => r.product_id).filter(Boolean);
      const products = await db.collection("products").find({ id: { $in: productIds } }).toArray();
      return rows.map((row) => ({ ...row, products: products.find((p) => p.id === row.product_id) ? normalized(products.find((p) => p.id === row.product_id)!) : null }));
    }
    return rows;
  }

  then<TResult1 = MongoResult, TResult2 = never>(
    onfulfilled?: ((value: MongoResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<MongoResult> {
    await io();
    const db = await getMongoDb();
    if (!db) {
      return {
        data: null,
        error: {
          message: getMongoConnectionError() ?? "MongoDB is not configured",
        },
        count: null,
      };
    }

    const collection = db.collection(this.table);
    try {
      if (this.mode === "insert") {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
        const now = new Date().toISOString();
        const docs = rows.map((row) => ({
          id: crypto.randomUUID(),
          created_at: now,
          updated_at: now,
          ...(row as Record<string, unknown>),
        }));
        await collection.insertMany(docs);
        const normalizedRows = docs.map(normalized);
        if (this.limitValue === 1) {
          return { data: normalizedRows[0] ?? null, error: null };
        }
        return { data: normalizedRows, error: null };
      }

      if (this.mode === "upsert") {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload];
        const now = new Date().toISOString();
        const savedRows: Record<string, unknown>[] = [];

        for (const value of rows) {
          const row = value as Record<string, unknown>;
          const rowId = row.id;
          const id = rowId ?? crypto.randomUUID();
          const conflictValue =
            this.upsertKey === "id" ? id : row[this.upsertKey];
          if (conflictValue === undefined || conflictValue === null) {
            return {
              data: null,
              error: { message: `Upsert requires a value for ${this.upsertKey}` },
            };
          }

          const { created_at: createdAt, ...fields } = row;
          delete fields.id;
          const filter = { [this.upsertKey]: conflictValue };
          await collection.updateOne(
            filter,
            {
              $set: {
                ...fields,
                ...(rowId !== undefined ? { id: rowId } : {}),
                updated_at: now,
              },
              $setOnInsert: {
                ...(rowId === undefined ? { id } : {}),
                created_at: createdAt ?? now,
              },
            },
            { upsert: true }
          );
          const saved = await collection.findOne(filter);
          if (saved) savedRows.push(normalized(saved));
        }

        return {
          data:
            this.maybeSingleMode || savedRows.length === 1
              ? savedRows[0] ?? null
              : savedRows,
          error: null,
        };
      }

      if (this.mode === "update") {
        const dbRows = await collection.find({}).toArray();
        const targets = dbRows.map(normalized).filter((r) => this.filters.every((f) => this.matches(r, f)));
        for (const row of targets) {
          await collection.updateOne(
            { id: row.id },
            { $set: { ...(this.payload as Record<string, unknown>), updated_at: new Date().toISOString() } }
          );
        }
        const updated = await Promise.all(targets.map(async (row) => normalized(await collection.findOne({ id: row.id }) ?? { id: row.id })));
        return { data: this.limitValue === 1 ? updated[0] ?? null : updated, error: null };
      }

      if (this.mode === "delete") {
        const dbRows = await collection.find({}).toArray();
        const ids = dbRows.map(normalized).filter((r) => this.filters.every((f) => this.matches(r, f))).map((r) => r.id);
        await collection.deleteMany({ id: { $in: ids } });
        return { data: null, error: null };
      }

      const dbRows = await collection.find({}).toArray();
      let rows = dbRows.map(normalized).filter((r) => this.filters.every((f) => this.matches(r, f)));
      for (const order of this.orders) {
        rows = rows.sort((a, b) => {
          const av = String(a[order.field] ?? "");
          const bv = String(b[order.field] ?? "");
          const result = av < bv ? -1 : av > bv ? 1 : 0;
          return order.ascending ? result : -result;
        });
      }
      const count = rows.length;
      if (this.limitValue !== null) rows = rows.slice(0, this.limitValue);
      if (this.headOnly) return { data: null, error: null, count };
      rows = await this.populate(rows);
      if (this.maybeSingleMode) {
        return { data: rows[0] ?? null, count: this.countExact ? count : undefined, error: null };
      }
      return { data: rows, count: this.countExact ? count : undefined, error: null };
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : "MongoDB operation failed" } };
    }
  }
}
