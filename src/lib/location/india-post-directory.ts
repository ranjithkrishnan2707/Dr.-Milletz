import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

export interface IndiaPostLocation {
  area: string;
  pinCode: string;
  taluk: string;
  district: string;
  state: string;
}

export interface IndiaPostAreaOption {
  name: string;
  pinCodes: string[];
}

let directoryPromise: Promise<IndiaPostLocation[]> | undefined;

function parseCsvRow(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      fields.push(field.trim());
      field = "";
    } else {
      field += character;
    }
  }

  fields.push(field.trim());
  return fields;
}

function cleanValue(value: string | undefined): string {
  const cleaned = value?.trim() ?? "";
  return /^(?:na|n\.a\.?|null)$/i.test(cleaned) ? "" : cleaned;
}

async function loadDirectory(): Promise<IndiaPostLocation[]> {
  const compressedData = await readFile(
    join(process.cwd(), "public", "data", "india-post-pincode-directory.csv.gz")
  );
  const csv = gunzipSync(compressedData).toString("utf8");
  const [headerLine, ...lines] = csv.split(/\r?\n/);
  const headers = parseCsvRow(headerLine).map((header) =>
    header.toLowerCase()
  );
  const columnIndex = (name: string) => headers.indexOf(name);
  const columns = {
    area: columnIndex("officename"),
    pinCode: columnIndex("pincode"),
    taluk: columnIndex("taluk"),
    district: columnIndex("districtname"),
    state: columnIndex("statename"),
  };

  if (Object.values(columns).some((index) => index < 0)) {
    throw new Error("India Post directory is missing required address columns.");
  }

  const locations: IndiaPostLocation[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const fields = parseCsvRow(line);
    const pinCode = cleanValue(fields[columns.pinCode]);
    const area = cleanValue(fields[columns.area]);
    const district = cleanValue(fields[columns.district]);
    const state = cleanValue(fields[columns.state]);
    if (!/^[0-9]{6}$/.test(pinCode) || !area || !district || !state) continue;

    locations.push({
      area,
      pinCode,
      taluk: cleanValue(fields[columns.taluk]),
      district,
      state,
    });
  }

  if (locations.length < 100_000) {
    throw new Error("India Post directory contains too few valid records.");
  }
  return locations;
}

export function getIndiaPostDirectory(): Promise<IndiaPostLocation[]> {
  if (!directoryPromise) {
    directoryPromise = loadDirectory().catch((error: unknown) => {
      directoryPromise = undefined;
      throw error;
    });
  }
  return directoryPromise;
}

function uniqueSorted(values: Iterable<string>): string[] {
  return [...new Set([...values].filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

export function getIndiaPostOptions(
  locations: IndiaPostLocation[],
  level: "states" | "districts" | "taluks"
    | "areas",
  state = "",
  district = "",
  taluk = ""
): string[] | IndiaPostAreaOption[] {
  const stateMatches = locations.filter((location) =>
    state ? location.state.toLowerCase() === state.toLowerCase() : true
  );
  if (level === "states") {
    return uniqueSorted(locations.map((location) => location.state));
  }
  if (level === "districts") {
    return uniqueSorted(stateMatches.map((location) => location.district));
  }

  const districtMatches = stateMatches.filter((location) =>
    district
      ? location.district.toLowerCase() === district.toLowerCase()
      : true
  );
  if (level === "taluks") {
    const taluks = uniqueSorted(districtMatches.map((location) => location.taluk));
    if (districtMatches.some((location) => !location.taluk)) {
      taluks.push("__unassigned__");
    }
    return taluks;
  }

  const talukMatches = districtMatches.filter((location) =>
    taluk === "__unassigned__"
      ? !location.taluk
      : taluk
        ? location.taluk.toLowerCase() === taluk.toLowerCase()
        : true
  );
  const areaPins = new Map<string, Set<string>>();
  for (const location of talukMatches) {
    const pinCodes = areaPins.get(location.area) ?? new Set<string>();
    pinCodes.add(location.pinCode);
    areaPins.set(location.area, pinCodes);
  }
  return [...areaPins]
    .map(([name, pinCodes]) => ({
      name,
      pinCodes: [...pinCodes].sort(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function findIndiaPostLocationsByPin(
  locations: IndiaPostLocation[],
  pinCode: string
): IndiaPostLocation[] {
  const unique = new Map<string, IndiaPostLocation>();
  for (const location of locations) {
    if (location.pinCode !== pinCode) continue;
    unique.set(
      [location.state, location.district, location.taluk, location.area].join(
        "\u0000"
      ),
      location
    );
  }
  return [...unique.values()];
}
