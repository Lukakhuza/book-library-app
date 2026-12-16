import { Tokens } from '@app-types/basic';
import { getItemAsync, setItemAsync } from 'expo-secure-store';
import { SessionExpiredHandler } from '@app-types/api';

export const url = 'https://zw34pxnykg.execute-api.us-east-1.amazonaws.com';

let onSessionExpired: SessionExpiredHandler = () => {};

export const setOnSessionExpired = (fn: SessionExpiredHandler): void => {
	onSessionExpired = fn;
};

export const send = async (path: string, options: RequestInit = {}, token: string | null, timeoutMS: number = 10_000): Promise<Response> => {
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

export const apiRefreshToken = (): Promise<Tokens | null> => {
	refreshPromise ??= (async (): Promise<Tokens | null> => {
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

			if (response.status === 401 || response.status === 403) return null;
			if (!response.ok) throw new ApiError('Could not refresh session', response.status);

			if (!response.ok) return null;

			const tokens = (await response.json()) as Tokens;
			await setItemAsync('accessToken', tokens.accessToken);
			await setItemAsync('refreshToken', tokens.refreshToken);
			return tokens;
		} catch {
			return null;
		} finally {
			refreshPromise = null;
		}
	})();
	return refreshPromise;
};

export class ApiError extends Error {
	constructor(
		message: string,
		public status: number,
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export const apiFetch = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
	// Try with a stored token:
	let response: Response = await send(path, options, await getItemAsync('accessToken'));
	// Token reject ? send the same request again
	if (response.status === 401) {
		const newToken = await apiRefreshToken();
		if (!newToken) {
			onSessionExpired();
			throw new ApiError('Session Expired', 401);
		}
		response = await send(path, options, newToken.accessToken);
	}

	// Handle the final response
	const data: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		const message = typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string' ? data.message : 'Request failed';
		throw new ApiError(message, response.status);
	}
	return data as T;
};
