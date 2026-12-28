import { useCallback, useEffect, useState } from "react";
import * as authApi from "../api/auth.js";
import { setAuthToken, setUnauthorizedHandler } from "../api/client.js";
import { AuthContext } from "./AuthContext.js";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { id, displayName, role } from GET /auth/me
  const [sessionMessage, setSessionMessage] = useState(null); // why the session ended, shown on the sign-in form

  const endSession = useCallback((message = null) => {
    setAuthToken(null);
    setUser(null); // the signed-in screens unmount, so their private data is removed too
    setSessionMessage(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(endSession); // client.js calls it with the reason after a 401
    return () => setUnauthorizedHandler(() => {});
  }, [endSession]);

  async function login(username, password) {
    setSessionMessage(null);
    const { token } = await authApi.login(username, password);
    setAuthToken(token);
    try {
      setUser(await authApi.getMe()); // the login response has no user data
    } catch (err) {
      endSession(); // without an identity the user is not signed in
      throw err;
    }
  }

  function logout() {
    // The request reads the token before endSession() removes it.
    // The user is signed out here even if the server cannot be reached.
    authApi.logout().catch(() => {});
    endSession();
  }

  const value = {
    user,
    sessionMessage,
    isEditor: user?.role === "editor",
    isCoordinator: user?.role === "coordinator",
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
