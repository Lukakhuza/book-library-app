export type SessionExpiredHandler = () => void;

export interface ApiErrorBody {
	error?: string;
	message?: string;
}
