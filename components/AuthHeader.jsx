import React, { useEffect, useRef, useState } from "react";
import { router, useNavigation, usePathname } from "expo-router";
import { DrawerActions } from "@react-navigation/native";
import {
  Text,
  View,
  Animated,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import axios from "axios";
import {
  MaterialIcons,
  Feather,
  Ionicons,
  AntDesign,
} from "@expo/vector-icons";
import { styles } from "../styles/home.style";
import {
  useDefaultLocPincodeStore,
  useEditLocationStore,
  useLocationStore,
  useUserStore,
  useCartStore,
  useCurrentLocationStore,
} from "../scripts/store";

import Constants from "expo-constants";

const AuthHeader = () => {
  const navigation = useNavigation();
  const pathname = usePathname();
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { locations, setLocations } = useLocationStore();
  const { user } = useUserStore();
  const cartItems = useCartStore((state) => state.cartItems);
  const [defaultLoc, setDefaultLoc] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const dropdownAnim = useRef(new Animated.Value(0)).current;
  const { setEditId } = useEditLocationStore();
  const { setDefaultPincode } = useDefaultLocPincodeStore();

  const toggleDropdown = () => {
    if (showDropdown) {
      Animated.timing(dropdownAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start(() => setShowDropdown(false));
    } else {
      setShowDropdown(true);
      Animated.timing(dropdownAnim, {
        toValue: 50 * (locations.length + 1), // final height of dropdown
        duration: 200,
        useNativeDriver: false,
      }).start();
    }
  };

  const { currentLocation } = useCurrentLocationStore();

  useEffect(() => {
    const fetchUserLocations = async () => {
      if (user && user.user_id && backendApi && locations.length === 0) {
        try {
          const response = await axios.get(
            `http://${backendApi}/api/user-address/get-by-user?id=${user.user_id}`
          );
          if (response.status === 200) {
            setLocations(response.data);
          }
        } catch (error) {
          console.error("Error fetching locations in AuthHeader:", error);
        }
      }
    };
    fetchUserLocations();
  }, [user, backendApi, locations.length, setLocations]);

  useEffect(() => {
    if (!user || !user.user_id) {
      if (currentLocation && currentLocation.address_line1) {
        setDefaultLoc(
          currentLocation.address_line1 +
            ", " +
            (currentLocation.address_line2 ? currentLocation.address_line2 + ", " : "") +
            currentLocation.city
        );
      } else {
        setDefaultLoc("Choose your location");
      }
      return;
    }
    if (locations.length <= 0) {
      setDefaultLoc("Add your location");
    } else {
      let defaultAddress = locations.filter(
        (address) => address.address_id == user.defaultAddressId,
      );
      console.log("Default address", defaultAddress);
      if (defaultAddress.length === 0 && locations.length > 0) {
        defaultAddress = [locations[0]];
      }

      if (defaultAddress.length === 0) {
        setDefaultLoc("Choose your location");
        return;
      }

      setDefaultLoc(
        defaultAddress[0].address_line1 +
          ", " +
          (defaultAddress[0].address_line2 ? defaultAddress[0].address_line2 + ", " : "") +
          defaultAddress[0].city,
      );

      setDefaultPincode(defaultAddress[0].postal_code);
    }
  }, [locations, user, currentLocation]);

  const handleLocationChange = async (address_id) => {
    const selectedLocation = locations.filter(
      (address) => address.address_id === address_id,
    )[0];

    try {
      // Here you can handle the location change, e.g., update user default address

      const updatedUser = {
        user_id: user.user_id,
        defaultAddressId: selectedLocation?.address_id,
      };
      const resp = await axios.put(
        `http://${backendApi}/api/user/update`,
        updatedUser,
      );

      if (resp.status === 200) {
        console.log("Location updated successfully:", resp.data);
        setDefaultLoc(
          selectedLocation?.address_line1 +
            ", " +
            selectedLocation?.address_line2 +
            ", " +
            selectedLocation?.city,
        );
        setDefaultPincode(selectedLocation?.postal_code);
      }
    } catch (err) {
      console.error("Error updating location:", err);
      setDefaultLoc("Error updating location");
    }
  };

  const handleEditLocation = (address_id) => {
    setEditId(address_id);
    router.push("/(auth)/location");
  };

  const handleDeleteLocation = async (address_id) => {
    try {
      // const add_id =
      const resp = await axios.delete(
        `http://${backendApi}/api/user-address/delete?addressId=${address_id}`,
      );

      if (resp.status === 204) {
        alert("Address deleted");
        setLocations(locations.filter((loc) => loc.address_id !== address_id));
      }
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <View>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.dispatch(DrawerActions.openDrawer())}>
          <MaterialIcons name="menu" size={28} color="#fff" />
        </TouchableOpacity>
        <View style={styles.locationContainer}>
          {user.user_id === null ? (
            <TouchableOpacity onPress={() => router.push("/(auth)/location")}>
              <Text style={styles.locationText}>Your Location</Text>
              <Text style={styles.addressText} numberOfLines={1}>
                {defaultLoc}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={toggleDropdown}>
              <Text style={styles.locationText}>Your Location</Text>
              <Text style={styles.addressText} numberOfLines={1}>
                {defaultLoc}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity 
          style={{ alignItems: "center", justifyContent: "center" }}
          onPress={() => router.push("/help")}
        >
          <MaterialIcons
            name="live-help"
            size={24}
            color="#fff"
          />
          <Text style={{ color: "#fff", fontSize: 9, fontWeight: "700", marginTop: 1 }}>
            Help Us
          </Text>
        </TouchableOpacity>
      </View>
      {showDropdown && (
        <TouchableWithoutFeedback
          onPress={() => {
            toggleDropdown();
            Keyboard.dismiss();
          }}
        >
          <View style={styles.overlay}>
            <Animated.View style={[styles.dropdown, { height: dropdownAnim }]}>
              {locations.map((location, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.locationItem}
                  onPress={() => {
                    handleLocationChange(location.address_id);
                    toggleDropdown();
                  }}
                >
                  <Text style={styles.locationItemText}>
                    {location.address_line1 +
                      ", " +
                      location.address_line2 +
                      ", " +
                      location.city}
                  </Text>
                  <Feather
                    onPress={handleEditLocation.bind(null, location.address_id)}
                    style={{ paddingHorizontal: 10 }}
                    name="edit"
                    size={18}
                    color="white"
                  />
                  <AntDesign
                    onPress={handleDeleteLocation.bind(
                      null,
                      location.address_id,
                    )}
                    name="delete"
                    size={18}
                    color="white"
                  />
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.addLocationButton}
                onPress={() => router.push("/(auth)/location")}
              >
                <Text>Add New Location</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </TouchableWithoutFeedback>
      )}
    </View>
  );
};

export default AuthHeader;
