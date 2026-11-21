import React, {useEffect} from 'react';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import {
  createBottomTabNavigator,
  type BottomTabHeaderProps,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useSelector} from 'react-redux';

import Home from '../../features/news/screens/Home';
import Profile from '../../features/profile/screens/ProfileScreen';
import Search from '../../features/search/screens/SearchScreen';
import Bookmarks from '../../features/bookmarks/screens/BookmarksScreen';
import Donation from '../../features/donation/screens/DonationScreen';

import AppHeader from '../../components/common/header';
import {devLog} from '../../utils/devLog';
import {useTheme} from '../../context/ThemeContext';
import {RootState} from '../../store/index';
import type {TabParamList} from '../../types/navigation';

const Tab = createBottomTabNavigator<TabParamList>();

const TAB_TITLES: Record<string, string> = {
  Home: 'THE NOBIAS MEDIA',
  Search: 'Search',
  Donate: 'Support NBM',
  Bookmarks: 'Bookmarks',
  Profile: 'Profile',
};

function TabHeader({route, navigation}: BottomTabHeaderProps) {
  const {theme} = useTheme();
  const isDark = theme === 'dark';
  const photo = useSelector(
    (state: RootState) => state.auth.user?.photo,
  ) as string | undefined;
  const iconColor = isDark ? '#FFFFFF' : '#171717';

  return (
    <AppHeader
      variant={route.name === 'Home' ? 'home' : 'screen'}
      title={TAB_TITLES[route.name] ?? route.name}
      showBackButton={false}
      rightAction={
        route.name === 'Home' ? (
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search news"
              onPress={() => navigation.navigate('Search')}
              hitSlop={8}
              style={styles.headerIconButton}>
              <Ionicons
                name="search-outline"
                size={23}
                color={iconColor}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => navigation.navigate('Profile')}
              hitSlop={8}
              style={styles.headerIconButton}>
              {photo ? (
                <Image
                  source={{uri: photo}}
                  style={styles.headerAvatar}
                  resizeMode="cover"
                  accessibilityLabel="Google profile photo"
                />
              ) : (
                <Ionicons
                  name="person-circle-outline"
                  size={25}
                  color={iconColor}
                />
              )}
            </Pressable>
          </View>
        ) : undefined
      }
    />
  );
}

const renderTabHeader = (props: BottomTabHeaderProps) => <TabHeader {...props} />;

function TabBarIcon({
  routeName,
  focused,
  color,
  size,
}: {
  routeName: string;
  focused: boolean;
  color: string;
  size: number;
}) {
  let iconName = 'home-outline';

  switch (routeName) {
    case 'Home':
      iconName = focused ? 'home' : 'home-outline';
      break;
    case 'Search':
      iconName = focused ? 'search' : 'search-outline';
      break;
    case 'Donate':
      iconName = focused ? 'heart' : 'heart-outline';
      break;
    case 'Bookmarks':
      iconName = focused ? 'bookmark' : 'bookmark-outline';
      break;
    case 'Profile':
      iconName = focused ? 'person' : 'person-outline';
      break;
  }

  return <Ionicons name={iconName} size={size} color={color} />;
}

type TabBarIconRenderer = NonNullable<
  BottomTabNavigationOptions['tabBarIcon']
>;

const HOME_TAB_ICON: TabBarIconRenderer = props => (
  <TabBarIcon routeName="Home" {...props} />
);
const SEARCH_TAB_ICON: TabBarIconRenderer = props => (
  <TabBarIcon routeName="Search" {...props} />
);
const DONATE_TAB_ICON: TabBarIconRenderer = props => (
  <TabBarIcon routeName="Donate" {...props} />
);
const BOOKMARKS_TAB_ICON: TabBarIconRenderer = props => (
  <TabBarIcon routeName="Bookmarks" {...props} />
);
const PROFILE_TAB_ICON: TabBarIconRenderer = props => (
  <TabBarIcon routeName="Profile" {...props} />
);

const TAB_ICONS: Record<string, TabBarIconRenderer> = {
  Home: HOME_TAB_ICON,
  Search: SEARCH_TAB_ICON,
  Donate: DONATE_TAB_ICON,
  Bookmarks: BOOKMARKS_TAB_ICON,
  Profile: PROFILE_TAB_ICON,
};

const getTabBarIcon = (routeName: string): TabBarIconRenderer =>
  TAB_ICONS[routeName] ?? HOME_TAB_ICON;

export default function AppScreens() {
  const insets = useSafeAreaInsets();
  const {theme} = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    devLog(
      `⏱️ [TABS] Mounted | +${
        Date.now() - globalThis.__APP_START_TIME__
      }ms`,
    );
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        headerShown: true,
        header: renderTabHeader,

        sceneStyle: {
          backgroundColor: isDark ? '#000000' : '#FFFFFF',
        },

        tabBarShowLabel: true,
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: isDark ? '#888888' : '#555555',

        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + 8,
          paddingTop: 8,
          backgroundColor: isDark ? '#111111' : '#FFFFFF',
          borderTopColor: isDark ? '#222222' : '#DDDDDD',
        },

        tabBarIcon: getTabBarIcon(route.name),
      })}>
      <Tab.Screen
        name="Home"
        component={Home}
        options={{title: 'Home'}}
      />

      <Tab.Screen
        name="Search"
        component={Search}
        options={{title: 'Search'}}
      />

      <Tab.Screen
        name="Donate"
        component={Donation}
        options={{title: 'Support NBM'}}
      />

      <Tab.Screen
        name="Bookmarks"
        component={Bookmarks}
        options={{title: 'Bookmarks'}}
      />

      <Tab.Screen
        name="Profile"
        component={Profile}
        options={{title: 'Profile'}}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
});
