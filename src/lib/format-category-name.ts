export function formatCategoryName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/(^|[\s&/-])([a-z])/g, (_, boundary: string, letter: string) =>
      `${boundary}${letter.toUpperCase()}`
    );
}
