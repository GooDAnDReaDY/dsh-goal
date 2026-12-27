import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isLoopback } from './net-guard.js';
export { isLoopback };

/**
 * Host-side one-click updater for @goodandready/dsh-goal.
 * Based on canonical plugin-updater pattern from dsh-plugin-authoring.
 */

const UPDATE_HEADER = 'x-dsh-plugin-update';
const UPDATE_TIMEOUT_MS = 10 * 60_000;
const VERSION_CACHE_MS = 5 * 60_000;
let latestCache;

function header(request, name) {
  const value = request?.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

let hostLogger = null

/** Host logger injection (#221): keeps the server half off console.*. */
export function setUpdaterLogger(logger) {
  hostLogger = logger && typeof logger === 'object' ? logger : null
}

function logUpdaterError(message) {
  const target = hostLogger && (hostLogger.error || hostLogger.warn)
  if (typeof target === 'function') target.call(hostLogger, message)
}

function connectionOf(ctx) {
  if (!ctx || typeof ctx !== 'object') return null;
  try {
    if (ctx.reflect && typeof ctx.reflect.get === 'function') {
      return ctx.reflect.get('connection', false) || null;
    }
    return ctx.connection || null;
  } catch (err) {
    return null;
  }
}

function ownerPeer(peer) { return Boolean(peer) && peer.principal?.kind === 'owner'; }

export function isTrustedUpdateReadRequest(request, ctx, peer = undefined) {
  if (peer !== undefined) {
    const remote = request?.socket?.remoteAddress || request?.connection?.remoteAddress;
    return ownerPeer(peer) && isLoopback(remote);
  }
  const conn = connectionOf(ctx);
  if (conn && typeof conn.requestRejection === 'function') {
    try {
      if (conn.requestRejection(request) !== undefined) return false;
    } catch {
      return false;
    }
  }
  const token = process.env.DSH_GOAL_AUTH_TOKEN;
  if (token) {
    const headerVal = header(request, 'x-dsh-auth-token') || header(request, 'authorization');
    const clean = headerVal ? String(headerVal).replace(/^Bearer\s+/i, '').trim() : '';
    if (clean === token) return true;
  }
  const site = header(request, 'sec-fetch-site');
  if (site === 'cross-site') return false;
  const remote = request?.socket?.remoteAddress || request?.connection?.remoteAddress;
  return isLoopback(remote);
}

export function isTrustedUpdateRequest(request, peer = undefined) {
  if (header(request, UPDATE_HEADER) !== '1') return false;
  if (!isLoopback(request.socket?.remoteAddress)) return false;
  if (peer !== undefined) return ownerPeer(peer);
  const site = header(request, 'sec-fetch-site');
  if (site !== undefined && site !== 'same-origin') return false;
  const origin = header(request, 'origin');
  const host = header(request, 'host');
  if (origin === undefined || host === undefined) return false;
  try {
    const url = new URL(origin);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      isLoopback(url.hostname) &&
      url.host === host
    );
  } catch (err) {
    return false;
  }
}

function validProfileName(value) {
  return (
    typeof value === 'string' &&
    value !== '' &&
    value !== '.' &&
    value !== '..' &&
    !value.includes('/') &&
    !value.includes('\\') &&
    ![...value].some((c) => c.charCodeAt(0) <= 31 || c.charCodeAt(0) === 127)
  );
}

function profileNameFromArgv(argv) {
  for (let index = 2; index < argv.length; index += 1) {
    if (argv[index] === '--profile') return argv[index + 1];
    if (argv[index]?.startsWith('--profile=')) return argv[index].slice('--profile='.length);
  }
  return argv[2] === 'web' ? 'web' : undefined;
}

