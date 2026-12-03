import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI?.trim();
const databaseName = process.env.MONGODB_DB?.trim() || "drmillets";

if (!uri) {
  throw new Error("Set MONGODB_URI in .env.local before adding the product.");
}

const slug = "ragi-choco-malt";
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });

try {
  await client.connect();
  const database = client.db(databaseName);
  const products = database.collection("products");
  const existing = await products.findOne({ slug }, { projection: { id: 1 } });

  if (existing) {
    console.log("Ragi Choco Malt already exists; no database changes were made.");
  } else {
    const productId = randomUUID();
    const createdAt = new Date().toISOString();
    const product = {
      id: productId,
      sku: "RAGI-CHOCO-MALT-200G",
      name: "Ragi Choco Malt",
      slug,
      category_id: null,
      short_description:
        "An instant malt drink made with sprouted ragi, cocoa, nuts, makhana, and cardamom.",
      description:
        "A wholesome chocolate malt drink crafted with sprouted ragi, cocoa, nuts, makhana, and cardamom. Mix with hot or cold milk for an easy drink.",
      ingredients:
        "Sprouted ragi, cocoa, almonds, cashews, makhana, and cardamom.",
      preparation_instructions:
        "Add 2 tsp malt to one glass of hot or cold milk and mix well. Add country sugar as required. Do not add malt to raw milk before boiling.",
      storage_instructions:
        "Store in a cool, dry place. Keep the pouch sealed after opening.",
      nutritional_info: [],
      benefits: ["No preservatives", "No white sugar"],
      images: [
        "/images/products/ragi-choco-malt-cover.png",
        "/images/products/ragi-choco-malt-benefits.png",
        "/images/products/ragi-choco-malt-ingredients.png",
        "/images/products/ragi-choco-malt-kitchen.png",
        "/images/products/ragi-choco-malt-nature.png",
        "/images/products/ragi-choco-malt-preparation.png",
        "/images/products/ragi-choco-malt-wholesome.png",
      ],
      is_featured: false,
      is_best_seller: false,
      is_new_arrival: true,
      is_health_mix: true,
      is_active: true,
      avg_rating: 0,
      review_count: 0,
      created_at: createdAt,
      updated_at: createdAt,
    };

    await products.insertOne(product);
    try {
      await database.collection("product_variants").insertOne({
        id: randomUUID(),
        product_id: productId,
        weight_label: "200g",
        sku_suffix: "200G",
        original_price_inr: 250,
        discounted_price_inr: 250,
        stock_qty: 0,
        is_default: true,
        sort_order: 0,
      });
    } catch (error) {
      await products.deleteOne({ id: productId });
      throw error;
    }

    console.log(
      "Added Ragi Choco Malt (200g, ₹250). Set its stock quantity in Admin > Products before selling."
    );
  }
} catch (error) {
  console.error("Could not add Ragi Choco Malt:", error);
  process.exitCode = 1;
} finally {
  await client.close();
}
