import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync,
  cpSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_ROOT = dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUTPUT = '/output';
const OUTPUT_ROOT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? DEFAULT_OUTPUT);
const FOLDERS = ['game', 'screenshots'];
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function describePath(path) {
  return isAbsolute(path) ? path : resolve(path);
}

function requireSourceDirectory(name) {
  const path = join(SOURCE_ROOT, name);
  let info;
  try {
    info = lstatSync(path);
  } catch (error) {
    throw new Error(`Required source directory is missing: ${path}`, { cause: error });
  }
  if (!info.isDirectory()) {
    throw new Error(`Expected a directory at ${path}`);
  }
  return path;
}

function sortedEntries(path) {
  return readdirSync(path, { withFileTypes: true })
    .sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
}

function copyTreeSorted(source, destination) {
  mkdirSync(destination, { recursive: true, mode: 0o755 });
  for (const entry of sortedEntries(source)) {
    const sourcePath = join(source, entry.name);
    const destinationPath = join(destination, entry.name);
    if (entry.isDirectory()) {
      copyTreeSorted(sourcePath, destinationPath);
      chmodSync(destinationPath, 0o755);
      continue;
    }
    if (!entry.isFile()) {
      throw new Error(`Refusing to package a link or special file: ${sourcePath}`);
    }
    cpSync(sourcePath, destinationPath, { dereference: false, force: true });
    chmodSync(destinationPath, 0o644);
  }
}

function prepareOutput() {
  if (OUTPUT_ROOT === SOURCE_ROOT) {
    throw new Error('MAKEFUN_OUTPUT_DIR must not be the project source directory.');
  }
  mkdirSync(OUTPUT_ROOT, { recursive: true, mode: 0o755 });
  for (const name of readdirSync(OUTPUT_ROOT)) {
    rmSync(join(OUTPUT_ROOT, name), { recursive: true, force: true });
  }
}

function copyRequiredFolders() {
  for (const name of FOLDERS) {
    const source = requireSourceDirectory(name);
    const destination = join(OUTPUT_ROOT, name);
    copyTreeSorted(source, destination);
    chmodSync(destination, 0o755);
  }
}

function writeDossier() {
  let bytes;
  try {
    bytes = buildDossier(OUTPUT_ROOT, DOSSIER_CAPS);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not build make.fun dossier: ${message}`, { cause: error });
  }
  const dossierPath = join(OUTPUT_ROOT, 'dossier.json');
  writeFileSync(dossierPath, bytes, { mode: 0o644 });
  chmodSync(dossierPath, 0o644);
  return dossierPath;
}

function run() {
  prepareOutput();
  copyRequiredFolders();
  const dossierPath = writeDossier();
  console.log(`Packaged game and screenshots to ${describePath(OUTPUT_ROOT)}`);
  console.log(`Wrote dossier: ${dossierPath}`);
}

try {
  run();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`BATIK TERRACE GP packaging failed: ${message}`);
  process.exitCode = 1;
}