function findDshCliEntry() {
  const value = process.argv[1];
  if (value === undefined || value === '') return undefined;
  const entry = value.startsWith('file:') ? fileURLToPath(value) : resolve(process.cwd(), value);
  if (!existsSync(entry)) return undefined;
  for (let directory = dirname(entry); ; directory = dirname(directory)) {
    const manifestPath = resolve(directory, 'package.json');
    if (existsSync(manifestPath)) {
      try {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
        const bin =
          typeof manifest.bin === 'string'
            ? manifest.bin
            : typeof manifest.bin === 'object' && manifest.bin !== null
              ? manifest.bin.dsh
              : undefined;
        if (
          manifest.name === '@deepseek-ai/dsh' &&
          typeof bin === 'string' &&
          !isAbsolute(bin) &&
          resolve(directory, bin) === resolve(entry)
        ) {
          return entry;
        }
      } catch (err) { if (err) { /* best-effort */ }
        // Continue searching parent directories
      }
    }
    const parent = dirname(directory);
    if (parent === directory) return undefined;
  }
}

function runtime() {
  const profileDir = resolve(process.env.DSH_PROFILE_DIR ?? resolve(process.env.DSH_HOME || resolve(homedir(), '.dsh'), 'profiles', 'web'));
  const selected = profileNameFromArgv(process.argv);
  const profileName = validProfileName(selected)
    ? selected
    : validProfileName(basename(profileDir))
      ? basename(profileDir)
      : 'web';
  const cliEntry = findDshCliEntry();
  return cliEntry === undefined ? { profileName, profileDir } : { profileName, profileDir, cliEntry };
}

function parseSemver(value) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(value);
  if (match === null) return undefined;
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4]?.split('.') ?? [],
  };
}

function comparePrerelease(left, right) {
  if (left.length === 0 || right.length === 0) {
    return left.length === right.length ? 0 : left.length === 0 ? 1 : -1;
  }
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (a === undefined || b === undefined) return a === b ? 0 : a === undefined ? -1 : 1;
    if (a === b) continue;
    const aNumeric = /^\d+$/.test(a);
    const bNumeric = /^\d+$/.test(b);
    if (aNumeric && bNumeric) {
      const aNumber = BigInt(a);
      const bNumber = BigInt(b);
      if (aNumber !== bNumber) return aNumber > bNumber ? 1 : -1;
      continue;
    }
    if (aNumeric !== bNumeric) return aNumeric ? -1 : 1;
    return a > b ? 1 : -1;
  }
  return 0;
}

export function isNewerVersion(currentValue, candidateValue) {
  const current = parseSemver(currentValue);
  const candidate = parseSemver(candidateValue);
  if (current === undefined || candidate === undefined) return false;
  for (let index = 0; index < 3; index += 1) {
    if (candidate.core[index] !== current.core[index]) {
      return candidate.core[index] > current.core[index];
    }
  }
  return comparePrerelease(candidate.prerelease, current.prerelease) > 0;
}

