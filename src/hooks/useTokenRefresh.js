import { useEffect, useRef } from "react";
import axios from "axios";
import { API_BASE_URL } from "../http-common";
import {
  useAuth,
  callAuthSessionExpired,
  callAuthSessionReplaced,
} from "../context/AuthContext";
import { checkSessionStatusRequest } from "../services/login/sessionClient";

const SESSION_CHECK_INTERVAL_MS = 20000;

function getSessionReplacedMessage(err) {
  const status = err?.response?.status ?? err?.response?.statusCode;
  const data = err?.response?.data;
  const code = data?.code ?? data?.Code;
  if (status === 401 && code === "SESSION_REPLACED") {
    return (
      data?.message ??
      data?.Message ??
      "You have been logged out because your account was logged in from another system or browser."
    );
  }
  return null;
}

function getSessionExpiredMessage(err) {
  const status = err?.response?.status ?? err?.response?.statusCode;
  const data = err?.response?.data;
  const code = data?.code ?? data?.Code;
  if (
    code === "SESSION_EXPIRED" ||
    code === "SESSION_LOGGED_OUT" ||
    (status === 401 && code !== "SESSION_REPLACED")
  ) {
    return (
      data?.message ??
      data?.Message ??
      "Session expired. Please login again."
    );
  }
  return null;
}

const TAB_ID = `tab_${Date.now()}_${Math.random().toString(36).slice(2)}`;
const MAX_RETRY = 3;
const MAX_DELAY_MS = 24 * 60 * 60 * 1000;
const DEBOUNCE_MS = 300;
const LOCK_NAME = "token_refresh_lock";
const FALLBACK_LOCK_KEY = "refresh_fallback_lock";
const FALLBACK_LOCK_TIMEOUT = 8000;
const FALLBACK_POLL_INTERVAL = 50;
const STALE_LOCK_THRESHOLD = 10000;

let _refreshPromise = null;
let _activeTimeoutId = null;
let _debounceTimer = null;

function safeLocalGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function safeLocalRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

function parseLock(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function isLockStale(lock) {
  if (!lock || !lock.timestamp) return true;
  return Date.now() - lock.timestamp > STALE_LOCK_THRESHOLD;
}

async function acquireFallbackLock() {
  const start = Date.now();

  while (Date.now() - start < FALLBACK_LOCK_TIMEOUT) {
    const existing = parseLock(safeLocalGet(FALLBACK_LOCK_KEY));

    if (existing && !isLockStale(existing) && existing.tabId !== TAB_ID) {
      await new Promise((resolve) => setTimeout(resolve, FALLBACK_POLL_INTERVAL));
      continue;
    }

    const claim = JSON.stringify({ tabId: TAB_ID, timestamp: Date.now() });
    safeLocalSet(FALLBACK_LOCK_KEY, claim);

    const jitter = 10 + Math.random() * 40;
    await new Promise((resolve) => setTimeout(resolve, jitter));

    const current = parseLock(safeLocalGet(FALLBACK_LOCK_KEY));
    if (current && current.tabId === TAB_ID) return true;

    const backoff = FALLBACK_POLL_INTERVAL + Math.random() * 100;
    await new Promise((resolve) => setTimeout(resolve, backoff));
  }

  const forceClaim = JSON.stringify({ tabId: TAB_ID, timestamp: Date.now() });
  safeLocalSet(FALLBACK_LOCK_KEY, forceClaim);
  return true;
}

function releaseFallbackLock() {
  const existing = parseLock(safeLocalGet(FALLBACK_LOCK_KEY));
  if (existing && existing.tabId === TAB_ID) {
    safeLocalRemove(FALLBACK_LOCK_KEY);
  }
}

async function withLock(fn) {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(LOCK_NAME, { mode: "exclusive" }, fn);
  }

  await acquireFallbackLock();
  try {
    return await fn();
  } finally {
    releaseFallbackLock();
  }
}

function getRetryDelay(retryCount) {
  const base = 1000;
  const cap = 30000;
  const exponential = Math.min(cap, base * Math.pow(2, retryCount));
  return Math.random() * exponential;
}

