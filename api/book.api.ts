import { apiFetch } from '@api/client.api';
import { Book, BookData } from '@app-types/book';

export const fetchBook = async (bookId: string): Promise<BookData> => {
	return await apiFetch<BookData>(`/get-book?bookId=${encodeURIComponent(bookId)}`);
};

export const getAllBooks = async (): Promise<Book[]> => {
	return await apiFetch<Book[]>('/getAllBooks');
};

export const apiGetMyBooks = async (): Promise<Book[]> => {
	return await apiFetch<Book[]>('/get-books-by-userId');
};
