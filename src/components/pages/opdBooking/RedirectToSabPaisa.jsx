// ============================================================
// Same-Tab SabPaisa Payment Redirect & Pending Context Helpers
// ============================================================

const STORAGE_PREFIX = "swagrama_pending_payment_";
const LAST_TXN_KEY = "swagrama_last_payment_txn";
const CONTEXT_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const noop = () => {};

const getStorageKey = (clientTxnId) => `${STORAGE_PREFIX}${String(clientTxnId)}`;

const safeStorageSet = (storage, key, value) => {
  try {
    storage?.setItem(key, value);
  } catch (error) {
    console.warn("Payment storage write failed:", error);
  }
};

const safeStorageGet = (storage, key) => {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

const safeStorageRemove = (storage, key) => {
  try {
    storage?.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
};

export const pruneExpiredPaymentContexts = () => {
  if (typeof window === "undefined") return;

  const now = Date.now();
  [window.localStorage, window.sessionStorage].forEach((storage) => {
    try {
      if (!storage) return;
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
        try {
          const parsed = JSON.parse(storage.getItem(key) || "null");
          if (!parsed?.createdAt || now - parsed.createdAt > CONTEXT_TTL_MS) {
            keysToRemove.push(key);
          }
        } catch {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => storage.removeItem(key));
    } catch {
      // Ignore storage traversal errors
    }
  });
};

export const savePendingPaymentContext = (clientTxnId, context) => {
  if (typeof window === "undefined" || !clientTxnId) return;

  pruneExpiredPaymentContexts();

  const key = getStorageKey(clientTxnId);
  const serialized = JSON.stringify({
    ...context,
    clientTxnId: String(clientTxnId),
    createdAt: context?.createdAt || Date.now(),
  });

  safeStorageSet(window.localStorage, key, serialized);
  safeStorageSet(window.sessionStorage, key, serialized);
  safeStorageSet(window.localStorage, LAST_TXN_KEY, String(clientTxnId));
  safeStorageSet(window.sessionStorage, LAST_TXN_KEY, String(clientTxnId));
};

export const getLastPendingPaymentTxnId = () => {
  if (typeof window === "undefined") return "";
  return (
    safeStorageGet(window.sessionStorage, LAST_TXN_KEY) ||
    safeStorageGet(window.localStorage, LAST_TXN_KEY) ||
    ""
  );
};

export const getPendingPaymentContext = (clientTxnId) => {
  if (typeof window === "undefined") return null;

  const txnId = clientTxnId || getLastPendingPaymentTxnId();
  if (!txnId) return null;

  const key = getStorageKey(txnId);
  const raw =
    safeStorageGet(window.sessionStorage, key) ||
    safeStorageGet(window.localStorage, key);

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const updatePendingPaymentContext = (clientTxnId, patch) => {
  if (typeof window === "undefined" || !clientTxnId) return null;

  const existing = getPendingPaymentContext(clientTxnId) || {
    clientTxnId: String(clientTxnId),
    createdAt: Date.now(),
  };

  const merged = {
    ...existing,
    ...patch,
    clientTxnId: String(clientTxnId),
  };

  savePendingPaymentContext(clientTxnId, merged);
  return merged;
};

export const clearPendingPaymentContext = (clientTxnId) => {
  if (typeof window === "undefined") return;

  if (clientTxnId) {
    const key = getStorageKey(clientTxnId);
    safeStorageRemove(window.localStorage, key);
    safeStorageRemove(window.sessionStorage, key);

    if (getLastPendingPaymentTxnId() === String(clientTxnId)) {
      safeStorageRemove(window.localStorage, LAST_TXN_KEY);
      safeStorageRemove(window.sessionStorage, LAST_TXN_KEY);
    }
  }
};

// ============================================================
// Start SabPaisa payment in the SAME TAB (no popup / no COOP stuck tab)
// ============================================================

export const RedirectToSabPaisa = (
  data,
  clinicId,
  clientTxnId,
  onSuccess,
  onFailure,
  options = {},
) => {
  const paymentDetails =
    data?.data && typeof data.data === "object" ? data.data : data;

  const targetTxnId =
    clientTxnId ?? paymentDetails?.clientTxnId ?? data?.clientTxnId;

  const targetClinicId = clinicId ?? paymentDetails?.clinicId ?? data?.clinicId;

  // Do not silently use another clinic ID.
  if (
    targetClinicId == null ||
    String(targetClinicId).trim() === "" ||
    !targetTxnId ||
    String(targetTxnId).trim() === ""
  ) {
    onFailure?.({
      paymentStatus: "InvalidRequest",
      message:
        "The clinic ID or transaction ID is missing. Please try again.",
    });

    return noop;
  }

  // Validate the payment gateway URL and required form fields.
  let paymentUrl;

  try {
    paymentUrl = new URL(paymentDetails?.sabPaisaUrl);

    if (paymentUrl.protocol !== "https:") {
      throw new Error("The payment gateway must use HTTPS.");
    }
  } catch {
    onFailure?.({
      paymentStatus: "InvalidRequest",
      message: "The payment gateway URL is invalid.",
    });

    return noop;
  }

  const encData = paymentDetails?.encData;
  const clientCode = paymentDetails?.clientCode;

  if (
    typeof encData !== "string" ||
    !encData.trim() ||
    typeof clientCode !== "string" ||
    !clientCode.trim()
  ) {
    onFailure?.({
      paymentStatus: "InvalidRequest",
      message: "Required payment gateway information is missing.",
    });

    return noop;
  }

  const currentReturnPath =
    typeof window !== "undefined"
      ? `${window.location.pathname}${window.location.search}`
      : "/";

  // Persist booking metadata so /payment-status can verify and finalize cleanly after redirect
  savePendingPaymentContext(targetTxnId, {
    clientTxnId: String(targetTxnId),
    clinicId: Number(targetClinicId),
    paymentFor: options?.paymentFor || "",
    bookingId: options?.bookingId ?? null,
    amount: options?.amount ?? null,
    successMessage: options?.successMessage || "",
    returnPath: options?.returnPath || currentReturnPath,
    bookingSummary: options?.bookingSummary || null,
    opdBookingPayload: options?.opdBookingPayload || null,
    opdUserId: options?.opdUserId ?? null,
    opdRefundMeta: options?.opdRefundMeta || null,
    opdCompleted: false,
    createdAt: Date.now(),
  });

  try {
    if (typeof document === "undefined" || !document.body) {
      throw new Error("Document body is not ready.");
    }

    const form = document.createElement("form");
    form.method = "POST";
    form.action = paymentUrl.href;
    form.target = "_self";
    form.acceptCharset = "UTF-8";
    form.className = "hidden";

    const fields = {
      encData,
      clientCode,
    };

    Object.entries(fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  } catch (error) {
    console.error("Could not submit SabPaisa form:", error);

    onFailure?.({
      paymentStatus: "InitializationFailed",
      message: "Unable to start the payment gateway. Please try again.",
    });

    return noop;
  }

  return noop;
};
