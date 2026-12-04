import { ReaderProvider } from '@epubjs-react-native/core';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppContent from './components/organisms/AppContent';
import AuthContextProvider from './store/AuthContext';
import BookContextProvider from './store/BookContext';
import LibraryContextProvider from './store/LibraryContext';
import MyBooksContextProvider from './store/MyBooksContext';
import ReaderContextProvider from './store/ReaderContext';
import { ThemeProvider } from './store/ThemeContext';

export default function App() {
	return (
		<SafeAreaProvider>
			<ThemeProvider>
				<AuthContextProvider>
					<LibraryContextProvider>
						<MyBooksContextProvider>
							<BookContextProvider>
								<ReaderContextProvider>
									<ReaderProvider>
										<PaperProvider>
											<AppContent />
										</PaperProvider>
									</ReaderProvider>
								</ReaderContextProvider>
							</BookContextProvider>
						</MyBooksContextProvider>
					</LibraryContextProvider>
				</AuthContextProvider>
			</ThemeProvider>
		</SafeAreaProvider>
	);
}
