// Reads a ZIP in memory (docx, pptx, xlsx, epub). No dependency.
import { inflateRawSync } from "node:zlib";
export function unzip(buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--)
    if (buf.readUInt32LE(i) === 0x06054b50) {
      e = i;
      break;
    }
  if (e < 0) throw new Error("not a zip file");
  const files = new Map();
  let p = buf.readUInt32LE(e + 16),
    n = buf.readUInt16LE(e + 10);
  while (n-- > 0 && buf.readUInt32LE(p) === 0x02014b50) {
    const method = buf.readUInt16LE(p + 10),
      size = buf.readUInt32LE(p + 20),
      nl = buf.readUInt16LE(p + 28),
      xl = buf.readUInt16LE(p + 30),
      cl = buf.readUInt16LE(p + 32),
      at = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nl);
    files.set(name, () => {
      const s = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28),
        raw = buf.subarray(s, s + size);
      return method === 8 ? inflateRawSync(raw) : Buffer.from(raw);
    });
    p += 46 + nl + xl + cl;
  }
  return files;
}
export const xmlText = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
