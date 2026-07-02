import React, { useState, useEffect } from "react";
import { Redirect } from "expo-router";
import { View, ActivityIndicator } from "react-native";
import axios from "axios";
import Constants from "expo-constants";
import { useDefaultLocPincodeStore, useUserStore, useLanguageStore } from "../scripts/store";

export default function Index() {
  const { defaultPincode, setDefaultPincode, isOnboardingCompleted } = useDefaultLocPincodeStore();
  const { user } = useUserStore();
  const { isLanguageSelected } = useLanguageStore();
  const [isHydrated, setIsHydrated] = useState(false);
  const [checkingBackendLocation, setCheckingBackendLocation] = useState(false);

  useEffect(() => {
    let checkHydration;
    
    // Fallback: forcefully set hydrated after 500ms
    const fallback = setTimeout(() => {
      setIsHydrated(true);
      if (checkHydration) clearInterval(checkHydration);
    }, 500);

    if (useDefaultLocPincodeStore.persist && useUserStore.persist && useLanguageStore.persist) {
      checkHydration = setInterval(() => {
        if (
          useDefaultLocPincodeStore.persist.hasHydrated() &&
          useUserStore.persist.hasHydrated() &&
          useLanguageStore.persist.hasHydrated()
        ) {
          setIsHydrated(true);
          clearInterval(checkHydration);
          clearTimeout(fallback);
        }
      }, 50);
    } else {
      setIsHydrated(true);
      clearTimeout(fallback);
    }

    return () => {
      if (checkHydration) clearInterval(checkHydration);
      clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    const checkBackendAddress = async () => {
      if (user && user.user_id && !defaultPincode) {
        setCheckingBackendLocation(true);
        try {
          const backendApi = Constants.expoConfig?.extra?.backendIp;
          if (backendApi) {
            const response = await axios.get(
              `http://${backendApi}/api/user-address/get-by-user?id=${user.user_id}`
            );
            if (response.status === 200 && response.data && response.data.length > 0) {
              const currentLocations = response.data;
              let defaultAddr = currentLocations.find(loc => loc.address_id === user.defaultAddressId);
              if (!defaultAddr) {
                defaultAddr = currentLocations[0];
              }
              if (defaultAddr && defaultAddr.postal_code) {
                setDefaultPincode(defaultAddr.postal_code);
              }
            }
          }
        } catch (error) {
          console.error("Error checking user locations in Index:", error);
        } finally {
          setCheckingBackendLocation(false);
        }
      }
    };

    if (isHydrated) {
      checkBackendAddress();
    }
  }, [isHydrated, user, defaultPincode, setDefaultPincode]);

  if (!isHydrated || checkingBackendLocation) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#030712" }}>
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  // Check onboarding first
  if (!isOnboardingCompleted) {
    return <Redirect href="/(auth)/onboarding" />;
  }

  // Check language selection
  if (!isLanguageSelected) {
    return <Redirect href="/(auth)/language" />;
  }

  // As per request, redirect to location if not logged in
  if (!user || !user.user_id) {
    return <Redirect href="/(auth)/location" />;
  }

  if (!defaultPincode) {
    return <Redirect href="/(auth)/location" />;
  }

  return <Redirect href="/(tabs)" />;
}
