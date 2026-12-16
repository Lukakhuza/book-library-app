import { Control, UseFormClearErrors } from 'react-hook-form';
import { TextInput } from 'react-native-paper';
import { z } from 'zod';
import { Book } from './book';
import { signupFormSchema } from '@util/schemas';

export type UserInputType = {
	firstName: string;
	lastName: string;
	email: string;
	password: string;
	phoneNumber: string | undefined;
};

export type SignupForm = z.infer<typeof signupFormSchema>;

export type FormInputProps = {
	control: Control<SignupForm>;
	clearErrors: UseFormClearErrors<SignupForm>;
	name: keyof SignupForm;
	label: string;
} & Omit<React.ComponentProps<typeof TextInput>, 'value' | 'onChangeText' | 'onBlur' | 'error' | 'label'>;

export type User = {
	_id: string;
	firstName: string;
	lastName: string;
	email: string;
	phoneNumber: string;
	books: Book[];
	__v?: number;
};

interface UserData {
	firstName: string;
	lastName: string;
	email: string;
	phoneNumber: string;
}

export interface CreateUserResponse {
	userData: UserData;
}

export interface LoginUserResponse {
	accessToken: string;
	refreshToken: string;
	userData: UserData;
}
