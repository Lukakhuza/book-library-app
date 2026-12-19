import { Element } from 'domhandler';
import {
	deleteAsync,
	documentDirectory,
	downloadAsync,
	FileInfo,
	FileSystemDownloadResult,
	getInfoAsync,
	makeDirectoryAsync,
	readAsStringAsync,
	readDirectoryAsync,
	writeAsStringAsync,
} from 'expo-file-system';
import { DomUtils, parseDocument } from 'htmlparser2';
import { apiSaveBookProgress, fetchBook } from '@api/book.api';
import { Book, BookState, DomArray, MergeResult, PageItem, ProgressMap } from '@app-types/book';
import { deleteBookFromDatabase } from '@api/users.api';
import { useMemo } from 'react';
import { debounce } from 'lodash';
import { storage } from '@util/storage';

export const downloadBook = async (bookId: string) => {
	try {
		// Get signed url
		const {
			data: { signedUrl, book, result },
		} = await fetchBook(bookId);
		// // Download the epub file and the book metadata into the file system:
		const bookFile = await downloadBookToFileSystem(signedUrl, book);
		return bookFile;
	} catch (error) {
		console.log(error);
	}
};

export const deleteBook = async (bookId: string, fileName: string) => {
	try {
		// Delete from database
		await deleteBookFromDatabase(bookId);

		// Delete from file system
		await deleteBookFromFileSystem(fileName);
	} catch (error) {
		console.log(error);
	} finally {
	}
};

export const deleteBookFromFileSystem = async (fileName: string) => {
	try {
		const jsonFileName = fileName.replace(/\.epub$/i, '.json');
		const bookMetadataUri = documentDirectory + 'books-metadata/' + jsonFileName;
		const bookUri = documentDirectory + 'books/' + fileName;
		await deleteAsync(bookMetadataUri, { idempotent: true });
		await deleteAsync(bookUri, { idempotent: true });
	} catch (error) {
		console.log(error);
	}
};

export const downloadEpubFile: (signedUrl: string, data: Book) => Promise<FileSystemDownloadResult | undefined> = async (signedUrl: string, data: Book) => {
	try {
		const bookData = data;
		// Create a directory uri
		const dirUri = documentDirectory + 'books/';
		// Find out if there is an existing direction at this uri.
		const dirInfo = await getInfoAsync(dirUri);
		// if there is no directory, create one. If there is a directory, skip the creation step.
		if (!dirInfo.exists || !dirInfo.isDirectory) {
			await makeDirectoryAsync(dirUri, { intermediates: true });
		}
		// Create an epub file uri
		const fileUri = dirUri + bookData.fileName;
		// Check if there is any file at this fileUri.
		const fileInfo = await getInfoAsync(fileUri);
		// If there is no file at this fileUri, download the file and save it at the uri.
		if (!fileInfo.exists) {
			const file = await downloadAsync(signedUrl, fileUri);
			return file;
		}
	} catch (error) {
		console.log(error);
	}
};

export const saveDataToJsonFile = async (epubFileUri: string, bookData: Book) => {
	try {
		const enhancedBookData = {
			bookData: bookData,
			epubFileUri: epubFileUri,
		};

		const dirUri = documentDirectory + 'books-metadata/';

		const dirInfo = await getInfoAsync(dirUri);

		if (!dirInfo.exists || !dirInfo.isDirectory) {
			await makeDirectoryAsync(dirUri, { intermediates: true });
		}

		// Create a json file uri
		const jsonFileName = bookData.fileName.replace(/\.epub$/i, '.json');
		const jsonFileUri = dirUri + jsonFileName;
		// const file = new File(jsonFileUri);
		const stringifiedBookData = JSON.stringify(enhancedBookData);
		await writeAsStringAsync(jsonFileUri, stringifiedBookData);
		const newFile = await readAsStringAsync(jsonFileUri);
		return newFile;
	} catch (error) {
		console.log(error);
	}
};

export const downloadBookToFileSystem = async (signedUrl: string, bookData: Book) => {
	try {
		const epubFile = await downloadEpubFile(signedUrl, bookData);
		if (!epubFile) return;
		const jsonFile: string | undefined = await saveDataToJsonFile(epubFile.uri, bookData);
		const bookFile = {
			epub: epubFile,
			json: jsonFile,
		};

		return bookFile;
	} catch (error) {
		console.log(error);
	}
};

export const getEpubFile = async (directoryName: string, fileName: string) => {
	const dir = await readDirectoryAsync(documentDirectory + 'books/');
	const booksDir = documentDirectory + 'books/';
	const bookUri = booksDir + fileName;
	return bookUri;
};

export const openBook = async (fileName: string): Promise<string | undefined> => {
	try {
		const epubFile = await getEpubFile('books', fileName);
		return epubFile;
	} catch (error) {
		// console.log(error);
		throw error;
	}
};

export const getMyBooks = async (books: Book[], dirSpecifier: string) => {
	const booksMetadataDir = documentDirectory + dirSpecifier + '/';
	const booksList = await readDirectoryAsync(booksMetadataDir);
	const fileNameSet = new Set();
	for (const book of booksList) {
		const bookUri = booksMetadataDir + book;
		const text = await readAsStringAsync(bookUri);
		const data = JSON.parse(text);
		fileNameSet.add(data.bookData.fileName);
	}
	let myBooks = [];
	for (const book of books) {
		if (fileNameSet.has(book.fileName)) {
			myBooks.push(book);
		}
	}
	return myBooks;
};

export const checkIfDownloaded = async (books: Book[]) => {
	const dirUri = documentDirectory + 'books/';
	const checkedBooks = await Promise.all(
		books.map(async (book) => {
			const fileUri = dirUri + book.fileName;
			const fileInfo = await getInfoAsync(fileUri);
			return { ...book, downloaded: fileInfo.exists };
		}),
	);
	return checkedBooks;
};

export const syncToServer = debounce(
	(bookId: string, bookState: BookState) => {
		apiSaveBookProgress(bookId, bookState);
	},
	3000,
	{ maxWait: 15000 },
);

export const mergeProgress = (local: ProgressMap, remote: ProgressMap): MergeResult => {
	const merged: ProgressMap = {};
	const pushToServer: ProgressMap = {};
	const saveLocally: ProgressMap = {};

	const allBookIds = new Set([...Object.keys(local), ...Object.keys(remote)]);

	for (const bookId of allBookIds) {
		const l = local[bookId];
		const r = remote[bookId];

		if (l && !r) {
			merged[bookId] = l;
			pushToServer[bookId] = l;
		} else if (r && !l) {
			merged[bookId] = r;
			saveLocally[bookId];
		} else if (l && r) {
			if (l.updated_at > r.updated_at) {
				merged[bookId] = l;
				pushToServer[bookId] = l;
			} else if (r.updated_at > l.updated_at) {
				merged[bookId] = r;
				saveLocally[bookId] = r;
			} else {
				merged[bookId] = l;
			}
		}
	}
	return { merged, pushToServer, saveLocally };
};

export const readAllLocalProgress = (): ProgressMap => {
	const PREFIX = 'progress:';
	const map: ProgressMap = {};

	for (const key of storage.getAllKeys()) {
		if (!key.startsWith(PREFIX)) continue;

		const raw = storage.getString(key);
		if (!raw) continue;

		try {
			map[key.slice(PREFIX.length)] = JSON.parse(raw);
		} catch (error) {
			console.log(error);
		}
	}
	return map;
};
