/* Static integration audit for the published Taman Carita 3D build.
 * No browser, installation, network request, or save-data mutation is needed.
 * node scripts/uji-taman-assets.mjs [--inventory]
 * --inventory emits the conservative complete offline inventory as JSON. It
 * includes the game's assets and lazy modules, but not unused Three.js examples.
 * It is an asset-integrity test, not a substitute for gameplay/browser tests.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const ORIGIN = 'https://dehayuk.test';
const ENTRY = '/taman-carita/index.html';
const APP = '/taman-carita/app';

function walk(dir, prefix) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const local = path.join(dir, entry.name);
    const url = `${prefix}/${entry.name}`;
    return entry.isDirectory() ? walk(local, url) : [url];
  });
}

export function auditTamanAssets(root = DEFAULT_ROOT) {
  root = path.resolve(root);
  const files = walk(path.join(root, 'taman-carita'), '/taman-carita');
  const exactPaths = new Set(files);
  const casePaths = new Map(files.map((name) => [name.toLowerCase(), name]));
  const errors = [];
  const warnings = [];
  const used = new Set();
  const modules = new Set();
  const styles = new Set();
  const queue = [];
  const checked = new Set();
  let references = 0;
  const localPath = (url) => path.join(root, ...url.split('/').filter(Boolean));
  const read = (url) => fs.readFileSync(localPath(url), 'utf8');

  function localUrl(ref, from, runtime = false) {
    if (!ref || /^(?:data:|blob:|mailto:|tel:|#)/i.test(ref)) return null;
    if (runtime && /^\/(assets|css|js)\//.test(ref)) ref = APP + ref;
    const u = new URL(ref, ORIGIN + from);
    if (u.origin !== ORIGIN) return null;
    return decodeURIComponent(u.pathname);
  }

  function add(ref, from, kind = 'asset', runtime = false) {
    const url = localUrl(ref, from, runtime);
    if (!url) return;
    references++;
    // The game's home link is a navigation target, not a required asset.
    if (!url.startsWith('/taman-carita/')) {
      if (!fs.existsSync(localPath(url))) errors.push(`${from}: missing external game dependency ${url}`);
      return;
    }
    if (!exactPaths.has(url)) {
      const actual = casePaths.get(url.toLowerCase());
      errors.push(`${from}: ${actual ? `case mismatch ${url} (actual ${actual})` : `missing ${url}`}`);
      return;
    }
    used.add(url);
    if (kind === 'module' || kind === 'style') queue.push([url, kind]);
  }

  const html = read(ENTRY);
  used.add(ENTRY);
  const mapTag = html.match(/<script\b[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
  let imports = {};
  try { imports = JSON.parse(mapTag?.[1] || '{}').imports || {}; }
  catch (e) { errors.push(`Invalid game import map: ${e.message}`); }
  const prefixes = Object.keys(imports).filter((k) => k.endsWith('/')).sort((a, b) => b.length - a.length);
  function importRef(ref, from) {
    if (Object.hasOwn(imports, ref)) ref = imports[ref];
    else if (!/^(?:[./]|https?:)/.test(ref)) {
      const prefix = prefixes.find((k) => ref.startsWith(k));
      if (!prefix) { errors.push(`${from}: unresolved bare import ${ref}`); return; }
      ref = imports[prefix] + ref.slice(prefix.length);
    }
    add(ref, from, 'module');
  }

  // Only the live entry page is audited; app/index.html is an upstream server
  // template whose absolute URLs intentionally do not describe this deployment.
  for (const m of html.matchAll(/<(script|link|img|source)\b([^>]+)>/gi)) {
    const [, tag, attrs] = m;
    const values = Object.fromEntries([...attrs.matchAll(/([\w-]+)\s*=\s*["']([^"']*)["']/g)].map((v) => [v[1].toLowerCase(), v[2]]));
    if (tag.toLowerCase() === 'link') {
      if (/^(stylesheet|preload|icon|apple-touch-icon|manifest)$/.test(values.rel || '')) {
        add(values.href, ENTRY, values.rel === 'stylesheet' ? 'style' : 'asset');
      }
    } else if (tag.toLowerCase() === 'script') {
      if (values.src) add(values.src, ENTRY, values.type === 'module' ? 'module' : 'asset');
    } else {
      if (values.src) add(values.src, ENTRY);
      for (const item of (values.srcset || '').split(',')) {
        const ref = item.trim().split(/\s+/)[0];
        if (ref) add(ref, ENTRY);
      }
    }
  }

  // Include all application lazy-entry modules. Some modules are selected via
  // variables at runtime; traversing them all avoids pretending the boot graph
  // alone is sufficient for a complete offline save.
  for (const file of files) {
    if (file.startsWith(APP + '/js/') && file.endsWith('.js')) add(file, ENTRY, 'module');
    if (file.startsWith(APP + '/css/') && file.endsWith('.css')) add(file, ENTRY, 'style');
  }

  while (queue.length) {
    const [file, kind] = queue.shift();
    const key = `${kind}:${file}`;
    if (checked.has(key)) continue;
    checked.add(key);
    const src = read(file);
    if (kind === 'module') {
      modules.add(file);
      // Literal static imports/re-exports and literal dynamic imports. Comments
      // are removed linewise before matching, avoiding examples in JSDoc.
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const m of code.matchAll(/\b(?:import|export)\s+(?:[^;"']*?\s+from\s*)?["']([^"']+)["']/g)) importRef(m[1], file);
      for (const m of code.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) importRef(m[1], file);
      for (const m of code.matchAll(/["'](\/(?:assets|css|js)\/[^"'`\s{}$]+\.[a-z0-9]+(?:\?[^"']*)?)["']/gi)) {
        add(m[1], file, m[1].includes('/css/') ? 'style' : 'asset', true);
      }
    } else {
      styles.add(file);
      for (const m of src.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^'"\s)]+))\s*\)/gi)) add(m[1] || m[2] || m[3], file);
    }
  }

  // Validate the concrete model/audio/art manifest members, not just the
  // manifest files. Templates such as `${MODELS}${entry.file}` cannot be proved
  // by checking import syntax alone.
  for (const family of ['models', 'audio', 'art']) {
    const base = `${APP}/assets/${family}/`;
    const manifest = base + 'manifest.json';
    add(manifest, ENTRY);
    const data = JSON.parse(read(manifest));
    if (family === 'models') for (const name of Object.keys(data.files || {})) add(name, manifest);
    const visit = (node) => {
      if (!node || typeof node !== 'object') return;
      for (const [key, value] of Object.entries(node)) {
        if ((key === 'file' || key === 'ogg') && typeof value === 'string' && /\.[a-z0-9]+$/i.test(value)) add(value, manifest);
        else if (value && typeof value === 'object') visit(value);
      }
    };
    visit(data);
  }
  const musicList = `${APP}/assets/audio/music/tracks.json`;
  add(musicList, ENTRY);
  for (const track of JSON.parse(read(musicList)).tracks || []) {
    for (const format of ['ogg', 'm4a']) add(`${track.file}.${format}`, musicList);
  }

  // GLB external buffers/textures are legal but must be included too. The
  // current generated GLBs are self-contained; catch a future export changing
  // that assumption without adding its companion file.
  for (const file of files.filter((name) => name.endsWith('.glb'))) {
    const bytes = fs.readFileSync(localPath(file));
    if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'glTF') {
      errors.push(`${file}: invalid GLB header`);
      continue;
    }
    const jsonLength = bytes.readUInt32LE(12);
    try {
      const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
      for (const entry of [...gltf.buffers || [], ...gltf.images || []]) if (entry.uri) add(entry.uri, file);
    } catch (e) { errors.push(`${file}: invalid GLB JSON ${e.message}`); }
  }

  const assets = files.filter((file) => file.startsWith(APP + '/assets/') && !/\.(?:md|txt)$/i.test(file));
  const runtime = new Set([...used, ...assets]);
  const runtimeFiles = [...runtime].sort();
  const unusedVendor = files.filter((file) => file.startsWith(APP + '/vendor/') && !modules.has(file));
  const bytesOf = (list) => list.reduce((n, file) => n + fs.statSync(localPath(file)).size, 0);
  const inventoryGroups = {};
  for (const file of runtimeFiles) {
    const group = file.startsWith(APP + '/assets/') ? file.slice((APP + '/assets/').length).split('/')[0]
      : file.startsWith(APP + '/vendor/') ? 'vendor-runtime' : 'application';
    const row = inventoryGroups[group] ||= { files: 0, bytes: 0 };
    row.files++;
    row.bytes += fs.statSync(localPath(file)).size;
  }
  if (!modules.has(APP + '/js/net/socket.js')) errors.push('Published entry does not reach the static solo socket');
  if (/\bnew\s+WebSocket\s*\(/.test(read(APP + '/js/net/socket.js'))) errors.push('Static solo socket unexpectedly requires a WebSocket server');
  if (!html.includes('name="hh-assets"')) errors.push('Published entry is missing the asset base metadata');
  if (runtimeFiles.some((file) => /\/(?:node_modules|test|server)\//.test(file))) errors.push('Offline inventory includes non-browser source');
  warnings.push('Inventory is conservative: it includes optional models and both audio formats; browser storage may not fit a complete offline copy.');
  return {
    entry: ENTRY, references, modules: modules.size, styles: styles.size,
    modelFiles: files.filter((name) => name.endsWith('.glb')).length,
    offlineFiles: runtimeFiles.length, offlineBytes: bytesOf(runtimeFiles),
    unusedVendorFiles: unusedVendor.length, unusedVendorBytes: bytesOf(unusedVendor), inventoryGroups,
    errors: [...new Set(errors)], warnings, runtimeFiles,
    vendorRuntime: [...modules].filter((file) => file.startsWith(APP + '/vendor/')).sort(),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const report = auditTamanAssets();
  const { runtimeFiles, vendorRuntime, ...summary } = report;
  console.log(JSON.stringify(process.argv.includes('--inventory') ? report : summary, null, 2));
  if (report.errors.length) process.exitCode = 1;
}
