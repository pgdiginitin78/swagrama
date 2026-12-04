import { API } from "../../http-common";

const CLIENT_ID_STORAGE_KEY = "swagrama_client_id";

function getValidItem(key) {
  try {
    const val = localStorage.getItem(key);
    if (!val || val === "undefined" || val === "null") return null;
    const trimmed = val.trim();
    return trimmed || null;
  } catch {
    return null;
  }
}

export function getStoredClientId() {
  return getValidItem(CLIENT_ID_STORAGE_KEY);
}

export function getOrCreateClientId() {
  try {
    const existing = getStoredClientId();
    if (existing) {
      return existing;
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `cli_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

export function getStoredAuthSnapshot() {
  let userObj = null;
  try {
    const rawUser = getValidItem("user");
    userObj = rawUser ? JSON.parse(rawUser) : null;
  } catch {
    userObj = null;
  }

  return {
    accessToken: getValidItem("accessToken"),
    refreshToken: getValidItem("refreshToken"),
    user: userObj,
    userId: userObj?.userId || userObj?.UserId || null,
    role: userObj?.role || userObj?.Role || null,
    clientId: getStoredClientId(),
  };
}

export function clearWholeLocalStorage() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  } catch {}
}

export function logoutSessionRequest(postObj = {}, accessToken = null) {
  return API.post("logout", postObj, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    timeout: 5000,
  });
}

export function checkSessionStatusRequest(refreshToken, accessToken) {
  return API.post(
    "session-status",
    { refreshToken: refreshToken || null },
    {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    }
  );
}
