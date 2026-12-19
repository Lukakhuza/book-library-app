import { apiFetch } from '@api/client.api';
import { Book, BookData, BookState } from '@app-types/book';

export const fetchBook = async (bookId: string): Promise<BookData> => {
	return await apiFetch<BookData>(`/get-book?bookId=${encodeURIComponent(bookId)}`);
};

export const getAllBooks = async (): Promise<Book[]> => {
	return await apiFetch<Book[]>('/getAllBooks');
};

export const apiGetMyBooks = async (): Promise<Book[]> => {
	return await apiFetch<Book[]>('/get-books-by-userId');
};

export const apiGetBooksProgress = async (): Promise<BookState[]> => {
	return await apiFetch<BookState[]>('/get-books-progress');
};

export const apiSaveBookProgress = async (bookId: string, bookState: BookState): Promise<void> => {
	const data = { ...bookState, bookId };
	return await apiFetch<void>('/save-book-progress', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(data),
	});
};
