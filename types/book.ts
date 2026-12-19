import { Element } from 'domhandler';
import JSZip from 'jszip';

export type Book = {
	__v: number;
	_id: string;
	author: string;
	coverKey: string;
	epubKey: string;
	fileName: string;
	language: string;
	publishedYear: string;
	title: string;
	downloaded?: boolean;
};

export type Tag = 'p' | 'h1' | 'h2' | 'h3' | 'a';

export type PageItem = {
	meta: Record<string, unknown> | string;
	text: string;
	tag: Tag;
};

export type Page = PageItem[];
export type Pages = Page[];

export type BookRouteProps = {
	route: {
		key: string;
		name: string;
		params: {
			bookData: Book;
			path: string;
		};
	};
};

export type OpenBookResult = {
	opfPath: string;
	spineHrefs: string[];
	zip: JSZip;
};

export type DomArray = Element[];

export type BookState = {
	book_id?: string;
	cfi: string;
	location: number;
	progress: number;
	updated_at: number;
};

export type ProgressMap = Record<string, BookState>;

export type MergeResult = {
	merged: ProgressMap;
	pushToServer: ProgressMap;
	saveLocally: ProgressMap;
};

export type MyBooksContextType = {
	myBooks: Book[];
	myBooksReady: boolean;
	progressByBook: ProgressMap;
	isLoading: boolean;
	addToMyBooks: (book: Book) => void;
	removeFromMyBooks: (fileName: string) => void;
	updateMyBooks: (books: Book[]) => void;
	updateProgressByBook: (bookId: string, bookState: BookState) => void;
};

type UpdateResult = {
	acknowledged: boolean;
	matchedCount: number;
	modifiedCount: number;
	upsertedCount: number;
	upsertedId: string | null;
};

export type BookData = {
	data: {
		book: Book;
		result: UpdateResult;
		signedUrl: string;
	};
};
