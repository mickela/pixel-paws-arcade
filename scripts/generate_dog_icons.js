const fs = require('fs');
const path = require('path');

// Helper to create a PNG buffer from 2D pixel array (0 = transparent, 1 = solid white/color)
function createPNG(pixels, width, height, colorRgba = [255, 255, 255, 255]) {
  const zlib = require('zlib');
  
  // PNG signature
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  
  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth: 8
  ihdr[9] = 6; // Color type: RGBA (6)
  ihdr[10] = 0; // Compression method
  ihdr[11] = 0; // Filter method
  ihdr[12] = 0; // Interlace method

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crc = crc32(Buffer.concat([typeBuf, data]));
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const rawData = Buffer.alloc(height * (width * 4 + 1));
  let pos = 0;

  for (let y = 0; y < height; y++) {
    rawData[pos++] = 0; // None filter
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const val = pixels[idx];
      if (val === 1) { // Solid color
        rawData[pos++] = colorRgba[0];
        rawData[pos++] = colorRgba[1];
        rawData[pos++] = colorRgba[2];
        rawData[pos++] = colorRgba[3];
      } else if (val === 2) { // Secondary color (cyan/accent)
        rawData[pos++] = 0;
        rawData[pos++] = 240;
        rawData[pos++] = 255;
        rawData[pos++] = 255;
      } else { // Transparent
        rawData[pos++] = 0;
        rawData[pos++] = 0;
        rawData[pos++] = 0;
        rawData[pos++] = 0;
      }
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

// CRC32 Helper
function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    }
  }
  return ~c >>> 0;
}

// 22x22 Pixel Dog Tray Template Silhouette
// Floppy ears, snout, body, tail
const trayDogMap = [
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,
  0,0,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,
  0,0,1,1,1,1,0,0,1,1,1,1,0,0,1,1,1,1,0,0,0,0,
  0,0,0,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0,0,0,0,0,
  0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,
  0,0,0,0,0,1,1,0,1,1,1,1,0,1,1,0,0,0,0,0,0,0,
  0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,
  0,0,0,0,0,0,1,1,1,0,0,1,1,1,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,
  0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,
  0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,0,
  0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,0,
  0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,
  0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,
  0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,
  0,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,0,0,0,0,0,0,
  0,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,0,0,0,0,0,0,
  0,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0
];

const trayPng = createPNG(trayDogMap, 22, 22, [255, 255, 255, 255]);
const appIconPng = createPNG(trayDogMap, 22, 22, [0, 240, 255, 255]);

const assetsDir = path.join(__dirname, '..', 'src', 'assets');
if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });

fs.writeFileSync(path.join(assetsDir, 'tray-icon.png'), trayPng);
fs.writeFileSync(path.join(assetsDir, 'icon.png'), appIconPng);

console.log('Generated macOS template dog icons in src/assets!');
