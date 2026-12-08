"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "..");

function katalog() {
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "katalog.js"), "utf8"), box);
  return box.window.DEHAYUK.game;
}

function audit(cetak) {
  const out = { errors: [], warnings: [], passed: [] };
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, "game-contract.json"), "utf8"));
  const games = katalog();
  const slugs = games.map((g) => g.slug);
  const listed = Object.keys(contract.games);
  const error = (s) => out.errors.push(s);
  const pass = (s) => out.passed.push(s);

  slugs.filter((s) => !contract.games[s]).forEach((s) => error("game belum memiliki kontrak: " + s));
  listed.filter((s) => !slugs.includes(s)).forEach((s) => error("kontrak menunjuk game yang tidak ada: " + s));
  if (new Set(slugs).size !== slugs.length) error("slug katalog tidak unik");

  for (const game of games) {
    const c = contract.games[game.slug]; if (!c) continue;
    const offline = game.offline !== false;
    const html = fs.readFileSync(path.join(root, game.slug, "index.html"), "utf8");
    if (c.offline !== offline) error(game.slug + ": status offline kontrak berbeda dari katalog");
    if (!/^(legacy|contract|not-applicable)$/.test(c.progress)) error(game.slug + ": integrasi progress tidak dikenal atau masih pending");
    if (c.progress === "not-applicable" && !c.progressReason) error(game.slug + ": pengecualian progress wajib memiliki alasan");
    if (c.progress === "contract" && !/DehayukKit\s*&&\s*window\.DehayukKit\.session|DehayukKit\.session|\.session\.start/.test(html)) {
      error(game.slug + ": ditandai memakai session contract tetapi integrasinya tidak ditemukan");
    }
    if (c.rewardEligible) error(game.slug + ": reward tidak boleh aktif sebelum hasil server-terverifikasi tersedia");
    const actions = Array.from(html.matchAll(/data-dh-action=["']([^"']+)["']/g), (m) => m[1]);
    actions.filter((a) => !contract.policy.menuActions.includes(a) && a !== "challenge")
      .forEach((a) => error(game.slug + ": aksi menu di luar kontrak: " + a));
    if (!contract.policy.legacyChallengeVisible && /data-dh-action=["']challenge["']/.test(html) &&
        !fs.readFileSync(path.join(root, "kit", "v1", "kit.css"), "utf8").includes(".dh-no-offline-challenge")) {
      error(game.slug + ": Tantang Offline lama kembali terlihat");
    }
  }

  const online = listed.filter((s) => contract.games[s].online);
  if (contract.policy.publicOnlineMatches !== "per-game" || contract.policy.maxConcurrentMatchesPerGame !== 1) {
    error("kebijakan pertandingan publik harus satu pertandingan aktif per game");
  }
  if (!online.length) error("minimal satu game harus membuka antrean online publik");
  const sw = JSON.parse(fs.readFileSync(path.join(root, "gelanggang.json"), "utf8"));
  const arenas = Object.entries(sw.arena || {}).flatMap(([g, aa]) => (aa || []).map((a) => g + "/" + a));
  const wanted = contract.policy.publicArena.game + "/" + contract.policy.publicArena.arena;
  if (arenas.length !== 1 || arenas[0] !== wanted) error("saklar publik harus hanya membuka " + wanted);
  const settings = JSON.parse(fs.readFileSync(path.join(root, "scripts", "gelanggang", "setelan.json"), "utf8"));
  const publicGame = settings[contract.policy.publicArena.game];
  if (!publicGame || Object.keys(publicGame.arena || {}).length !== 1 || !publicGame.arena[contract.policy.publicArena.arena]) {
    error("setelan Gelanggang harus memiliki tepat satu arena publik");
  }
  if (contract.policy.cryptoRewardsEnabled) error("crypto belum boleh diaktifkan pada fase standardisasi");
  if (!out.errors.length) pass(slugs.length + " game mengikuti kontrak platform v" + contract.version);
  if (!out.errors.length) pass("maksimal satu pertandingan aktif per game; game online: " + online.join(", ") + "; arena pilot: " + wanted);

  if (cetak !== false) {
    out.passed.forEach((s) => console.log("OK     " + s));
    out.warnings.forEach((s) => console.log("AWAS   " + s));
    out.errors.forEach((s) => console.log("GAGAL  " + s));
  }
  return out;
}

module.exports = { audit };
if (require.main === module) process.exit(audit(true).errors.length ? 1 : 0);
