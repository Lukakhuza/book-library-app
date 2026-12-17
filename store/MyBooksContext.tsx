import { documentDirectory, getInfoAsync, readAsStringAsync, readDirectoryAsync } from 'expo-file-system';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Props } from '@app-types/basic';
import { Book } from '@app-types/book';
import { LibraryContext } from './LibraryContext';
import { deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';
import { checkIfDownloaded, getMyBooks } from '@services/bookServices';
import { BookState } from '@app-types/book';
import { MyBooksContextType } from '@app-types/book';
import { useAuth } from './AuthContext';
import { getItemAsync } from 'expo-secure-store';
import { apiGetMyBooks } from '@api/book.api';

export const MyBooksContext = createContext<MyBooksContextType>({
	myBooks: [],
	myBooksReady: false,
	myBooksState: new Map(),
	isLoading: false,
	addToMyBooks: (book: Book) => {},
	removeFromMyBooks: (fileName: string) => {},
	updateMyBooks: (books: Book[]) => {},
	updateMyBooksState: (bookId: string, bookState: BookState) => {},
});

const MyBooksContextProvider = ({ children }: Props) => {
	const [isLoading, setIsLoading] = useState(true);
	const [myBooksReady, setMyBooksReady] = useState(false);
	const { user } = useAuth();
	const { books } = useContext(LibraryContext);
	const [myBooks, setMyBooks] = useState<Book[]>([]);
	const [myBooksState, setMyBooksState] = useState<Map<string, BookState>>(new Map());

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

	const updateMyBooksState = useCallback((bookId: string, bookState: BookState) => {
		setMyBooksState((prev) => {
			const next = new Map(prev);
			const x = bookState;
			next.set(bookId, {
				cfi: x.cfi,
				location: x.location,
				progress: x.progress,
				updated_at: Date.now(),
			});
			return next;
		});
		// setMyBooksState();
		// setMyBooksState(bookState);
	}, []);

	const value = {
		myBooks,
		myBooksState,
		myBooksReady,
		addToMyBooks,
		removeFromMyBooks,
		updateMyBooks,
		updateMyBooksState,
		isLoading,
	};

	return <MyBooksContext.Provider value={value}>{children}</MyBooksContext.Provider>;
};

export default MyBooksContextProvider;
