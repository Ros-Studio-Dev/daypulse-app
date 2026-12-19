(() => {
  'use strict';

  /**
   * DayPulse Pro License & End-to-End Encryption Module (zero dependencies).
   *
   * Supports Dodo license keys, offline DP1 keys, and optional Worker-issued licenses.
   *  1) Zero-backend offline Ed25519 license keys: `DP1.<base64url(payload)>.<base64url(sig)>`
   *     Generate keypair locally via `node scripts/license-tool.mjs keygen` and paste ONLY the
   *     public key into PRO_CONFIG.publicKeySpki below. NEVER put a private key in this file.
   *  2) Cloudflare Workers + D1 online activation & encrypted cloud sync:
   *     Set PRO_CONFIG.apiBaseUrl to your deployed Worker URL (e.g. https://daypulse-sync.xxx.workers.dev).
   *     Raw order codes (from Creem / Paddle / Mianbaoduo / Afdian / manual issue) are exchanged
   *     at POST /api/license/activate for a signed DP1 token bound to this device.
   */

  const LICENSE_STORAGE_KEY = 'daypulse.pwa.license.v1';
  const DEVICE_ID_KEY = 'daypulse.pwa.device.v1';
  const isLocal = typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const dodoTestProductId = 'pdt_0NuPrGCtJE09buYtbOzFj';
  // Set both fields from the verified live product before enabling public checkout.
  const dodoLive = { productId: '', checkoutUrl: '' };
  const dodoMode = isLocal ? 'test' : dodoLive.productId && dodoLive.checkoutUrl ? 'live' : '';

  const PRO_CONFIG = {
    // Public SPKI Ed25519 key (base64). Leave empty until you run scripts/license-tool.mjs keygen.
    publicKeySpki: 'MCowBQYDK2VwAyEAysjxHMxYFkY2VHcbAeHOaP16Uup5h4XB61BCHoNKYeA=',
    // Optional Cloudflare Worker base URL (no trailing slash) for online activation & cloud sync.
    apiBaseUrl: '',
    globalCheckoutUrl: dodoMode === 'test'
      ? `https://test.checkout.dodopayments.com/buy/${dodoTestProductId}?quantity=1`
      : dodoMode === 'live' ? dodoLive.checkoutUrl : '',
    dodoLicenseApiBase: dodoMode ? `https://${dodoMode}.dodopayments.com` : '',
    dodoProductId: dodoMode === 'test' ? dodoTestProductId : dodoLive.productId,
    dodoMode,
    domesticCheckoutUrl: '',
    priceLabelEn: 'US$6.99',
    priceLabelZh: 'US$6.99'
  };

  let memoryLicense = null;
  let runtimePublicKey = '';

  function utf8Encode(str) {
    return new TextEncoder().encode(str);
  }

  function utf8Decode(bytes) {
    return new TextDecoder().decode(bytes);
  }

  function bytesToBase64(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let bin = '';
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(String(b64 || '').trim());
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function base64UrlToBytes(str) {
    const b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    return base64ToBytes(b64 + pad);
  }

  function getActivePublicKey() {
    return (runtimePublicKey || PRO_CONFIG.publicKeySpki || '').trim();
  }

  function getDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch {
      return 'ephemeral-device';
    }
  }

  function loadStored() {
    if (memoryLicense) return memoryLicense;
    try {
      const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.token !== 'string') return null;
      memoryLicense = parsed;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveStored(record) {
    memoryLicense = record;
    try {
      if (record) localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(record));
      else localStorage.removeItem(LICENSE_STORAGE_KEY);
    } catch {
      // Storage may be blocked in restricted contexts; keep in memory only.
    }
  }

  function parseTokenPayload(token) {
    const clean = String(token || '').trim();
    const parts = clean.split('.');
    if (parts.length !== 3 || parts[0] !== 'DP1') return null;
    try {
      const payload = JSON.parse(utf8Decode(base64UrlToBytes(parts[1])));
      if (!payload || payload.v !== 1 || payload.tier !== 'pro') return null;
      return { body: `${parts[0]}.${parts[1]}`, sigB64Url: parts[2], payload, token: clean };
    } catch {
      return null;
    }
  }

  function isPayloadExpired(payload) {
    if (!payload || !payload.exp) return false;
    return Math.floor(Date.now() / 1000) > Number(payload.exp);
  }

  async function verifyToken(token, spkiBase64 = getActivePublicKey()) {
    const parsed = parseTokenPayload(token);
    if (!parsed) return { ok: false, error: 'INVALID_FORMAT' };
    if (!spkiBase64) return { ok: false, error: 'PUBLIC_KEY_NOT_CONFIGURED' };
    if (isPayloadExpired(parsed.payload)) return { ok: false, error: 'EXPIRED' };
    if (typeof crypto === 'undefined' || !crypto.subtle) {
      return { ok: false, error: 'WEB_CRYPTO_UNAVAILABLE' };
    }
    try {
      const keyData = base64ToBytes(spkiBase64);
      const pubKey = await crypto.subtle.importKey(
        'spki',
        keyData,
        { name: 'Ed25519' },
        false,
        ['verify']
      );
      const valid = await crypto.subtle.verify(
        { name: 'Ed25519' },
        pubKey,
        base64UrlToBytes(parsed.sigB64Url),
        utf8Encode(parsed.body)
      );
      if (!valid) return { ok: false, error: 'INVALID_SIGNATURE' };
      return { ok: true, payload: parsed.payload, token: parsed.token };
    } catch (e) {
      return { ok: false, error: 'VERIFY_ERROR', detail: String(e && e.message || e) };
    }
  }

  function maskKey(token) {
    const s = String(token || '');
    if (s.length <= 16) return s;
    return `${s.slice(0, 8)}…${s.slice(-6)}`;
  }

  function isPro() {
    const rec = loadStored();
    if (!rec || !rec.payload || rec.verified !== true) return false;
    // The previous release only issued Dodo keys in test mode.
    if (rec.mode === 'dodo' && (rec.dodoMode || 'test') !== dodoMode) return false;
    if (rec.payload.tier !== 'pro') return false;
    if (isPayloadExpired(rec.payload)) return false;
    return true;
  }

  function hasFeature(feat) {
    if (!isPro()) return false;
    const rec = loadStored();
    const feats = Array.isArray(rec.payload.feats) ? rec.payload.feats : [];
    return feats.includes('*') || feats.includes(feat);
  }

  function getInfo() {
    const rec = loadStored();
    if (!isPro() || !rec) {
      return { active: false, mode: 'free', tier: 'free', feats: [] };
    }
    return {
      active: true,
      mode: rec.mode || 'offline',
      tier: rec.payload.tier || 'pro',
      feats: Array.isArray(rec.payload.feats) ? rec.payload.feats : ['*'],
      email: rec.payload.email || '',
      orderId: rec.payload.orderId || '',
      iat: rec.payload.iat || 0,
      exp: rec.payload.exp || 0,
      maskedKey: maskKey(rec.token),
      token: rec.token
    };
  }

  async function requestDodoLicense(action, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(`${PRO_CONFIG.dodoLicenseApiBase}/licenses/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      const data = await response.json().catch(() => null);
      return { response, data };
    } finally {
      clearTimeout(timer);
    }
  }

  async function reverifyStored() {
    const rec = loadStored();
    if (!rec) return false;

    // Dodo Payments public validation (gracefully stays unlocked when offline!)
    if (rec.mode === 'dodo') {
      if (!isPro()) return false;
      try {
        const { response, data } = await requestDodoLicense('validate', {
          license_key: rec.token,
          license_key_instance_id: rec.instanceId || undefined
        });
        if (response.status === 404 || (response.ok && data?.valid === false)) {
          if (loadStored() === rec) saveStored(null);
        }
      } catch {
        // Offline or network unreachable: keep cached Pro entitlement.
      }
      return isPro();
    }

    if (!getActivePublicKey()) {
      return false;
    }
    const res = await verifyToken(rec.token);
    if (!res.ok) {
      if (res.error === 'INVALID_SIGNATURE' || res.error === 'INVALID_FORMAT' || res.error === 'EXPIRED') {
        saveStored(null);
      }
      return false;
    }
    saveStored({ ...rec, payload: res.payload, verified: true });
    return true;
  }

  async function activateOffline(rawToken) {
    const res = await verifyToken(rawToken);
    if (!res.ok) return res;
    saveStored({
      token: res.token,
      payload: res.payload,
      mode: 'offline',
      verified: true,
      activatedAt: Date.now()
    });
    return { ok: true, info: getInfo() };
  }

  async function activateOnline(codeOrToken, email = '') {
    const clean = String(codeOrToken || '').trim();
    if (!clean) return { ok: false, error: 'EMPTY_CODE' };

    // If user pastes a DP1 offline signed token, verify locally right away.
    if (clean.startsWith('DP1.')) {
      return activateOffline(clean);
    }

    const api = (PRO_CONFIG.apiBaseUrl || '').replace(/\/+$/, '');
    if (!api) {
      // Zero-backend Dodo Payments public license activation (no API key needed!)
      if (PRO_CONFIG.dodoLicenseApiBase) {
        try {
          const existing = loadStored();
          if (existing?.token === clean && existing.mode === 'dodo' && await reverifyStored()) {
            return { ok: true, info: getInfo() };
          }
          const { response, data } = await requestDodoLicense('activate', {
            license_key: clean,
            name: `DayPulse Web (${getDeviceId().slice(0, 8)})`
          });
          if (!response.ok) {
            if (response.status === 404) return { ok: false, error: 'LICENSE_NOT_FOUND' };
            if (response.status === 422) return { ok: false, error: 'ACTIVATION_LIMIT_REACHED' };
            return { ok: false, error: data?.code || data?.message || `HTTP_${response.status}` };
          }
          if (!data?.id) return { ok: false, error: 'INVALID_LICENSE_RESPONSE' };
          if (data.product?.product_id !== PRO_CONFIG.dodoProductId) {
            await requestDodoLicense('deactivate', {
              license_key: clean,
              license_key_instance_id: data.id
            }).catch(() => {});
            return { ok: false, error: 'WRONG_PRODUCT' };
          }
          saveStored({
            token: clean,
            instanceId: data.id,
            payload: {
              v: 1,
              tier: 'pro',
              feats: ['*'],
              email: (data.customer && data.customer.email) || '',
              iat: Math.floor(Date.now() / 1000)
            },
            mode: 'dodo',
            dodoMode,
            verified: true,
            activatedAt: Date.now()
          });
          return { ok: true, info: getInfo() };
        } catch (e) {
          return { ok: false, error: 'NETWORK_ERROR', detail: String((e && e.message) || e) };
        }
      }
      return { ok: false, error: 'CLOUD_NOT_CONFIGURED' };
    }

    try {
      const resp = await fetch(`${api}/api/license/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: clean,
          email: String(email || '').trim().toLowerCase(),
          deviceId: getDeviceId()
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.token) {
        return { ok: false, error: data.error || `HTTP_${resp.status}` };
      }

      // Verify server-returned token if public key is configured (defense in depth).
      const pub = getActivePublicKey() || (data.publicKeySpki || '');
      let verifiedPayload = null;
      if (pub) {
        const v = await verifyToken(data.token, pub);
        if (!v.ok) return v;
        verifiedPayload = v.payload;
      } else {
        const parsed = parseTokenPayload(data.token);
        if (!parsed || isPayloadExpired(parsed.payload)) {
          return { ok: false, error: 'INVALID_TOKEN' };
        }
        verifiedPayload = parsed.payload;
      }

      saveStored({
        token: data.token,
        payload: verifiedPayload,
        mode: 'cloud',
        verified: true,
        activatedAt: Date.now()
      });
      return { ok: true, info: getInfo() };
    } catch (e) {
      return { ok: false, error: 'NETWORK_ERROR', detail: String(e && e.message || e) };
    }
  }

  async function deactivate() {
    const rec = loadStored();
    if (rec?.mode === 'dodo' && rec.instanceId && isPro()) {
      try {
        const { response } = await requestDodoLicense('deactivate', {
          license_key: rec.token,
          license_key_instance_id: rec.instanceId
        });
        if (!response.ok && response.status !== 404) return false;
      } catch {
        return false;
      }
    }
    if (loadStored() === rec) saveStored(null);
    return true;
  }

  // =========================================================================
  // End-to-End Encryption (PBKDF2 + AES-GCM-256) for Zero-Knowledge Cloud Sync
  // =========================================================================
  const KDF_ITERATIONS = 120000;

  async function deriveAesKey(passphrase, saltBytes, iterations = KDF_ITERATIONS) {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      utf8Encode(String(passphrase || '')),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptState(plainJson, passphrase) {
    if (!passphrase || String(passphrase).length < 6) {
      throw new Error('PASSPHRASE_TOO_SHORT');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase, salt, KDF_ITERATIONS);
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      utf8Encode(plainJson)
    );
    return {
      ciphertext: bytesToBase64(new Uint8Array(cipherBuf)),
      iv: bytesToBase64(iv),
      salt: bytesToBase64(salt),
      iter: KDF_ITERATIONS
    };
  }

  async function decryptState(envelope, passphrase) {
    if (!envelope || !envelope.ciphertext || !envelope.iv || !envelope.salt) {
      throw new Error('INVALID_ENVELOPE');
    }
    const iter = Number(envelope.iter) || KDF_ITERATIONS;
    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const key = await deriveAesKey(passphrase, salt, iter);
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      base64ToBytes(envelope.ciphertext)
    );
    return utf8Decode(new Uint8Array(plainBuf));
  }

  async function activateVerifiedToken(token, spkiBase64, mode = 'cloud') {
    const pub = (spkiBase64 || getActivePublicKey() || '').trim();
    let payload = null;
    if (pub) {
      const v = await verifyToken(token, pub);
      if (!v.ok) return v;
      payload = v.payload;
    } else {
      const parsed = parseTokenPayload(token);
      if (!parsed || isPayloadExpired(parsed.payload)) return { ok: false, error: 'INVALID_TOKEN' };
      payload = parsed.payload;
    }
    saveStored({
      token: String(token).trim(),
      payload,
      mode,
      verified: true,
      activatedAt: Date.now()
    });
    return { ok: true, info: getInfo() };
  }

  const api = {
    CONFIG: PRO_CONFIG,
    getConfig: () => ({ ...PRO_CONFIG, publicKeySpki: getActivePublicKey() }),
    setPublicKey: (spki) => { runtimePublicKey = String(spki || '').trim(); },
    setApiBaseUrl: (url) => { PRO_CONFIG.apiBaseUrl = String(url || '').trim(); },
    getDeviceId,
    verifyToken,
    reverifyStored,
    isPro,
    hasFeature,
    getInfo,
    activateOffline,
    activateOnline,
    activateVerifiedToken,
    deactivate,
    encryptState,
    decryptState
  };

  if (typeof window !== 'undefined') window.DayPulseLicense = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
