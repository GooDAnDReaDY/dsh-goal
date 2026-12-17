import fs from 'node:fs';
import path from 'node:path';

export function resolveStoragePaths({ customStorage = null, defaultStorageDir, isTest = false } = {}) {
  const baseDir = defaultStorageDir || process.cwd();
  const defaultBase = path.join(baseDir, 'dsh-goal-state.json');
  const custom = typeof customStorage === 'string' && customStorage.trim() ? customStorage.trim() : null;
  const memory = custom === ':memory:';
  const addonPath = memory ? null : (custom || (isTest ? null : defaultBase));
  const enginePath = memory || (isTest && !custom) ? null : (custom ? `${custom.replace(/\.json$/i, '')}.engine.json` : path.join(baseDir, 'dsh-goal-engine-state.json'));
  return { addonPath, enginePath, legacyPath: custom || defaultBase, defaultBase };
}

export function migrateLegacyEngineState({ legacyPath, enginePath, logger = console } = {}) {
  if (!legacyPath || !enginePath || legacyPath === enginePath) return false;
  try {
    if (fs.existsSync(enginePath) || !fs.existsSync(legacyPath)) return false;
    const parsed = JSON.parse(fs.readFileSync(legacyPath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || !parsed.sessions || typeof parsed.sessions !== 'object') return false;
    fs.mkdirSync(path.dirname(enginePath), { recursive: true });
    const tmp = `${enginePath}.tmp.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify({ version: 2, sessions: parsed.sessions }, null, 2), 'utf8');
    fs.renameSync(tmp, enginePath);
    logger?.info?.(`[dsh-goal] Migrated legacy engine state to ${enginePath}`);
    return true;
  } catch (err) {
    logger?.warn?.('[dsh-goal] Legacy engine state migration failed:', err?.message || err);
    return false;
  }
}
