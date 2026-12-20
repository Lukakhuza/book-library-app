import { documentDirectory, getInfoAsync, readAsStringAsync, readDirectoryAsync } from 'expo-file-system';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Props } from '@app-types/basic';
import { Book, ProgressMap } from '@app-types/book';
import { LibraryContext } from './LibraryContext';
import { deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';
import { checkIfDownloaded, getMyBooks, mergeProgress, readAllLocalProgress } from '@services/bookServices';
import { BookState } from '@app-types/book';
import { MyBooksContextType } from '@app-types/book';
import { useAuth } from './AuthContext';
import { getItemAsync } from 'expo-secure-store';
import { apiGetBooksProgress, apiGetMyBooks, apiSaveBookProgress } from '@api/book.api';
import { storage } from '@util/storage';

export const MyBooksContext = createContext<MyBooksContextType>({
	myBooks: [],
	myBooksReady: false,
	progressByBook: {},
	isLoading: false,
	addToMyBooks: (book: Book) => {},
	removeFromMyBooks: (fileName: string) => {},
	updateMyBooks: (books: Book[]) => {},
	updateProgressByBook: (bookId: string, bookState: BookState) => {},
});

const MyBooksContextProvider = ({ children }: Props) => {
	const [isLoading, setIsLoading] = useState(true);
	const [myBooksReady, setMyBooksReady] = useState(false);
	const { user } = useAuth();
	const { books } = useContext(LibraryContext);
	const [myBooks, setMyBooks] = useState<Book[]>([]);
	const [progressByBook, setProgressByBook] = useState<ProgressMap>(readAllLocalProgress);

	useEffect(() => {
		if (!books?.length || !user) return;
		const load = async () => {
			try {
				const accessToken = await getItemAsync('accessToken');
				if (!accessToken) return;
				const myBooks = await apiGetMyBooks();
				const checkedBooks = await checkIfDownloaded(myBooks);
				setMyBooks(checkedBooks);
				setMyBooksReady(true);
			} catch (error) {
				console.log(error);
			} finally {
				setIsLoading(false);
			}
		};
		load();
	}, [books, user]);

	useEffect(() => {
		if (!user) return;

		const load = async () => {
			try {
				const data = await apiGetBooksProgress();
				console.log('Test 0', data);

				const remote: ProgressMap = Object.fromEntries(data.map(({ bookId, ...state }) => [bookId, state]));
				const local = readAllLocalProgress();
				const { merged, pushToServer, saveLocally } = mergeProgress(local, remote);
				setProgressByBook(merged);

				for (const [bookId, state] of Object.entries(saveLocally)) {
					storage.set(`progress:${bookId}`, JSON.stringify(state));
				}

				for (const [bookId, state] of Object.entries(pushToServer)) {
					apiSaveBookProgress(bookId, state).catch((err) => console.warn('Push failed', bookId, err));
				}
			} catch (err) {
				console.warn('Could not load progress from server', err);
			}
		};
		load();
	}, [user]);

	console.log('Test 5', progressByBook);

	const addToMyBooks = (book: Book) => {
		// setMyBooks((prev) => prev.some((b)=> b._id === book._id) ? [...prev, book]);
		setMyBooks((prev) => (prev.some((b) => b._id === book._id) ? prev : [...prev, book]));
	};

	const removeFromMyBooks = (bookId: string) => {
		setMyBooks((prev) => prev.filter((book) => book._id !== bookId));
	};

	const updateMyBooks = (books: Book[]) => {
		setMyBooks(books);
	};

	const updateProgressByBook = useCallback((bookId: string, bookProgress: BookState) => {
		setProgressByBook((prev) => {
			// const next = new Map(prev);
			// const x = bookProgress;
			// next.set(bookId, {
			// 	cfi: x.cfi,
			// 	location: x.location,
			// 	// progress: x.progress,
			// 	updated_at: Date.now(),
			// });
			// console.log(prev);
			return prev;
		});
	}, []);

	const value = {
		myBooks,
		progressByBook,
		myBooksReady,
		addToMyBooks,
		removeFromMyBooks,
		updateMyBooks,
		setProgressByBook,
		isLoading,
	};

	return <MyBooksContext.Provider value={value}>{children}</MyBooksContext.Provider>;
};

export default MyBooksContextProvider;
