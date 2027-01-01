export function safePhoto(url: string): string {
  const value = url.trim().slice(0, 240);
  if (!value) return "";
  if (value.startsWith("/food/") || value.startsWith("/api/media/") || value.startsWith("/stores/")) return value;
  if (/^https:\/\/raw\.githubusercontent\.com\/Suporte021\/demo-[a-z0-9-]+\/main\/img\/[A-Za-z0-9._-]+$/.test(value)) {
    return value;
  }
  if (/^https:\/\/suporte021\.github\.io\/demo-[a-z0-9-]+\/img\/[A-Za-z0-9._-]+$/.test(value)) {
    return value;
  }
  return "";
}

export function safeColor(value: string, fallback = "#9a3412"): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

export function demoImage(repo: string, file: string): string {
  return `https://raw.githubusercontent.com/Suporte021/${repo}/main/img/${file}`;
}
