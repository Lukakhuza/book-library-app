import { type ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ViewStyle } from 'react-native';

export type Props = {
	children: ReactNode;
	style?: ViewStyle;
};

export type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export type Tokens = { accessToken: string; refreshToken: string };

type LocationPoint = {
	cfi: string;
	displayed: {
		page: number;
		total: number;
	};
	href: string;
	index: number;
	location: number;
	percentage: number;
};

export type ReaderLocation = {
	start: LocationPoint;
	end: LocationPoint;
};

export type SessionExpiredHandler = () => void;
