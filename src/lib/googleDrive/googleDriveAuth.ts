import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  onAuthStateChanged,
  User
} from 'firebase/auth';

const configModules = import.meta.glob('../../../firebase-applet-config.json', {
  eager: true,
  import: 'default'
}) as Record<string, Record<string, string>>;

const loadedConfig = Object.values(configModules)[0];

const firebaseConfig = loadedConfig || {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0487905478',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:983876723590:web:87edaab54688a9d9074207',
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAbvKSlhbh4LvX-qIg0_YrDMUHhxm4eMRo',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'gen-lang-client-0487905478.firebaseapp.com',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'gen-lang-client-0487905478.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '983876723590',
  oAuthClientId: '983876723590-dtt840p086vkc9lpr93ogt59ppbjisao.apps.googleusercontent.com'
};

export const OAUTH_CLIENT_ID =
  firebaseConfig.oAuthClientId ||
  '983876723590-dtt840p086vkc9lpr93ogt59ppbjisao.apps.googleusercontent.com';

// Fail-closed bridge allow-list: origins come ONLY from build-time
// configuration (`VITE_OAUTH_BRIDGE_ORIGINS`, comma-separated, or the
// older single-origin `VITE_OAUTH_BRIDGE_ORIGIN`). There are NO hardcoded
// fallback origins: when neither variable is set the list is empty and
// the bridge popup refuses to open, instead of silently trusting a
// baked-in Cloud Run host. Entries are validated and normalized to bare
// origins — https only (http allowed for localhost development), no
// userinfo, path, query or fragment — and invalid entries are dropped.
function normalizeBridgeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.username || parsed.password) return null;
    if (parsed.pathname !== '/' && parsed.pathname !== '') return null;
    if (parsed.search || parsed.hash) return null;
    const host = parsed.hostname.toLowerCase();
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getAuthorizedBridgeOrigins(): string[] {
  const list = (import.meta.env?.VITE_OAUTH_BRIDGE_ORIGINS as string | undefined)?.trim();
  const single = (import.meta.env?.VITE_OAUTH_BRIDGE_ORIGIN as string | undefined)?.trim();
  const rawEntries = list ? list.split(',') : single ? [single] : [];
  const normalized = rawEntries
    .map(entry => normalizeBridgeOrigin(entry))
    .filter((origin): origin is string => origin !== null);
  return [...new Set(normalized)];
}

export const AUTHORIZED_BRIDGE_ORIGINS = getAuthorizedBridgeOrigins();

// Undefined when no bridge is configured: callers must fail closed.
export const AUTHORIZED_BRIDGE_ORIGIN: string | undefined = AUTHORIZED_BRIDGE_ORIGINS[0];

function isExplicitBridgeOrigin(origin: string): boolean {
  return getAuthorizedBridgeOrigins().includes(origin);
}

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts'
];

