import { createContext, useContext, useEffect, useState } from 'react';
import { apiLoginUser, apiFetchCurrentUser } from '@api/users.api';
import { apiRefreshToken } from '@api/client.api';
import { deleteItemAsync, getItem, getItemAsync, setItemAsync } from 'expo-secure-store';
import { User } from '@app-types/user';
import { Props } from '@app-types/basic';
import { setOnSessionExpired } from '@api/client.api';

type AuthContextType = {
	loading: boolean;
	isAuthenticated: boolean;
	user: User | null;
	loginUser: (credentials: { email: string; password: string }) => Promise<void>;
	signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType | null>(null);
const AuthContextProvider = ({ children }: Props) => {
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);
	const signOut = async () => {
		await clearTokens();
		setUser(null);
	};

	useEffect(() => {
		setOnSessionExpired(signOut);
	}, [signOut]);

	useEffect(() => {
		const load = async () => {
			try {
				const currRefreshToken = await getItemAsync('refreshToken');

				// If there is no refreshToken, clear existing tokens and navigate to login:
				if (!currRefreshToken) {
					await signOut();
					return;
				}
				// Refresh token found. Attempting refresh:
				const tokens = await apiRefreshToken();

				if (!tokens) {
					await signOut();
					return;
				}
				await setItemAsync('accessToken', tokens.accessToken);
				await setItemAsync('refreshToken', tokens.refreshToken);

				// get user data on app restart
				const userData = await apiFetchCurrentUser();
				setUser(userData);
			} catch (err) {
				await signOut();
			} finally {
				setLoading(false);
			}
		};
		load();
	}, []);

	const clearTokens = async () => {
		await deleteItemAsync('accessToken');
		await deleteItemAsync('refreshToken');
	};

	const loginUser = async (credentials: { email: string; password: string }) => {
		const { accessToken, refreshToken, userData } = await apiLoginUser(credentials);
		await setItemAsync('accessToken', accessToken);
		await setItemAsync('refreshToken', refreshToken);
		setUser(userData);
	};

	const value = {
		loading,
		isAuthenticated: !!user,
		user,
		loginUser,
		signOut,
	};

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
	const context = useContext(AuthContext);

	if (!context) {
		throw new Error('useAuth must be used within an AuthContextProvider');
	}

	return context;
};

export const useIsAuthenticated = () => useAuth().isAuthenticated;
export const useIsSignedOut = () => !useAuth().isAuthenticated;

export default AuthContextProvider;
