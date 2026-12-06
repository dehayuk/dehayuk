// Membuat paket produksi Cloudflare Pages yang ramping tanpa mengubah sumber asli.
// Aset runtime game tetap disertakan agar PWA/offline dan Android tidak terganggu;
// artwork master, Android, alat pengembang, dan dokumentasi tidak ikut dipublikasikan.
const fs = require("fs");
const path = require("path");
const { run } = require("./buat-situs.js");

const root = path.join(__dirname, "..");
const out = path.join(root, "dist");
const commonDirs = ["font", "ikon", "info", "kartu", "kit", "main", "privasi", "pwa", "studio"];
const rootFiles = [
  "index.html", "game-tidak-tersedia.html", "katalog.js", "manifest.webmanifest",
  "og.png", "og-coffee-20261128.png", "online-public.css", "online-public.js",
  "portal-experience.css", "portal-theme.css", "pwa.css", "pwa.js", "robots.txt",
  "sitemap.xml", "sw.js", "app-ads.txt", "experience-release.json", "gelanggang.json",
  "_headers", "_redirects", "_routes.json"
];

function productionAsset(entry) {
  const rel = path.relative(root, entry).split(path.sep).join("/");
  if (rel.split("/").includes("artwork")) return false;
  if (/(^|\/)(tests?|spec)(\/|\.html$)/i.test(rel)) return false;
  if (/^balap-futuristik\/libs\/Editor(?:\.html|_files(?:\/|$))/i.test(rel)) return false;
  const three = "taman-carita/app/vendor/three/";
  if (!rel.startsWith(three)) return true;
  const file = rel.slice(three.length);
  // Taman Carita memakai Three WebGL + tiga addon saja. Paket upstream juga
  // membawa WebGPU, editor, XR, exporter, dan ratusan contoh yang tidak pernah
  // dimuat; jangan kirim semua itu ke setiap pemain.
  return file === "build/three.module.js" || file === "build/three.core.js" ||
    file === "examples/jsm/loaders/GLTFLoader.js" ||
    file === "examples/jsm/libs/meshopt_decoder.module.js" ||
    file === "examples/jsm/utils/SkeletonUtils.js" ||
    file === "examples/jsm/utils/BufferGeometryUtils.js" ||
    ["build", "examples", "examples/jsm", "examples/jsm/loaders", "examples/jsm/libs", "examples/jsm/utils"].includes(file);
}

function copyTree(source, target) {
  fs.cpSync(source, target, {
    recursive: true,
    filter: productionAsset
  });
}

function copyRequired(relative) {
  const source = path.join(root, relative);
  if (!fs.existsSync(source)) throw new Error(`Berkas produksi wajib tidak ada: ${relative}`);
  const target = path.join(out, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.statSync(source).isDirectory() ? copyTree(source, target) : fs.copyFileSync(source, target);
}

function main() {
  const { K } = run({ write: true });
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  for (const file of rootFiles) copyRequired(file);
  for (const dir of commonDirs) copyRequired(dir);
  for (const game of K.game) copyRequired(game.slug);

  console.log(`Paket Pages siap: dist (${K.game.length} game, tanpa berkas pengembangan/artwork master)`);
}

if (require.main === module) {
  try { main(); } catch (error) { console.error("GAGAL  " + error.message); process.exit(1); }
}

module.exports = { main, rootFiles, commonDirs };
