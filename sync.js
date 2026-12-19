(() => {
  'use strict';

  /**
   * Optional Zero-Knowledge Encrypted Cloud Sync client for DayPulse Pro.
   * Encrypts the DayPulse JSON backup locally with AES-GCM-256 before uploading
   * to a Cloudflare Workers + D1 endpoint. Passphrase NEVER leaves the device.
   */

  const SYNC_META_KEY = 'daypulse.pwa.syncmeta.v1';

  function loadMeta() {
    try {
      const raw = localStorage.getItem(SYNC_META_KEY);
      return raw ? JSON.parse(raw) : { lastSyncAt: 0, version: 0 };
    } catch {
      return { lastSyncAt: 0, version: 0 };
    }
  }

  function saveMeta(meta) {
    try {
      localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
    } catch {}
  }

  function getApiBase() {
    const lic = window.DayPulseLicense;
    return ((lic && lic.getConfig().apiBaseUrl) || '').replace(/\/+$/, '');
  }

  function getStatus() {
    const meta = loadMeta();
    const apiBase = getApiBase();
    const lic = window.DayPulseLicense;
    const isCloudPro = !!(lic && lic.hasFeature('cloud_sync'));
    return {
      configured: !!apiBase,
      enabled: !!apiBase && isCloudPro,
      lastSyncAt: meta.lastSyncAt || 0,
      version: meta.version || 0
    };
  }

  async function pushBackup(backupDto, passphrase) {
    const apiBase = getApiBase();
    if (!apiBase) return { ok: false, error: 'CLOUD_NOT_CONFIGURED' };
    const lic = window.DayPulseLicense;
    const info = lic && lic.getInfo();
    if (!info || !info.active || !lic.hasFeature('cloud_sync')) {
      return { ok: false, error: 'PRO_REQUIRED' };
    }
    try {
      const envelope = await lic.encryptState(JSON.stringify(backupDto), passphrase);
      const meta = loadMeta();
      const resp = await fetch(`${apiBase}/api/sync`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${info.token}`
        },
        body: JSON.stringify({
          ...envelope,
          ifMatchVersion: meta.version > 0 ? meta.version : undefined
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: data.error || `HTTP_${resp.status}`, remoteVersion: data.remoteVersion };
      saveMeta({ lastSyncAt: Date.now(), version: data.version || (meta.version + 1) });
      return { ok: true, version: data.version, updatedAt: data.updatedAt };
    } catch (e) {
      return { ok: false, error: String((e && e.message) || 'SYNC_FAILED') };
    }
  }

  async function pullBackup(passphrase) {
    const apiBase = getApiBase();
    if (!apiBase) return { ok: false, error: 'CLOUD_NOT_CONFIGURED' };
    const lic = window.DayPulseLicense;
    const info = lic && lic.getInfo();
    if (!info || !info.active || !lic.hasFeature('cloud_sync')) {
      return { ok: false, error: 'PRO_REQUIRED' };
    }
    try {
      const resp = await fetch(`${apiBase}/api/sync`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${info.token}`
        }
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) return { ok: false, error: data.error || `HTTP_${resp.status}` };
      if (!data.exists || !data.backup) return { ok: true, exists: false };

      const plain = await lic.decryptState(data.backup, passphrase);
      const dto = JSON.parse(plain);
      if (!dto || !Array.isArray(dto.habits)) {
        return { ok: false, error: 'INVALID_BACKUP' };
      }
      saveMeta({ lastSyncAt: Date.now(), version: data.backup.version || 1 });
      return { ok: true, exists: true, dto, version: data.backup.version, updatedAt: data.backup.updatedAt };
    } catch (e) {
      const msg = String((e && e.message) || '');
      if (msg.includes('OperationError') || (e && e.name === 'OperationError')) {
        return { ok: false, error: 'WRONG_PASSPHRASE' };
      }
      return { ok: false, error: msg || 'SYNC_FAILED' };
    }
  }

  window.DayPulseSync = {
    getStatus,
    pushBackup,
    pullBackup,
    clearMeta: () => saveMeta({ lastSyncAt: 0, version: 0 })
  };
})();
