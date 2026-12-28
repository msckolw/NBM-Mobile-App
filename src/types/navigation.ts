import type {CompositeNavigationProp} from '@react-navigation/native';
import type {
  BottomTabNavigationProp,
  BottomTabScreenProps,
} from '@react-navigation/bottom-tabs';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

export type RootStackParamList = {
  Login: undefined;
  RegisterScreen: undefined;
  Tabs: undefined;
  CategoryFeed: {category?: string; topic?: string} | undefined;
  ReadMore: {id: string; origin?: string; category?: string};
  Sources: {id?: string} | undefined;
  SwipeFeed: undefined;
  Settings: undefined;
  Donation: undefined;
  WebViewScreen: {url: string; title?: string};
  DonationSuccess: {amount?: number} | undefined;
};

export type TabParamList = {
  Home: undefined;
  Search: undefined;
  Donate: undefined;
  Bookmarks: undefined;
  Profile: undefined;
};

export type RootStackNavigationProp =
  NativeStackNavigationProp<RootStackParamList>;

export type TabNavigationProp = BottomTabNavigationProp<TabParamList>;

export type AppNavigationProp = CompositeNavigationProp<
  TabNavigationProp,
  RootStackNavigationProp
>;

export type RootStackScreenProps<RouteName extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, RouteName>;

export type TabScreenProps<RouteName extends keyof TabParamList> =
  BottomTabScreenProps<TabParamList, RouteName>;