function getValidToken(key) {
  const value = safeLocalGet(key);
  if (!value || value === "undefined" || value === "null") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function clearScheduledRefresh() {
  if (_activeTimeoutId !== null) {
    clearTimeout(_activeTimeoutId);
    _activeTimeoutId = null;
  }
}

function getRefreshDelayMs() {
  const tokenSetTimeRaw = safeLocalGet("tokenSetTime");
  const expiresInRaw = Number(safeLocalGet("expiresIn"));

  if (!tokenSetTimeRaw || !expiresInRaw) return null;

  const tokenSetTime = Number(tokenSetTimeRaw);
  if (Number.isNaN(tokenSetTime) || Number.isNaN(expiresInRaw)) return null;

  const expiresInMs = expiresInRaw * 1000;
  const bufferMs = 60 * 1000;
  const refreshBeforeExpiry = Math.min(bufferMs, expiresInMs * 0.5);
  const refreshAt = tokenSetTime + expiresInMs - refreshBeforeExpiry;
  return refreshAt - Date.now();
}

function isCurrentAccessTokenStillFresh() {
  const accessToken = getValidToken("accessToken");
  const delay = getRefreshDelayMs();
  return Boolean(accessToken && delay !== null && delay > 0);
}

async function attemptRefresh(forceRefresh = false) {
  const accessTokenBeforeWait = getValidToken("accessToken");
  const refreshTokenBeforeWait = getValidToken("refreshToken");

  return withLock(async () => {
    const latestAccessToken = getValidToken("accessToken");
    const latestRefreshToken = getValidToken("refreshToken");

    if (!latestRefreshToken) {
      const err = new Error("NO_REFRESH_TOKEN");
      err.isAuthFailure = true;
      throw err;
    }

    // Another tab completed a refresh while we were waiting for the lock.
    if (
      (latestAccessToken && latestAccessToken !== accessTokenBeforeWait) ||
      latestRefreshToken !== refreshTokenBeforeWait
    ) {
      return latestAccessToken;
    }

    if (!forceRefresh && isCurrentAccessTokenStillFresh()) {
      return latestAccessToken;
    }

    const res = await axios.post(`${API_BASE_URL}refresh-token`, {
      refreshToken: latestRefreshToken,
    });

    const {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn,
    } = res.data?.data ?? res.data ?? {};

    if (!accessToken || accessToken === "undefined" || accessToken === "null") {
      const err = new Error("NO_ACCESS_TOKEN");
      err.isAuthFailure = true;
      throw err;
    }

    // Write timestamp/expiry first so storage listeners in other tabs see fresh timing.
    safeLocalSet("tokenSetTime", String(Date.now()));

    if (expiresIn != null && !Number.isNaN(Number(expiresIn))) {
      safeLocalSet("expiresIn", String(expiresIn));
    }

    if (newRefreshToken && newRefreshToken !== "undefined" && newRefreshToken !== "null") {
      safeLocalSet("refreshToken", newRefreshToken);
    }

    safeLocalSet("accessToken", accessToken);

    return accessToken;
  });
}

async function doRefreshWithRetry(retryCount, onSuccess, forceRefresh = false) {
  try {
    const accessToken = await attemptRefresh(forceRefresh);
    onSuccess?.();
    return accessToken;
  } catch (err) {
    if (err.isAuthFailure) {
      callAuthSessionExpired("Session expired. Please login again.");
      throw err;
    }

    const replacedMessage = getSessionReplacedMessage(err);
    if (replacedMessage) {
      callAuthSessionReplaced(replacedMessage);
      throw err;
    }

    const status = err?.response?.status ?? err?.response?.statusCode;

    if (status === 401 || status === 400) {
      const expiredMessage = getSessionExpiredMessage(err);
      callAuthSessionExpired(
        expiredMessage || "Session expired. Please login again."
      );
      throw err;
    }

    if (retryCount < MAX_RETRY) {
      const delay = getRetryDelay(retryCount);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return doRefreshWithRetry(retryCount + 1, onSuccess, forceRefresh);
    }

    callAuthSessionExpired("Session expired. Please login again.");
    throw err;
  }
}

export async function refreshTokenOnce(onSuccess, forceRefresh = false) {
  if (_refreshPromise) return _refreshPromise;

  const refreshToken = getValidToken("refreshToken");

  if (!refreshToken) {
    callAuthSessionExpired("Session expired. Please login again.");
    return Promise.reject(new Error("No refresh token"));
  }

  _refreshPromise = doRefreshWithRetry(0, onSuccess, forceRefresh).finally(() => {
    _refreshPromise = null;
  });

  return _refreshPromise;
}

export function useTokenRefresh() {
  const { user } = useAuth();
  const myTimeoutRef = useRef(null);

  function initiateRefresh() {
    const delay = getRefreshDelayMs();
    if (delay === null) return;

    clearScheduledRefresh();

    if (delay <= 0) {
      refreshTokenOnce(initiateRefresh).catch(() => {});
      return;
    }

    const safeDelay = Math.min(delay, MAX_DELAY_MS);

    const id = setTimeout(() => {
      _activeTimeoutId = null;
      myTimeoutRef.current = null;
      refreshTokenOnce(initiateRefresh).catch(() => {});
    }, safeDelay);

    _activeTimeoutId = id;
    myTimeoutRef.current = id;
  }

  function scheduleRefresh() {
    clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(() => {
      _debounceTimer = null;
      initiateRefresh();
    }, DEBOUNCE_MS);
  }

  useEffect(() => {
    let isCheckingSession = false;

    const verifyActiveSession = () => {
      if (!user || isCheckingSession) return;
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }

      const accessToken = getValidToken("accessToken");
      const refreshToken = getValidToken("refreshToken");
      if (!accessToken && !refreshToken) {
        callAuthSessionExpired("Session expired. Please login again.");
        return;
      }

      isCheckingSession = true;
      checkSessionStatusRequest(refreshToken, accessToken)
        .catch((err) => {
          const replacedMessage = getSessionReplacedMessage(err);
          if (replacedMessage) {
            callAuthSessionReplaced(replacedMessage);
            return;
          }

          const expiredMessage = getSessionExpiredMessage(err);
          if (expiredMessage) {
            callAuthSessionExpired(expiredMessage);
          }
        })
        .finally(() => {
          isCheckingSession = false;
        });
    };

    if (user) {
      scheduleRefresh();
      verifyActiveSession();
    } else {
      clearScheduledRefresh();
      clearTimeout(_debounceTimer);
      _debounceTimer = null;
      myTimeoutRef.current = null;
    }

    const intervalId = user
      ? setInterval(verifyActiveSession, SESSION_CHECK_INTERVAL_MS)
      : null;

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        scheduleRefresh();
        verifyActiveSession();
      }
    };

    const handleFocus = () => {
      if (user) {
        verifyActiveSession();
      }
    };

    const handleStorage = (e) => {
      if (
        e.key === "accessToken" ||
        e.key === "refreshToken" ||
        e.key === "tokenSetTime"
      ) {
        scheduleRefresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("storage", handleStorage);

    return () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
      }
      if (myTimeoutRef.current !== null) {
        clearTimeout(myTimeoutRef.current);
        myTimeoutRef.current = null;
      }
      clearTimeout(_debounceTimer);
      _debounceTimer = null;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorage);
    };
  }, [user]);
}
