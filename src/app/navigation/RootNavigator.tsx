import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import AppStack from "./AppStack";
      import { useEffect, useRef } from 'react';
import { logEvent } from '../../services/monitoring/analytics';
import { devLog } from "../../utils/devLog";
import type {RootStackParamList} from '../../types/navigation';



export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export default function RootNavigator() {

  devLog(
    `root Render | +${
      Date.now() - globalThis.__APP_START_TIME__
    }ms`,
  );
    
    const routeNameRef = useRef<keyof RootStackParamList | undefined>(
      undefined,
    );


    useEffect(() => {
      devLog(
        `Root Mounted | +${
          Date.now() - globalThis.__APP_START_TIME__
        }ms`,
      );
    }, []);

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        devLog(
          `⏱️ [NAV] Ready | +${
            Date.now() - globalThis.__APP_START_TIME__
          }ms`,
        );
      
        routeNameRef.current =
          navigationRef.getCurrentRoute()?.name;
      }}
      onStateChange={async () => {
        const currentRouteName =
          navigationRef.getCurrentRoute()?.name;
      
        if (routeNameRef.current !== currentRouteName) {
          await logEvent('screen_view', {
            screen_name: currentRouteName,
          });

          routeNameRef.current = currentRouteName;
        }
      }}
    >
        {/* {isAuthenticated ? <AppStack /> : <AuthStack />} */}
      <AppStack />
    </NavigationContainer>
  );
}