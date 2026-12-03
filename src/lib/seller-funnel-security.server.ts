const HEX = "0123456789abcdef";

export function generateSellerLeadToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => HEX[byte >> 4]! + HEX[byte & 15]!).join("");
}

export async function hashSellerLeadToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const bytes = new Uint8Array(digest);
  return Array.from(bytes, (byte) => HEX[byte >> 4]! + HEX[byte & 15]!).join("");
}

export function equalSellerLeadHashes(received: string, stored: string): boolean {
  if (received.length !== stored.length || received.length !== 64) return false;
  let difference = 0;
  for (let index = 0; index < received.length; index += 1) {
    difference |= received.charCodeAt(index) ^ stored.charCodeAt(index);
  }
  return difference === 0;
}
