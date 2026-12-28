import React, {useEffect, useState} from 'react';
import {
  StatusBar,
  LogBox,
} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import BootSplash from 'react-native-bootsplash';
import Toast from 'react-native-toast-message';
import {Provider} from 'react-redux';

import RootNavigator from './navigation/RootNavigator';
import ErrorBoundary from '../components/common/ErrorBoundary';
import {store, persistor} from '../store';
import {configureGoogleSignIn} from '../services/auth/googleAuth';
import {devLog} from '../utils/devLog';
import {ThemeProvider, useTheme} from '../context/ThemeContext';
import { initializeAnalyticsDeviceInfo } from '../services/monitoring/analytics';
import { initializeNetworkMonitoring } from '../services/monitoring/crashlytics';
import {PersistGate} from 'redux-persist/integration/react';
import { toastConfig } from '../components/common/toast/toastConfig';

if (__DEV__) {
  LogBox.ignoreAllLogs(false);
}

function AppContent() {
  const {theme, isThemeReady} = useTheme();
  const [isStoreReady, setIsStoreReady] = useState(false);

  const isDarkMode = theme === 'dark';

  useEffect(() => {
    devLog(
      `App Mounted | +${
        Date.now() - globalThis.__APP_START_TIME__
      }ms`,
    );

    initializeAnalyticsDeviceInfo();
    const unsubscribeNetworkMonitoring = initializeNetworkMonitoring();
    configureGoogleSignIn();

    return () => {
      unsubscribeNetworkMonitoring();
    };
  }, []);

  useEffect(() => {
    if (!isThemeReady || !isStoreReady) {
      return;
    }

    // Keep the splash visible until real content has committed and drawn a frame,
    // instead of fading it out over an empty window while loading theme/persist state.
    let cancelled = false;

    const frameId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) {
          return;
        }
        BootSplash.hide({fade: true}).catch(error => {
          devLog('Error hiding boot splash', error);
        });
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [isThemeReady, isStoreReady]);

  if (!isThemeReady) {
    return null;
  }

  return (
    <Provider store={store}>
      <PersistGate
        loading={null}
        persistor={persistor}
        onBeforeLift={() => setIsStoreReady(true)}>
     <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={{flex: 1}}>
          <StatusBar
            barStyle={isDarkMode ? 'light-content' : 'dark-content'}
          />

          <ErrorBoundary>
            <RootNavigator />
            {/* <Toast /> */}
            <Toast
  config={toastConfig}
  position="top"
  topOffset={60}
/>
          </ErrorBoundary>
        </GestureHandlerRootView>
      </SafeAreaProvider>
      </PersistGate>
    </Provider>
  );
}

function App() {
  devLog(
    `App Render | +${
      Date.now() - globalThis.__APP_START_TIME__
    }ms`,
  );

  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;