async function latestVersion(packageName, registry) {
  if (
    latestCache?.packageName === packageName &&
    latestCache.registry === registry &&
    Date.now() < latestCache.expiresAt
  ) {
    return latestCache.version;
  }
  try {
    const response = await fetch(`${registry.replace(/\/$/, '')}/${encodeURIComponent(packageName)}/latest`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return undefined;
    const value = await response.json();
    if (typeof value?.version !== 'string' || value.version === '') return undefined;
    latestCache = { packageName, registry, version: value.version, expiresAt: Date.now() + VERSION_CACHE_MS };
    return value.version;
  } catch (err) {
    return undefined;
  }
}

function manifestCandidates(options, target) {
  const candidates = [];
  if (typeof options.manifestPath === 'string' && options.manifestPath !== '') {
    candidates.push(options.manifestPath);
  }
  if (options.manifestUrl !== undefined) {
    try {
      candidates.push(fileURLToPath(options.manifestUrl));
    } catch (err) { if (err) { /* best-effort */ }
      // Not a file URL; the installed profile remains the authoritative source.
    }
  }
  const profileDir = target?.profileDir ?? runtime().profileDir;
  candidates.push(resolve(profileDir, 'node_modules', options.packageName, 'package.json'));
  try {
    candidates.push(createRequire(resolve(profileDir, 'package.json')).resolve(`${options.packageName}/package.json`));
  } catch (err) { if (err) { /* best-effort */ }
    // Package resolution may be unavailable in a non-installed checkout.
  }
  return candidates;
}

async function currentVersion(options, target) {
  for (const candidate of manifestCandidates(options, target)) {
    try {
      const value = JSON.parse(await readFile(candidate, 'utf8'));
      if (typeof value?.version === 'string' && value.version !== '') return value.version;
    } catch (err) { if (err) { /* best-effort */ }
      // Try the next location.
    }
  }
  throw new Error('Cannot read current plugin version.');
}

async function status(options, target) {
  let current;
  try {
    current = await currentVersion(options, target);
  } catch (error) {
    logUpdaterError(`[dsh-goal] cannot read current plugin version: ${String(error)}`);
  }
  const latest = await latestVersion(options.packageName, options.registry ?? 'https://registry.npmjs.org');
  return {
    packageName: options.packageName,
    currentVersion: current ?? null,
    ...(latest === undefined ? {} : { latestVersion: latest }),
    latestCheckFailed: latest === undefined,
    updateAvailable: current !== undefined && latest !== undefined && isNewerVersion(current, latest),
    canAutoUpdate: target.cliEntry !== undefined,
  };
}

async function installExact(target, packageSpec, options) {
  if (target.cliEntry === undefined) {
    throw new Error('Automatic update is unavailable in this runtime.');
  }
  await new Promise((resolvePromise, reject) => {
    // Note: Do not pass --config.minimumReleaseAge=0 per Issue #49
    const args = [
      target.cliEntry,
      'plugin',
      '--profile',
      target.profileName,
      'add',
      packageSpec,
      `--registry=${options.registry ?? 'https://registry.npmjs.org/'}`,
    ];
    const child = spawn(process.execPath, args, {
      cwd: target.profileDir,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, NO_COLOR: '1' },
    });
    let detail = '';
    child.stdout?.on('data', (chunk) => {
      detail = (detail + String(chunk)).slice(-4_000);
    });
    child.stderr?.on('data', (chunk) => {
      detail = (detail + String(chunk)).slice(-4_000);
    });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Update timed out; use normal DSH update flow.'));
    }, UPDATE_TIMEOUT_MS);
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) resolvePromise();
      else reject(new Error(detail.trim() || `Update exited with code ${String(code)}.`));
    });
  });
}

function json(response, statusCode, value) {
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

export function registerPluginUpdater(ctx, options) {
  const host = ctx;
  let installing = false;
  return host.webServer.register({
    kind: 'exact',
    path: options.endpoint,
    handler: async (request, response, peer) => {
      try {
        const target = runtime();
        if (request.method === 'GET' || request.method === 'HEAD') {
          if (!isTrustedUpdateReadRequest(request, host, peer)) {
            json(response, 403, { error: 'Rejected non-local or unauthenticated caller.' });
            return;
          }
          const payload = await status(options, target);
          response.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          });
          response.end(request.method === 'HEAD' ? undefined : JSON.stringify(payload));
          return;
        }
        if (request.method !== 'POST') {
          response.writeHead(405, { allow: 'GET, HEAD, POST' });
          response.end();
          return;
        }
        if (!isTrustedUpdateRequest(request, peer)) {
          json(response, 403, { error: 'Rejected non-local or cross-origin update request.' });
          return;
        }
        if (installing) {
          json(response, 409, { error: 'This plugin is already updating.' });
          return;
        }
        installing = true;
        try {
          const before = await status(options, target);
          if (before.latestVersion === undefined) {
            json(response, 503, { error: 'The latest version is temporarily unavailable.' });
            return;
          }
          if (!before.updateAvailable) {
            json(response, 200, before);
            return;
          }
          await installExact(target, `${options.packageName}@${before.latestVersion}`, options);
          json(response, 200, {
            ...before,
            updatedVersion: before.latestVersion,
            restartRequired: true,
          });
        } finally {
          installing = false;
        }
      } catch (error) {
        logUpdaterError(`[dsh-goal] plugin updater failed: ${String(error)}`);
        const log = typeof ctx?.logger === 'function' ? ctx.logger('goal') : ctx?.logger;
        log?.warn?.(`[dsh-goal] plugin updater failed: ${String(error)}`);
        json(response, 503, { error: 'Plugin update failed; see server logs.' });
      }
    },
  });
}
