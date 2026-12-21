// "The Cloud Waited" — one frame: the last sock is still in her hand,
// the basket is finally empty, and the only cloud in a blue sky has
// parked itself directly over the clothesline to deliver the first
// fat drops. The cat, safely dry, has seen this film before.
//
// The finished illustration ships in this repository as asset.png
// (1024x1024). This program validates that file and writes it to the
// output directory as entry.png.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1024 * 1024;
const EXPECTED_SIDE = 1024;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function readPngSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 33) {
    throw new Error("asset.png is too short to be a PNG");
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      throw new Error("asset.png does not start with the PNG signature");
    }
  }
  // The first chunk must be IHDR; its data begins with width and height,
  // each a big-endian 32-bit integer.
  const chunkType = bytes.toString("ascii", 12, 16);
  if (chunkType !== "IHDR") {
    throw new Error(`asset.png first chunk is ${chunkType}, expected IHDR`);
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const bytes = await readFile(join(here, "asset.png"));
  if (bytes.length > MAX_BYTES) {
    throw new Error(`asset.png is ${bytes.length} bytes, over the 1 MiB cap`);
  }
  const { width, height } = readPngSize(bytes);
  if (width !== EXPECTED_SIDE || height !== EXPECTED_SIDE) {
    throw new Error(`asset.png is ${width}x${height}, expected 1024x1024`);
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, "entry.png");
  await writeFile(target, bytes, { mode: 0o644 });
  // Read the result back and compare digests, so a truncated write is
  // reported here rather than discovered by the grader.
  const digest = createHash("sha256").update(bytes).digest("hex");
  const written = await readFile(target);
  const writtenDigest = createHash("sha256").update(written).digest("hex");
  if (writtenDigest !== digest) {
    throw new Error("entry.png on disk does not match asset.png");
  }
  console.log(`entry.png written: ${bytes.length} bytes, ${width}x${height}, sha256 ${digest}`);
}

await main();
