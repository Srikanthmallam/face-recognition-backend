#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

function readJson(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function fileExistsNonEmpty(filePath) {
  try {
    const stat = fs.statSync(filePath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

function getClient(url) {
  return url.startsWith('https:') ? https : http;
}

function download(url, destPath, retries = 3) {
  return new Promise((resolve, reject) => {
    const tmpPath = destPath + '.partial';
    const client = getClient(url);
    const request = client.get(url, (response) => {
      if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        // Handle redirect
        return resolve(download(response.headers.location, destPath, retries));
      }
      if (response.statusCode !== 200) {
        return reject(new Error(`HTTP ${response.statusCode} for ${url}`));
      }
      ensureDir(path.dirname(destPath));
      const file = fs.createWriteStream(tmpPath);
      response.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          fs.renameSync(tmpPath, destPath);
          resolve();
        });
      });
    });
    request.on('error', async (err) => {
      if (retries > 0) {
        setTimeout(() => {
          download(url, destPath, retries - 1).then(resolve).catch(reject);
        }, 500 * (4 - retries));
      } else {
        reject(err);
      }
    });
  });
}

function log(msg) {
  console.log(msg);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const repoRoot = process.cwd();
  const manifestPath = path.join(repoRoot, 'scripts', 'models.manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error('models.manifest.json not found at scripts/models.manifest.json');
    process.exit(1);
  }
  const manifest = readJson(manifestPath);
  const baseOverride = process.env.MODEL_BASE_URL || '';
  const destDir = path.join(repoRoot, manifest.destination || path.join('public', 'models'));
  ensureDir(destDir);

  const wantsVerifyOnly = args.has('--verify') || args.has('--verify-only');
  const verifyOrDownload = args.has('--verify-or-download');
  const ifMissing = args.has('--if-missing');

  const missing = [];
  for (const file of manifest.files) {
    const filePath = path.join(destDir, file.name);
    if (!fileExistsNonEmpty(filePath)) {
      missing.push({ file, filePath });
    }
  }

  if (wantsVerifyOnly) {
    if (missing.length > 0) {
      console.error(`Missing ${missing.length} model file(s).`);
      for (const m of missing) console.error(`- ${m.file.name}`);
      process.exit(2);
    }
    log('All model files present.');
    return;
  }

  if (ifMissing && missing.length === 0) {
    log('Models already present. Skipping download.');
    return;
  }

  if (verifyOrDownload && missing.length === 0) {
    log('All model files present.');
    return;
  }

  if (missing.length === 0) {
    log('No files to download.');
    return;
  }

  log(`Downloading ${missing.length} model file(s) to ${path.relative(repoRoot, destDir)} ...`);
  for (const { file, filePath } of missing) {
    const url = baseOverride ? `${baseOverride.replace(/\/$/, '')}/${file.name}` : file.url;
    log(`- ${file.name}`);
    await download(url, filePath).catch((err) => {
      console.error(`Failed to download ${file.name}: ${err.message}`);
      process.exitCode = 3;
    });
  }

  if (process.exitCode && process.exitCode !== 0) {
    console.error('Some files failed to download.');
    process.exit(process.exitCode);
  }

  log('Model download complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


