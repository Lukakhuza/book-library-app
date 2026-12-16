import { ApiErrorBody } from '@app-types/api';
import { CreateUserResponse, LoginUserResponse } from '@app-types/user';

export const isCreateUserResponse = (value: unknown): value is CreateUserResponse => {
	return typeof value === 'object' && value !== null && 'userData' in value && typeof value.userData === 'object' && value.userData !== null;
};

export const isLoginUserResponse = (value: unknown): value is LoginUserResponse => {
	return (
		typeof value === 'object' &&
		value !== null &&
		'accessToken' in value &&
		typeof value.accessToken === 'string' &&
		'refreshToken' in value &&
		typeof value.refreshToken === 'string' &&
		'userData' in value &&
		typeof value.userData === 'object' &&
		value.userData !== null
	);
};

export const isApiErrorBody = (value: unknown): value is ApiErrorBody => {
	return typeof value === 'object' && value !== null;
};
