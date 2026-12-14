import { darkColors, lightColors } from './colors';
import { tagStylesDark, tagStylesLight } from './tagStyles';

export type ReaderTheme = Record<string, Record<string, string>>;

export const lightTheme = { colors: lightColors, tagStyles: tagStylesLight };
export const darkTheme = { colors: darkColors, tagStyles: tagStylesDark };

export type Theme = typeof lightTheme;
