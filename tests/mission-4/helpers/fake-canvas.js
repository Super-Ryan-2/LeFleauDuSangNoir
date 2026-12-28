"use strict";

const zlib = require("node:zlib");

function parseColor(color) {
  const value = String(color).trim();
  let match = /^#([0-9a-f]{6})$/i.exec(value);
  if (match) {
    const hex = match[1];
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1];
  }
  match = /^#([0-9a-f]{3})$/i.exec(value);
  if (match) {
    const hex = match[1].split("").map((part) => part + part).join("");
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1];
  }
  match = /^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*(?:,\s*([0-9.]+)\s*)?\)$/i.exec(value);
  if (!match) throw new Error(`Couleur factice non reconnue: ${color}`);
  return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] === undefined ? 1 : Number(match[4])];
}

class FakeContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = "#000000";
    this.imageSmoothingEnabled = true;
    this.calls = [];
  }

  fillRect(x, y, width, height) {
    const rgba = parseColor(this.fillStyle);
    this.calls.push({ color: this.fillStyle, x, y, width, height });
    const left = Math.max(0, Math.round(x));
    const top = Math.max(0, Math.round(y));
    const right = Math.min(this.canvas.width, Math.round(x + width));
    const bottom = Math.min(this.canvas.height, Math.round(y + height));
    for (let py = top; py < bottom; py += 1) {
      for (let px = left; px < right; px += 1) {
        const index = (py * this.canvas.width + px) * 4;
        const data = this.canvas.data;
        const sourceAlpha = rgba[3];
        const destinationAlpha = data[index + 3] / 255;
        const outputAlpha = sourceAlpha + destinationAlpha * (1 - sourceAlpha);
        if (outputAlpha <= 0) {
          data[index] = data[index + 1] = data[index + 2] = data[index + 3] = 0;
          continue;
        }
        for (let channel = 0; channel < 3; channel += 1) {
          data[index + channel] = Math.round((rgba[channel] * sourceAlpha + data[index + channel] * destinationAlpha * (1 - sourceAlpha)) / outputAlpha);
        }
        data[index + 3] = Math.round(outputAlpha * 255);
      }
    }
  }

  getImageData(x, y, width, height) {
    const output = new Uint8ClampedArray(width * height * 4);
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const sourceX = x + column;
        const sourceY = y + row;
        const target = (row * width + column) * 4;
        if (sourceX < 0 || sourceY < 0 || sourceX >= this.canvas.width || sourceY >= this.canvas.height) continue;
        const source = (sourceY * this.canvas.width + sourceX) * 4;
        for (let channel = 0; channel < 4; channel += 1) output[target + channel] = this.canvas.data[source + channel];
      }
    }
    return { data: output, width, height };
  }
}

class FakeCanvas {
  constructor(width = 300, height = 150) {
    this._width = width;
    this._height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
    this.context = new FakeContext(this);
  }

  get width() { return this._width; }
  set width(value) {
    this._width = Number(value);
    this.data = new Uint8ClampedArray(this._width * this._height * 4);
  }
  get height() { return this._height; }
  set height(value) {
    this._height = Number(value);
    this.data = new Uint8ClampedArray(this._width * this._height * 4);
  }
  getContext(type) { return type === "2d" ? this.context : null; }
}

function createFakeDocument() {
  return {
    createElement(tag) {
      if (tag !== "canvas") throw new Error(`Élément factice non pris en charge: ${tag}`);
      return new FakeCanvas(0, 0);
    }
  };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([length, name, data, checksum]);
}

function encodePNG(canvas) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(canvas.width, 0);
  header.writeUInt32BE(canvas.height, 4);
  header[8] = 8;
  header[9] = 6;
  const raw = Buffer.alloc((canvas.width * 4 + 1) * canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    const row = y * (canvas.width * 4 + 1);
    raw[row] = 0;
    Buffer.from(canvas.data.buffer, canvas.data.byteOffset + y * canvas.width * 4, canvas.width * 4).copy(raw, row + 1);
  }
  return Buffer.concat([
    signature,
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function hexPixel(data, index) {
  return `#${[data[index], data[index + 1], data[index + 2]].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

module.exports = { FakeCanvas, FakeContext, createFakeDocument, encodePNG, parseColor, hexPixel };
