import { ApiError, apiFetch, url } from '@api/client.api';
import { CreateUserResponse, User, UserInputType } from '@app-types/user';
import { isApiErrorBody, isCreateUserResponse, isLoginUserResponse } from './helpers.api';

export const apiCreateUser = async (user: UserInputType): Promise<CreateUserResponse> => {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 10000);

	try {
		const response: Response = await fetch(`${url}/create-user`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(user),
			signal: controller.signal,
		});

		const data: unknown = await response.json().catch(() => null);

		if (!response.ok) {
			const body = isApiErrorBody(data) ? data : undefined;
			const error = new ApiError(body?.message ?? 'Something went wrong. Please try again.', response.status);
			error.name = body?.error ?? 'REQUEST_FAILED';
			throw error;
		}

		if (!isCreateUserResponse(data)) {
			throw new ApiError('INVALID RESPONSE', response.status);
		}

		return data;
	} catch (err) {
		if (err instanceof Error && err.name === 'AbortError') {
			throw new Error('The request timed out. Please try again.');
		}
		throw err;
	} finally {
		clearTimeout(timer);
	}
};

export const apiLoginUser = async (credentials: { email: string; password: string }) => {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 10000);

	try {
		const response: Response = await fetch(`${url}/login-user`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(credentials),
			signal: controller.signal,
		});

		const data: unknown = await response.json().catch(() => null);

		if (!response.ok) {
			const body = isApiErrorBody(data) ? data : undefined;
			const error = new ApiError(body?.message ?? 'Something went wrong. Please try again.', response.status);
			error.name = body?.error ?? 'REQUEST_FAILED';
			throw error;
		}

		if (!isLoginUserResponse(data)) {
			throw new ApiError('INVALID RESPONSE', response.status);
		}

		return data;
	} catch (err) {
		if (err instanceof Error && err.name === 'AbortError') {
			throw new Error('The request timed out. Please try again.');
		}
		throw err;
	} finally {
		clearTimeout(timer);
	}
};

export const apiFetchCurrentUser = async (): Promise<User> => {
	return await apiFetch<User>(`/get-current-user`);
};

export const deleteBookFromDatabase = async (bookId: string): Promise<void> => {
	await apiFetch<void>(`/delete-book-from-database?bookId=${encodeURIComponent(bookId)}`, { method: 'DELETE' });
};
