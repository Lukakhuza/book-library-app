import { Book } from '@app-types/book';
import { apiFetch } from '@api/client.api';

export const fetchBook = async (bookId: string) => {
	return await apiFetch(`/get-book?bookId=${encodeURIComponent(bookId)}`);
};

export const getAllBooks = async (): Promise<Book[]> => {
	const data = await apiFetch(`/getAllBooks`);
	return data.books;
};

export const apiGetMyBooks = async () => {
	const { books } = await apiFetch(`/get-books-by-userId`);
	return books;
};
