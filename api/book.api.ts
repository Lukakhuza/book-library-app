import { Book } from '../types/book';
import { apiFetch, url } from './client';

export const fetchBook = async (bookId: string) => {
	return await apiFetch(`/get-book?bookId=${encodeURIComponent(bookId)}`);
};

export const deleteBookFromDatabase = async (bookId: string) => {
	const result = await apiFetch(`/delete-book-from-database?bookId=${encodeURIComponent(bookId)}`);
	return result;
};

export const getAllBooks = async (): Promise<Book[]> => {
	const data = await apiFetch(`/getAllBooks`);
	return data.books;
};

export const apiGetMyBooks = async () => {
	const { books } = await apiFetch(`/get-books-by-userId`);
	return books;
};
