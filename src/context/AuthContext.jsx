import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { useNavigate, useLocation } from "react-router-dom";
import ConfirmationModal from "../components/common/ConfirmationModal";
import { errorAlert, successAlert } from "../components/common/toast/CustomToast";
import {
  clearWholeLocalStorage,
  getStoredAuthSnapshot,
  logoutSessionRequest,
} from "../services/login/sessionClient";

export const AuthContext = createContext(null);

const DEFAULT_SESSION_REPLACED_MESSAGE =
  "You have been logged out because your account was logged in from another system or browser.";
const DEFAULT_SESSION_EXPIRED_MESSAGE =
  "Session expired. Please login again.";

let _logoutFn = null;
let _sessionExpiredFn = null;
let _sessionReplacedFn = null;

export const setAuthLogout = (fn) => {
  _logoutFn = fn;
};

export const callAuthLogout = () => {
  if (_logoutFn) {
    _logoutFn(false);
  } else {
    clearWholeLocalStorage();
  }
};

export const callAuthSessionExpired = (message) => {
  if (_sessionExpiredFn) {
    _sessionExpiredFn(message);
  } else {
    const snapshot = getStoredAuthSnapshot();
    clearWholeLocalStorage();
    if (
      snapshot.accessToken ||
      snapshot.refreshToken ||
      snapshot.userId
    ) {
      logoutSessionRequest(
        {
          refreshToken: snapshot.refreshToken,
          userId: snapshot.userId,
          role: snapshot.role,
          clientId: snapshot.clientId,
          reason: "session_expired",
        },
        snapshot.accessToken
      ).catch(() => {});
    }
    errorAlert(message || DEFAULT_SESSION_EXPIRED_MESSAGE);
  }
};

export const callAuthSessionReplaced = (message) => {
  if (_sessionReplacedFn) {
    _sessionReplacedFn(message);
  } else {
    clearWholeLocalStorage();
    if (_logoutFn) _logoutFn(false, { skipApi: true });
    errorAlert(message || DEFAULT_SESSION_REPLACED_MESSAGE);
  }
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });
  const [sessionReplacedMessage, setSessionReplacedMessage] = useState("");

  const userRef = useRef(user);
  const isLoggingOutRef = useRef(false);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const clearSessionReplacedNotice = useCallback(() => {
    setSessionReplacedMessage("");
  }, []);

  const login = useCallback((userData) => {
    isLoggingOutRef.current = false;
    setSessionReplacedMessage("");
    try {
      localStorage.setItem("user", JSON.stringify(userData));
    } catch {}
    setUser(userData);
  }, []);

  const executeLogout = useCallback(
    ({
      showAlert = true,
      isSessionExpired = false,
      alertMessage = "",
      reason = "manual_logout",
      skipApi = false,
    } = {}) => {
      if (isLoggingOutRef.current) return;

      const snapshot = getStoredAuthSnapshot();
      const activeUser = userRef.current || snapshot.user;
      const effectiveUserId =
        snapshot.userId || activeUser?.userId || activeUser?.UserId || null;
      const effectiveRole =
        snapshot.role || activeUser?.role || activeUser?.Role || null;
      const hasSessionData = Boolean(
        activeUser ||
          snapshot.accessToken ||
          snapshot.refreshToken ||
          effectiveUserId
      );

      if (isSessionExpired && !hasSessionData) {
        clearWholeLocalStorage();
        setUser(null);
        return;
      }

      isLoggingOutRef.current = true;
      clearWholeLocalStorage();
      setUser(null);

      if (location.pathname !== "/") {
        navigate("/", { replace: true });
      }

      if (isSessionExpired) {
        errorAlert(alertMessage || DEFAULT_SESSION_EXPIRED_MESSAGE);
      } else if (showAlert) {
        successAlert("User logged out successfully");
      }

      if (!skipApi && hasSessionData) {
        logoutSessionRequest(
          {
            refreshToken: snapshot.refreshToken,
            userId: effectiveUserId,
            role: effectiveRole,
            clientId: snapshot.clientId,
            reason,
          },
          snapshot.accessToken
        )
          .catch(() => {})
          .finally(() => {
            isLoggingOutRef.current = false;
          });
      } else {
        isLoggingOutRef.current = false;
      }
    },
    [navigate, location.pathname]
  );

  const logout = useCallback(
    (showAlert = true, options = {}) => {
      executeLogout({
        showAlert,
        isSessionExpired: false,
        reason: options?.reason || "manual_logout",
        skipApi: Boolean(options?.skipApi),
      });
    },
    [executeLogout]
  );

  const handleSessionExpired = useCallback(
    (message) => {
      executeLogout({
        showAlert: false,
        isSessionExpired: true,
        alertMessage: message || DEFAULT_SESSION_EXPIRED_MESSAGE,
        reason: "session_expired",
      });
    },
    [executeLogout]
  );

  const handleSessionReplaced = useCallback(
    (message) => {
      const snapshot = getStoredAuthSnapshot();
      const hasSession = Boolean(
        userRef.current || snapshot.accessToken || snapshot.refreshToken
      );
      if (!hasSession) return;

      const notice = message || DEFAULT_SESSION_REPLACED_MESSAGE;
      clearWholeLocalStorage();
      setUser(null);
      setSessionReplacedMessage(notice);

      if (location.pathname !== "/") {
        navigate("/", { replace: true });
      }
      errorAlert(notice);
    },
    [navigate, location.pathname]
  );

  const updateUser = useCallback((updatedUser) => {
    try {
      localStorage.setItem("user", JSON.stringify(updatedUser));
    } catch {}
    setUser(updatedUser);
  }, []);

  useEffect(() => {
    setAuthLogout(logout);
    _sessionExpiredFn = handleSessionExpired;
    _sessionReplacedFn = handleSessionReplaced;
    return () => {
      setAuthLogout(null);
      _sessionExpiredFn = null;
      _sessionReplacedFn = null;
    };
  }, [logout, handleSessionExpired, handleSessionReplaced]);

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === null) {
        if (userRef.current) {
          setUser(null);
          if (location.pathname !== "/") {
            navigate("/", { replace: true });
          }
        }
        return;
      }

      if (!userRef.current) return;

      const isUserRemoved = e.key === "user" && !e.newValue;
      const isTokenRemoved = e.key === "accessToken" && !e.newValue;
      const isRefreshRemoved = e.key === "refreshToken" && !e.newValue;

      if (isUserRemoved || isTokenRemoved || isRefreshRemoved) {
        setUser(null);
        if (location.pathname !== "/") {
          navigate("/", { replace: true });
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [navigate, location.pathname]);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
      <ConfirmationModal
        confirmationOpen={Boolean(sessionReplacedMessage)}
        confirmationHandleClose={clearSessionReplacedNotice}
        confirmationSubmitFunc={clearSessionReplacedNotice}
        confirmationLabel="Session Logged Out"
        confirmationMsg={sessionReplacedMessage}
        confirmationButtonMsg="OK"
        showCancel={false}
      />
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
