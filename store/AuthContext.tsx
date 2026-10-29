import { createContext, useContext, useEffect, useState } from "react";
import { Props } from "../types/basic";
import {
  deleteItemAsync,
  getItem,
  getItemAsync,
  setItemAsync,
} from "expo-secure-store";
import { isTokenExpired } from "../util/helperFunctions";
import { refreshBooksToken } from "../api/users.api";

type AuthContextType = {
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (accessToken: string, refreshToken: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType | null>(null);
const AuthContextProvider = ({ children }: Props) => {
  // const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const currRefreshToken = await getItemAsync("refreshToken");

        // If there is no refreshToken, clear existing tokens and navigate to login:
        if (!currRefreshToken) {
          await signOut();
          return;
        }

        // Refresh token found. Attempting refresh:
        const { accessToken, refreshToken } =
          await refreshBooksToken(currRefreshToken);
        await signIn(accessToken, refreshToken);
      } catch (err) {
        const status = err?.status;
        if (status === 401) {
          // session is over
          console.log("Signing out...");
          await signOut();
        } else {
          console.log("I was here");
          setIsSignedIn(true);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const clearTokens = async () => {
    await deleteItemAsync("accessToken");
    await deleteItemAsync("refreshToken");
  };

  const saveTokens = async (accessToken: string, refreshToken: string) => {
    await setItemAsync("accessToken", accessToken);
    await setItemAsync("refreshToken", refreshToken);
  };

  const signIn = async (accessToken: string, refreshToken: string) => {
    await saveTokens(accessToken, refreshToken);
    setIsSignedIn(true);
  };

  const signOut = async () => {
    await clearTokens();
    setIsSignedIn(false);
  };

  const value = {
    loading,
    isAuthenticated: isSignedIn,
    signIn,
    signOut,
    clearTokens,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthContextProvider");
  }
  return context;
};

export const useIsAuthenticated = () => useAuth().isAuthenticated;
export const useIsSignedOut = () => !useAuth().isAuthenticated;

export default AuthContextProvider;
