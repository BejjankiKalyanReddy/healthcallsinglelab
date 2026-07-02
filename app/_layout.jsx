import { StyleSheet, Text } from "react-native";
import { Slot, Stack, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { useDefaultLocPincodeStore, useCurrentLocationStore } from "../scripts/store";
import Constants from "expo-constants";

import { Drawer } from "expo-router/drawer";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import CustomDrawer from "../components/CustomDrawer";
import FloatingCart from "../components/FloatingCart";

// Centralized url rewriting to support local IP:8080 and production domain (https)
const backendApi = Constants.expoConfig?.extra?.backendIp;
if (backendApi && 
    !/^(localhost|127\.0\.0\.1|\d+\.\d+\.\d+\.\d+)(:\d+)?$/.test(backendApi) && 
    !backendApi.includes("elasticbeanstalk.com")) {
  const targetPortPattern = `http://${backendApi}`;
  const replaceTarget = `https://${backendApi}`;
  
  // Intercept fetch
  const originalFetch = global.fetch;
  global.fetch = function (input, init) {
    if (typeof input === 'string' && input.includes(targetPortPattern)) {
      input = input.replace(targetPortPattern, replaceTarget);
    }
    return originalFetch(input, init);
  };

  // Intercept XMLHttpRequest (Axios / raw AJAX)
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...args) {
    if (typeof url === 'string' && url.includes(targetPortPattern)) {
      url = url.replace(targetPortPattern, replaceTarget);
    }
    return originalOpen.call(this, method, url, ...args);
  };
}

const RootLayout = () => {
  const { defaultPincode, setDefaultPincode, _hasHydrated } = useDefaultLocPincodeStore();
  const router = useRouter();

  useEffect(() => {
    // Redirection is now handled cleanly in app/index.jsx
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider style={{ backgroundColor: "#53b4f1" }}>
        <SafeAreaView style={{ flex: 1 }}>
          <Drawer 
            screenOptions={{ headerShown: false }} 
            drawerContent={(props) => <CustomDrawer {...props} />}
            backBehavior="none"
          >
            <Drawer.Screen name="(tabs)" />
            <Drawer.Screen name="(auth)" options={{ swipeEnabled: false }} />
            <Drawer.Screen name="(stack)" />
            <Drawer.Screen name="Cart" options={{ swipeEnabled: false }} />
            <Drawer.Screen name="index" options={{ swipeEnabled: false }} />
            <Drawer.Screen name="search" options={{ swipeEnabled: false }} />
            <Drawer.Screen name="help" options={{ swipeEnabled: false }} />
          </Drawer>
          <FloatingCart />
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;

const styles = StyleSheet.create({
  // container: {
  //   display: "flex",
  //   flex: 1,
  //   justifyContent: "center",
  //   alignItems: "center",
  // },
});
