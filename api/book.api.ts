import { Book } from '../types/book';
import { apiFetch, url } from './client';

export const fetchBookSignedUrl = async (bookId: string) => {
	const data = await apiFetch(`${url}/get-book?bookId=${encodeURIComponent(bookId)}`);
	return data.signedUrl;
};

export const getAllBooks = async (): Promise<Book[]> => {
	const data = await apiFetch(`/getAllBooks`);
	return data.books;
};

export const apiGetMyBooks = async () => {
	const { books } = await apiFetch(`/get-books-by-userId`);
	return books;
};
