import { Tokens } from '@app-types/basic';
import { getItemAsync, setItemAsync } from 'expo-secure-store';

export const url = 'https://zw34pxnykg.execute-api.us-east-1.amazonaws.com/';

let onSessionExpired = () => {};

export const setOnSessionExpired = (fn: () => void) => {
	onSessionExpired = fn;
};

export const send = async (path: string, options: RequestInit = {}, token: string | null, timeoutMS = 10_000) => {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMS);

	const headers = new Headers(options.headers);
	if (token) headers.set('Authorization', `Bearer ${token}`);
	try {
		return await fetch(`${url}${path}`, {
			...options,
			headers,
			signal: controller.signal,
		});
	} catch (err) {
		if (err instanceof Error && err.name === 'AbortError') {
			throw new Error('The request timed out. Please try again.');
		}
		throw err;
	} finally {
		clearTimeout(timer);
	}
};

let refreshPromise: Promise<Tokens | null> | null = null;

export const apiRefreshToken = async () => {
	refreshPromise ??= (async () => {
		try {
			const storedRefreshToken = await getItemAsync('refreshToken');
			if (!storedRefreshToken) return null;

			const response = await send(
				'/refresh-books-token',
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ refreshToken: storedRefreshToken }),
				},
				null,
			);
			if (!response.ok) return null;

			const tokens = await response.json();
			await setItemAsync('accessToken', tokens.accessToken);
			await setItemAsync('refreshToken', tokens.refreshToken);
			return tokens;
		} catch (error) {
			return null;
		} finally {
			refreshPromise = null;
		}
	})();
	return refreshPromise;
};

export const apiFetch = async (path: string, options: RequestInit = {}) => {
	// Try with a stored token:
	let response = await send(path, options, await getItemAsync('accessToken'));
	// Token reject ? send the same request again
	if (response.status === 401) {
		const newToken = await apiRefreshToken();
		if (!newToken) {
			onSessionExpired();
			throw Object.assign(new Error('Session expired'), { status: 401 });
		}
		response = await send(path, options, newToken.accessToken);
	}

	// Handle the final response
	const data = await response.json().catch(() => null);
	if (!response.ok) {
		throw Object.assign(new Error(data?.message ?? 'Request failed'), { status: response.status });
	}
	return data;
};
