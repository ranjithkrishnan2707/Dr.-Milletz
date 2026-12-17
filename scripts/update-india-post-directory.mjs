import { gzipSync } from "node:zlib";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const sourceUrl =
  "https://data.gov.in/sites/default/files/all_india_pin_code.csv";
const outputPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../public/data/india-post-pincode-directory.csv.gz"
);
const temporaryPath = `${outputPath}.tmp`;
const requiredColumns = [
  "officename",
  "pincode",
  "taluk",
  "districtname",
  "statename",
];

const response = await fetch(sourceUrl);
if (!response.ok) {
  throw new Error(
    `Could not download the India Post directory (HTTP ${response.status}).`
  );
}

const csv = Buffer.from(await response.arrayBuffer());
const header = csv.toString("utf8", 0, csv.indexOf(10)).replace(/^\uFEFF/, "");
const columns = header.split(",").map((column) => column.trim().toLowerCase());
const missingColumns = requiredColumns.filter(
  (column) => !columns.includes(column)
);
const rowCount = csv.toString("utf8").split(/\r?\n/).length - 1;

if (missingColumns.length > 0 || rowCount < 100_000) {
  throw new Error(
    `Downloaded directory failed validation: ${missingColumns.length ? `missing columns ${missingColumns.join(", ")}` : ""}${missingColumns.length && rowCount < 100_000 ? "; " : ""}${rowCount < 100_000 ? `only ${rowCount} records found` : ""}`
  );
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(temporaryPath, gzipSync(csv, { level: 9 }));
await rename(temporaryPath, outputPath);
console.log(
  `Updated ${outputPath} with ${rowCount.toLocaleString()} India Post records from ${sourceUrl}.`
);
