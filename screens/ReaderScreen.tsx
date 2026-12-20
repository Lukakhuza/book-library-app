import { ReaderLocation } from '@app-types/basic';
import { BookState } from '@app-types/book';
import { RootStackProp } from '@app-types/navigation';
import { Reader, useReader } from '@epubjs-react-native/core';
import { useFileSystem } from '@epubjs-react-native/expo-file-system';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BookContext } from '@store/BookContext';
import { MyBooksContext } from '@store/MyBooksContext';
import { useTheme } from '@store/ThemeContext';
import { darkTheme } from '@theme/index';
import LoadingOverlay from '@util/LoadingOverlay';
import { debounce } from 'lodash';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { storage } from '@util/storage';
import { syncToServer } from '@services/bookServices';

const ReaderScreen = () => {
	const navigation = useNavigation<RootStackProp>();
	const { progressByBook, updateProgressByBook } = useContext(MyBooksContext);
	const [isReady, setIsReady] = useState(false);
	const [size, setSize] = useState<{ width: number; height: number } | null>(null);
	const { theme } = useTheme();
	const { currentBookObject, currentBook } = useContext(BookContext);
	const { goNext, goPrevious, currentLocation } = useReader();
	const currentLoc = useRef({
		cfi: '',
		location: 0,
		progress: 0,
		updated_at: 0,
	});

	const onReaderLayout = (e: LayoutChangeEvent) => {
		const { width, height } = e.nativeEvent.layout;
		setSize({ width, height });
	};

	const bookId = currentBook?._id;
	const handleLocationChange = useCallback(
		(currentLocation: ReaderLocation) => {
			if (!bookId) return;
			// Get current location
			const { cfi, location, percentage: progress } = currentLocation.start;
			// combine all relevant data into bookState variable
			const bookState = { cfi, location, progress, updated_at: Date.now() };
			// Update useRef
			currentLoc.current = bookState;
			// Update local storage (MMKV)
			storage.set(`progress:${bookId}`, JSON.stringify(bookState));
			// Update the database
			syncToServer(bookId, bookState);
		},
		[bookId],
	);

	useFocusEffect(
		useCallback(() => {
			return () => {
				if (!bookId) return;
				if (!updateProgressByBook) return;
				const { cfi, location, progress } = currentLoc.current;
				const bookState: BookState = {
					cfi: cfi,
					location: location,
					progress: progress,
					updated_at: Date.now(),
				};
				// Update local storage (MMKV)
				storage.set(`progress:${currentBook!._id}`, JSON.stringify(bookState));
				updateProgressByBook(currentBook!._id, bookState);
				// Update the database
				syncToServer(bookId, bookState);
			};
		}, [currentBook, updateProgressByBook]),
	);

	return (
		<SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
			<View style={styles.toolbar}>
				<Pressable onPress={() => goPrevious()}>
					<Text>Previous Page</Text>
				</Pressable>
				<Pressable
					onPress={() => {
						if (currentBook) {
							// navigation.navigate('BookDetails', {
							// 	bookData: currentBook,
							// });
							navigation.goBack();
						} else {
							navigation.navigate('Tabs', { screen: 'Home' });
						}
					}}
				>
					<Text>Book Details</Text>
				</Pressable>
				<Pressable onPress={() => goNext()}>
					<Text>Next Page</Text>
				</Pressable>
			</View>
			<View style={styles.readerArea} onLayout={onReaderLayout}>
				{size && currentBookObject && (
					<Reader
						src={currentBookObject}
						fileSystem={useFileSystem}
						defaultTheme={theme.readerTheme}
						initialLocation={progressByBook[currentBook!._id].cfi || undefined}
						width={size.width}
						height={size.height}
						renderLoadingFileComponent={() => <View style={styles.blank} />}
						renderOpeningBookComponent={() => <View style={styles.blank} />}
						onReady={() => setIsReady(true)}
						onLocationChange={(_total: number, currentLocation: ReaderLocation) => {
							console.log('x', typeof currentLocation.end);
							handleLocationChange(currentLocation);
						}}
					/>
				)}

				{!isReady && (
					<View style={StyleSheet.absoluteFill}>
						<LoadingOverlay theme={theme} message="Loading..." />
					</View>
				)}
			</View>
		</SafeAreaView>
	);
};

export default ReaderScreen;

const styles = StyleSheet.create({
	screen: {
		flex: 1,
	},
	toolbar: {
		height: 48,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
	},
	readerArea: { flex: 1 },
	blank: {
		flex: 1,
	},
	title: {
		textAlign: 'center' as const,
		fontSize: 20,
		fontWeight: '600' as const,
	},
	flatlistItem: {
		overflow: 'hidden',
	},
	flatlistItemText: {
		fontSize: 20,
		includeFontPadding: false, // 🔑
	},
});

// const tagStyles: Record<Tag, TextStyle> = StyleSheet.create({});