// Core Drive scopes needed at runtime to list and download PDFs cleanly
const RUNTIME_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'openid',
  'email',
  'profile'
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of RUNTIME_DRIVE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account'
});

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the access token strictly in memory (never in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let cachedUser: User | null = null;

type AuthListener = (state: {
  user: User | null;
  accessToken: string | null;
  needsAuth: boolean;
}) => void;
const listeners = new Set<AuthListener>();

function notifyListeners() {
  const needsAuth = !cachedAccessToken;
  for (const listener of listeners) {
    listener({
      user: cachedUser,
      accessToken: cachedAccessToken,
      needsAuth
    });
  }
}

export const subscribeDriveAuth = (listener: AuthListener): (() => void) => {
  listeners.add(listener);
  listener({
    user: cachedUser,
    accessToken: cachedAccessToken,
    needsAuth: !cachedAccessToken
  });
  return () => {
    listeners.delete(listener);
  };
};

// Initialize auth state listener. Call this on app/component load.
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      cachedUser = user;
    }
    if (user && cachedAccessToken) {
      notifyListeners();
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else if (!isSigningIn && !cachedAccessToken) {
      notifyListeners();
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// This project's OWN Firebase domains only — never a wildcard. Any
// third party can register a `*.firebaseapp.com` / `*.web.app` site, so
// only the configured authDomain host and this project's two default
// Firebase hosts are trusted.
function ownFirebaseHosts(): string[] {
  const hosts = new Set<string>();
  const authDomain = (firebaseConfig.authDomain || '').trim().toLowerCase();
  if (authDomain) hosts.add(authDomain);
  const projectId = (firebaseConfig.projectId || '').trim().toLowerCase();
  if (projectId) {
    hosts.add(`${projectId}.firebaseapp.com`);
    hosts.add(`${projectId}.web.app`);
  }
  return [...hosts];
}

export function isAuthorizedFirebaseDomain(hostname: string): boolean {
  if (!hostname) return false;
  return ownFirebaseHosts().includes(hostname.trim().toLowerCase());
}

/**
 * Validates the `caller` parameter passed to `/?drive_oauth_bridge=1&caller=...`.
 * Returns the normalized origin if and only if it belongs to an authorized ClinPharm caller
 * (localhost, 127.0.0.1, Capacitor localhost, GitHub Pages, or authorized Cloud Run / Firebase origins).
 * Rejects `*`, `javascript:`, `data:`, and arbitrary untrusted origins.
 */
export function validateBridgeCallerOrigin(rawCaller: string | null | undefined): string | null {
  if (!rawCaller || typeof rawCaller !== 'string') return null;
  const trimmed = rawCaller.trim();
  if (!trimmed || trimmed === '*') return null;

  if (trimmed === 'capacitor://localhost' || trimmed === 'ionic://localhost') {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return null;
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    const isLocal =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]';
    // Exact project Pages host only — any other *.github.io site is a
    // third party and must not receive an OAuth token via postMessage.
    const isGitHubPages =
      parsed.protocol === 'https:' && host === 'khaledalshormani357-ctrl.github.io';
    // Review fix (PR #12): a Cloud Run origin counts only when it is on
    // the explicit bridge allow-list — never by a `.run.app` wildcard.
    const isAuthorizedCloud =
      parsed.protocol === 'https:' &&
      (isAuthorizedFirebaseDomain(host) || isExplicitBridgeOrigin(parsed.origin));

    if (isLocal || isGitHubPages || isAuthorizedCloud) {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates `event.origin` on the opener window when receiving a postMessage from the OAuth bridge popup.
 */
export function isAllowedBridgeProviderOrigin(origin: string | null | undefined): boolean {
  if (!origin || typeof origin !== 'string') return false;
  try {
    const parsed = new URL(origin);
    // Review fix (PR #12): the bridge origin must be on the explicit
    // allow-list (or this window's own origin) — a `.run.app` wildcard
    // no longer accepts any third party's Cloud Run service.
    if (isExplicitBridgeOrigin(parsed.origin)) {
      return true;
    }
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return true;
    }
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:' && isAuthorizedFirebaseDomain(host)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function generateOAuthStateNonce(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }
  return `state-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function buildAuthorizedBridgeUrl(
  callerOrigin: string,
  state?: string,
  bridgeOrigin: string | undefined = AUTHORIZED_BRIDGE_ORIGIN
): string {
  if (!bridgeOrigin) {
    throw new Error(
      'OAuth bridge is not configured: set VITE_OAUTH_BRIDGE_ORIGINS at build time. / لم يُهيَّأ وسيط OAuth: اضبط VITE_OAUTH_BRIDGE_ORIGINS وقت البناء.'
    );
  }
  const cleanBase = bridgeOrigin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('drive_oauth_bridge', '1');
  params.set('caller', callerOrigin);
  if (state) {
    params.set('state', state);
  }
  return `${cleanBase}/?${params.toString()}`;
}

export type BridgePostMessagePayload =
  | {
      type: 'CLINPHARM_DRIVE_OAUTH_SUCCESS';
      accessToken: string;
      state?: string;
    }
  | {
      type: 'CLINPHARM_DRIVE_OAUTH_ERROR';
      error: string;
      state?: string;
    };

/**
 * Safely sends the OAuth bridge result from the popup back to `window.opener`
 * using the strictly validated caller origin (NEVER `'*'`).
 */
export function postBridgeResultToOpener(
  opener: { postMessage: (message: unknown, targetOrigin: string) => void } | null | undefined,
  rawCaller: string | null | undefined,
  payload: BridgePostMessagePayload
): { ok: boolean; targetOrigin?: string; error?: string } {
  const validatedCaller = validateBridgeCallerOrigin(rawCaller);
  if (!validatedCaller) {
    return {
      ok: false,
      error:
        'رفض أمني: أصل النافذة المستدعية (caller) غير صالح أو غير مصرح به. / Security error: caller origin is invalid or unauthorized.'
    };
  }

  if (!opener || typeof opener.postMessage !== 'function') {
    return {
      ok: false,
      error:
        'تعذر العثور على النافذة الأصلية للتطبيق (window.opener غير متاح). يرجى إبقاء نافذة التطبيق مفتوحة أثناء تسجيل الدخول. / Parent application window (window.opener) is not available.'
    };
  }

  opener.postMessage(payload, validatedCaller);
  return {
    ok: true,
    targetOrigin: validatedCaller
  };
}

/**
 * Processes an incoming `MessageEvent` on the parent window, enforcing strict origin
 * and state validation before accepting the OAuth result.
 */
export function handleBridgeWindowMessage(
  event: Pick<MessageEvent, 'origin' | 'data'>,
  options: {
    expectedState?: string;
    onSuccess: (accessToken: string) => void;
    onError: (error: Error) => void;
  }
): boolean {
  if (!isAllowedBridgeProviderOrigin(event.origin)) {
    return false;
  }

  const data = event.data as Record<string, unknown> | null | undefined;
  if (!data || typeof data !== 'object') {
    return false;
  }

  if (
    data.type !== 'CLINPHARM_DRIVE_OAUTH_SUCCESS' &&
    data.type !== 'CLINPHARM_DRIVE_OAUTH_ERROR'
  ) {
    return false;
  }

  if (options.expectedState && data.state !== options.expectedState) {
    return false;
  }

  if (data.type === 'CLINPHARM_DRIVE_OAUTH_SUCCESS') {
    const token = typeof data.accessToken === 'string' ? data.accessToken.trim() : '';
    if (!token) {
      options.onError(new Error('Received empty OAuth access token from bridge.'));
      return true;
    }
    options.onSuccess(token);
    return true;
  }

  const errMsg =
    typeof data.error === 'string' && data.error.trim()
      ? data.error.trim()
      : 'Google Drive OAuth bridge failed';
  options.onError(new Error(errMsg));
  return true;
}

async function isHostnameInFirebaseAuthorizedDomains(hostname: string): Promise<boolean> {
  if (!hostname) return false;
  if (isAuthorizedFirebaseDomain(hostname)) {
    return true;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      { method: 'GET', signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return false;
    const data = (await res.json()) as { authorizedDomains?: string[] };
    if (!Array.isArray(data.authorizedDomains)) return false;
    const normalized = hostname.toLowerCase();
    return data.authorizedDomains.some(d => d.toLowerCase() === normalized);
  } catch {
    return false;
  }
}

async function checkBridgeServiceReachable(bridgeOrigin: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(`${bridgeOrigin.replace(/\/+$/, '')}/api/copilot/health`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

async function signInViaAuthorizedBridgePopup(): Promise<string> {
  if (!AUTHORIZED_BRIDGE_ORIGIN) {
    throw new Error(
      'خدمة وسيط Google OAuth غير مهيأة في هذا البناء (VITE_OAUTH_BRIDGE_ORIGINS غير مضبوط)، فلا تُفتح نافذة وسيط. أضف نطاق التطبيق في Firebase Authorized Domains أو استخدم الاستيراد المباشر بالرابط. / OAuth bridge is not configured in this build (VITE_OAUTH_BRIDGE_ORIGINS unset); refusing to open a bridge popup.'
    );
  }
  const bridgeOrigin = AUTHORIZED_BRIDGE_ORIGIN;
  return new Promise<string>((resolve, reject) => {
    const state = generateOAuthStateNonce();
    const bridgeUrl = buildAuthorizedBridgeUrl(window.location.origin, state, bridgeOrigin);
    const width = 520;
    const height = 640;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

    const popup = window.open(
      bridgeUrl,
      'ClinPharmDriveOAuthBridge',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    if (!popup) {
      reject(
        new Error(
          'تم حظر النافذة المنبثقة من المتصفح. يرجى السماح بالنوافذ المنبثقة أو استخدام الاستيراد المباشر بالرابط أو ملف PDF محلي. / Popup blocked by browser. Please allow popups or use Direct Google Drive Link Import below.'
        )
      );
      return;
    }

    let settled = false;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearInterval(closeTimer);
    };

    const onMessage = (event: MessageEvent) => {
      handleBridgeWindowMessage(event, {
        expectedState: state,
        onSuccess: accessToken => {
          if (settled) return;
          settled = true;
          cleanup();
          try {
            popup.close();
          } catch {
            // ignore
          }
          resolve(accessToken);
        },
        onError: err => {
          if (settled) return;
          settled = true;
          cleanup();
          try {
            popup.close();
          } catch {
            // ignore
          }
          reject(err);
        }
      });
    };

    window.addEventListener('message', onMessage);

    // Concurrently verify that the Cloud Run bridge host is reachable and not serving a 404 page
    void checkBridgeServiceReachable(bridgeOrigin).then(isReachable => {
      if (!isReachable && !settled) {
        settled = true;
        cleanup();
        try {
          popup.close();
        } catch {
          // ignore
        }
        reject(
          new Error(
            `خدمة وسيط Google OAuth على Cloud Run (${bridgeOrigin}) غير منشورة حالياً (HTTP 404)، والنطاق الحالي (${window.location.origin}) غير مسجّل في Firebase Authorized Domains. لتفعيل تسجيل الدخول المباشر من هذا النطاق، أضف "${window.location.hostname}" في Firebase Console (Authentication -> Settings -> Authorized domains) أو انشر التطبيق على Cloud Run، أو استخدم الاستيراد المباشر بالرابط أدناه.`
          )
        );
      }
    });

    const closeTimer = setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(
          new Error(
            'تم إغلاق نافذة تسجيل الدخول قبل إتمام التصريح. / Sign-in window was closed before completing authorization.'
          )
        );
      }
    }, 600);
  });
}

export async function applyManualOrBridgedAccessToken(
  accessToken: string
): Promise<{ user: User; accessToken: string }> {
  const cleanToken = accessToken.trim();
  if (!cleanToken) {
    throw new Error('Access token cannot be empty.');
  }

  const cred = GoogleAuthProvider.credential(null, cleanToken);
  const userCred = await signInWithCredential(auth, cred);

  cachedAccessToken = cleanToken;
  cachedUser = userCred.user;
  notifyListeners();
  return { user: userCred.user, accessToken: cleanToken };
}

async function signInViaFirebasePopup(): Promise<{ user: User; accessToken: string }> {
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Failed to obtain Google Drive OAuth access token from Firebase Auth.');
  }

  cachedAccessToken = credential.accessToken;
  cachedUser = result.user;
  notifyListeners();
  return { user: result.user, accessToken: cachedAccessToken };
}

// Must be called from a button click or user interaction
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

    // 1. On this project's own Firebase domains
    //    always use Firebase signInWithPopup directly (routes via firebaseapp.com/__/auth/handler
    //    and NEVER triggers Google OAuth Error 400: origin_mismatch).
    //    Review fix (PR #12): *.run.app is NOT in this set any more — a
    //    Cloud Run origin is trusted only via the explicit bridge
    //    allow-list, so a run.app deployment falls through to step 2/3
    //    (dynamic authorized-domains check, then the bridge popup).
    if (isAuthorizedFirebaseDomain(hostname)) {
      return await signInViaFirebasePopup();
    }

    // 2. For other origins (e.g. localhost, Android Capacitor APK, GitHub Pages),
    //    check if the developer has added this hostname to Firebase Authorized Domains.
    //    If not, route through the Authorized Cloud Run OAuth Bridge Popup.
    //    Never invoke Google Identity Services initTokenClient directly on unregistered
    //    origins, as that causes Google OAuth Error 400: origin_mismatch.
    const isDynamicallyAuthorized = await isHostnameInFirebaseAuthorizedDomains(hostname);
    if (isDynamicallyAuthorized) {
      return await signInViaFirebasePopup();
    }

    const bridgedToken = await signInViaAuthorizedBridgePopup();
    return await applyManualOrBridgedAccessToken(bridgedToken);
  } catch (error: unknown) {
    const safeMsg = error instanceof Error ? error.message : 'Google Drive sign-in failed';
    console.error('Google Drive sign-in error:', safeMsg);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getCurrentDriveUser = (): User | null => {
  return cachedUser;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  cachedUser = null;
  notifyListeners();
};
