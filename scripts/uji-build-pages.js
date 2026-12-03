// Pengaman agar paket produksi tidak kehilangan runtime penting atau membocorkan sumber pengembangan.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const out = path.join(root, "dist");
const wajib = ["index.html", "manifest.webmanifest", "sw.js", "katalog.js", "_headers", "_redirects", "_routes.json"];
const terlarang = ["android", "scripts", "netlify", "node_modules", "package.json", "package-lock.json", "capacitor.config.json"];

function katalog() {
  const saved = global.window;
  global.window = {};
  require(path.join(root, "katalog.js"));
  const data = global.window.DEHAYUK;
  global.window = saved;
  return data;
}

function walk(dir, result = []) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) walk(file, result);
    else result.push(file);
  }
  return result;
}

function main() {
  const errors = [];
  if (!fs.existsSync(out)) errors.push("dist belum dibuat; jalankan npm run build:pages");
  if (!errors.length) {
    for (const file of wajib) if (!fs.existsSync(path.join(out, file))) errors.push(`berkas wajib hilang: ${file}`);
    for (const file of terlarang) if (fs.existsSync(path.join(out, file))) errors.push(`berkas pengembangan ikut terbit: ${file}`);
    for (const game of katalog().game) if (!fs.existsSync(path.join(out, game.slug, "index.html"))) errors.push(`game hilang: ${game.slug}`);
    const leakedArtwork = walk(out).find((file) => file.split(path.sep).includes("artwork"));
    if (leakedArtwork) errors.push(`artwork master ikut terbit: ${path.relative(out, leakedArtwork)}`);
  }
  if (errors.length) { errors.forEach((e) => console.error("GAGAL  " + e)); process.exit(1); }
  const files = walk(out);
  const bytes = files.reduce((sum, file) => sum + fs.statSync(file).size, 0);
  console.log(`OK     paket Pages: ${files.length} berkas, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
}

main();
