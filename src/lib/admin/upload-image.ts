export async function uploadAdminImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
  const data = (await response.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error ?? `Image upload failed (${response.status}).`);
  }
  if (!data.url) {
    throw new Error("The upload did not return an image URL.");
  }
  return data.url;
}
