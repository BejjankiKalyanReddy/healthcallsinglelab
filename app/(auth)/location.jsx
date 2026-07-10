import { View, Text, TouchableOpacity, TextInput, Modal, StyleSheet, Dimensions } from "react-native";
import Entypo from "@expo/vector-icons/Entypo";
import { Picker } from "@react-native-picker/picker";
import AuthBanner from "../../components/AuthBanner";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  useEditLocationStore,
  useLocationStore,
  useUserStore,
  useCurrentLocationStore,
  useDefaultLocPincodeStore,
} from "../../scripts/store";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import axios from "axios";
import Constants from "expo-constants";
import { BlurView } from "expo-blur";

export default function LocationScreen() {
  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const router = useRouter();
  const [coordinates, setCoordinates] = useState(null);
  const [errMsg, setErrMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locLoaded, setLocLoaded] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [buttonMsg, setButtonMsg] = useState("Confirm Location");

  const { fromLogin, returnTo } = useLocalSearchParams();
  const { user, setUser } = useUserStore();
  const { locations, setLocations } = useLocationStore();
  const { editId, setEditId } = useEditLocationStore();
  const { currentLocation, setCurrentLocation } = useCurrentLocationStore();
  const { setDefaultPincode } = useDefaultLocPincodeStore();

  const fetchLocations = async () => {
    if (!user || !user.user_id) {
      setLocations([]);
      return;
    }
    try {
      const response = await axios.get(
        `http://${backendApi}/api/user-address/get-by-user?id=${user.user_id}`,
      );
      let currentLocations = response.data;
      setLocations(currentLocations);
      if (currentLocations && currentLocations.length > 0) {
        let defaultAddr = currentLocations.find((loc) => loc.address_id === user.defaultAddressId);
        if (!defaultAddr) {
          defaultAddr = currentLocations[0];
        }
        if (defaultAddr && defaultAddr.postal_code) {
          setDefaultPincode(defaultAddr.postal_code);
        }
      }
      if (fromLogin === "true" && response.status === 200) {
        if (currentLocation && currentLocation.postal_code) {
          const exists = currentLocations.some(
            (loc) => loc.postal_code === currentLocation.postal_code && loc.address_line1 === currentLocation.address_line1
          );
          if (!exists) {
            try {
              const addresstoSend = {
                ...currentLocation,
                user_id: user.user_id,
              };
              const postRes = await axios.post(
                `http://${backendApi}/api/user-address/`,
                addresstoSend
              );
              if (postRes.status === 201 || postRes.status === 200) {
                currentLocations = postRes.data;
                setLocations(currentLocations);
              }
            } catch (err) {
              console.error("Error saving current location:", err);
            }
          }
        }
        
        if (editId === null) {
          if (returnTo) {
            router.replace(returnTo);
          } else {
            router.replace("/(tabs)");
          }
        }
      }
    } catch (error) {
      if (error.response.status === 404) {
        console.log("No locations found for this user");
        return;
      }
      console.error("Error fetching locations:", error);
      setErrMsg("Failed to fetch locations");
    }
  };

  const [formData, setFormData] = useState({
    address_line1: "",
    address_line2: "",
    city: "",
    state: "Andhra Pradesh",
    country: "",
    postal_code: "",
  });

  useEffect(() => {
    try {
      fetchLocations();

      if (editId !== null) {
        setLocLoaded(true);
        setButtonMsg("Update Location");
        console.log("Location id to be changed", editId);
        if (editId) {
          const locationToEdit = locations.find(
            (loc) => loc.address_id === editId,
          );
          if (locationToEdit) {
            setFormData({
              address_line1: locationToEdit.address_line1 || "",
              address_line2: locationToEdit.address_line2 || "",
              city: locationToEdit.city || "",
              state: locationToEdit.state || "Andhra Pradesh",
              country: locationToEdit.country || "",
              postal_code: locationToEdit.postal_code || "",
            });
          }
        }
      } else {
        setLocLoaded(false);
        setButtonMsg("Confirm Location");
        setFormData({
          address_line1: "",
          address_line2: "",
          city: "",
          state: "Andhra Pradesh",
          country: "",
          postal_code: "",
        });
      }
    } catch (error) {
      console.error("Error in useEffect:", error);
      setErrMsg("Failed to load initial data");
    }
  }, [user, editId]);

  const states = [
    "Andhra Pradesh",
    "Telangana",
    "Karnataka",
    "Maharashtra",
    "Tamil Nadu",
    "Kerala",
    "Delhi",
    "Gujarat",
  ];

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const getLocation = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setErrMsg("Location permission denied. Please select manually.");
        setLoading(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setCoordinates(loc);
      const address = await Location.reverseGeocodeAsync(loc.coords);
      setFormData((prev) => ({
        ...prev,
        address_line1: address[0].street || "",
        address_line2: address[0].name || "",
        city: address[0].city || "",
        state: address[0].region || "Andhra Pradesh",
        country: address[0].country || "",
        postal_code: address[0].postalCode || "",
      }));
      setLocLoaded(true);
    } catch (err) {
      console.error("Error getting location:", err);
      setErrMsg("Failed to retrieve location. Please select manually.");
    } finally {
      setLoading(false);
    }
  };

  const updateLocation = async (address_id) => {
    setLoading(true);
    try {
      setErrMsg("");
      if (!user || !user.user_id) {
        console.error("User not set or invalid");
      } else if (!address_id) {
        console.error("Address ID is required for updating location");
      } else {
        if (
          !formData.address_line1 ||
          !formData.address_line2 ||
          !formData.city ||
          !formData.postal_code
        ) {
          setErrMsg("Please fill all the fields");
          setLoading(false);
          return;
        }
        // Proceed with the update
        const addresstoSend = {
          ...formData,
          address_id: address_id,
        };
        const response = await axios.put(
          `http://${backendApi}/api/user-address/update`,
          addresstoSend,
        );
        fetchLocations();
        setLoading(false);
        if (response.status === 200) {
          setDefaultPincode(formData.postal_code);
          fetchLocations();
          if (returnTo) {
            router.replace(returnTo);
          } else {
            router.push("/(tabs)");
          }
        } else {
          console.error("Failed to update location:", response.data);
          setErrMsg("Failed to update location");
        }
      }
    } catch (error) {
      console.error("Error updating location:", error);
    } finally {
      setLoading(false);
    }
  };

  const confirmAndSubmitLocation = async () => {
    if (editId) {
      // If editId is set, update the existing location
      await updateLocation(editId);
      return;
    }
    setLoading(true);
    try {
      setErrMsg("");
      console.log("New address funcion called");

      if (
        !formData.address_line1 ||
        !formData.address_line2 ||
        !formData.city ||
        !formData.state ||
        !formData.postal_code
      ) {
        setErrMsg("Please fill all the fields");
        setLoading(false);
        return; // Stop submission if fields are empty
      }
      
      const locDetails = {
        ...formData,
        latitude: coordinates?.coords.latitude,
        longitude: coordinates?.coords.longitude,
        accuracy: coordinates?.coords.accuracy,
        altitude: coordinates?.coords.altitude,
      };

      if (!user || !user.user_id) {
        console.log("User not logged in, saving location locally.");
        setCurrentLocation(locDetails);
        setDefaultPincode(formData.postal_code);
        setLoading(false);
        router.replace("/(tabs)");
        return;
      }

      const addresstoSend = {
        ...locDetails,
        user_id: user.user_id,
      };

      const response = await axios.post(
        `http://${backendApi}/api/user-address/`,
        addresstoSend,
      );

      setLocations(response.data);
      setLoading(false);

      if (response.status == 201 || response.status == 200) {
        setDefaultPincode(formData.postal_code);
        if (returnTo) {
          router.replace(returnTo);
        } else {
          router.replace("/(tabs)");
        }
      }
    } catch (err) {
      setLoading(false);
      if (err.response && err.response.status === 409) {
        setErrMsg("Address already exists for this user");
      } else if (err.response && err.response.status === 400) {
        setErrMsg("Invalid data provided. Please check your inputs.");
      }
      console.log(err);
    }
  };

  const handleCloseLocationPage = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
    setEditId(null);
    setLocLoaded(false);
  };
  //  Below are locations got using expo-location api
  //  (NOBRIDGE) LOG  Location:  {"coords": {"accuracy": 18.439637530555594, "altitude": 396.2073745727539, "altitudeAccuracy": 48, "heading": -1, "latitude": 19.059079139315937, "longitude": 77.99716129467681, "speed": 0}, "timestamp": 1747931910141.704}
  //  (NOBRIDGE) LOG  Address:  [{"city": "Nirmal", "country": "India", "district": "Bhainsa", "isoCountryCode": "IN", "name": "Dahegaon Gadachanda Road",
  //  "postalCode": "504102", "region": "Telangana", "street": "Dahegaon Gadachanda Road", "streetNumber": null, "subregion": "Nirmal", "timezone": "Asia/Kolkata"}]

  return (
    <View style={localStyles.container}>
      {user && (
        <TouchableOpacity
          style={localStyles.closeButton}
          onPress={handleCloseLocationPage}
        >
          <Text style={localStyles.closeButtonText}>Cancel</Text>
        </TouchableOpacity>
      )}

      <AuthBanner />

      {!locLoaded ? (
        <BlurView intensity={75} tint="light" style={localStyles.frostCard}>
          <Text style={localStyles.pageTitle}>Service Location</Text>
          <Text style={localStyles.subtitle}>
            {"Hi, " + (user?.fullname || "there") + "! Let's choose your location to verify service availability in your area."}
          </Text>

          {errMsg && (
            <Text style={localStyles.warnMessage}>
              {errMsg}
            </Text>
          )}

          <View style={localStyles.iconContainer}>
            <View style={localStyles.pulseRing}>
              <Entypo name="location" size={48} color="#0ea5e9" />
            </View>
          </View>

          <TouchableOpacity
            onPress={getLocation}
            style={localStyles.primaryButton}
            disabled={loading}
          >
            <FontAwesome
              style={{ marginRight: 10 }}
              name="location-arrow"
              size={20}
              color="white"
            />
            <Text style={localStyles.primaryButtonText}>
              {loading ? "Detecting Location..." : "Use Current Location"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setLocLoaded(true)}
            disabled={loading}
          >
            <Text style={localStyles.secondaryLink}>
              Select Manually
            </Text>
          </TouchableOpacity>
        </BlurView>
      ) : (
        <BlurView intensity={75} tint="light" style={localStyles.frostCard}>
          <View style={localStyles.cardHeader}>
            {!editId && (
              <TouchableOpacity onPress={() => setLocLoaded(false)} style={localStyles.backIconBtn}>
                <Entypo name="chevron-left" size={24} color="#ffffff" />
              </TouchableOpacity>
            )}
            <Text style={localStyles.pageTitle}>
              {editId ? "Update Location" : "Enter Address"}
            </Text>
            {!editId && <View style={{ width: 24 }} />}
          </View>

          {errMsg && <Text style={localStyles.warnMessage}>{errMsg}</Text>}

          <View style={localStyles.inputContainer}>
            <TextInput
              placeholder="Address Line 1 (Street, Area)"
              placeholderTextColor="#cbd5e1"
              style={localStyles.textInput}
              value={formData.address_line1}
              onChangeText={(text) => handleChange("address_line1", text)}
            />
            <TextInput
              placeholder="Address Line 2 (Landmark, Apt)"
              placeholderTextColor="#cbd5e1"
              style={localStyles.textInput}
              value={formData.address_line2}
              required
              onChangeText={(text) => handleChange("address_line2", text)}
            />
            <TextInput
              placeholder="City"
              placeholderTextColor="#cbd5e1"
              style={localStyles.textInput}
              value={formData.city}
              onChangeText={(text) => handleChange("city", text)}
            />

            <TouchableOpacity
              onPress={() => setShowPicker(true)}
              style={[localStyles.textInput, localStyles.pickerTrigger]}
            >
              <Text style={{ color: formData.state ? "#ffffff" : "#cbd5e1", fontSize: 15 }}>
                {formData.state || "Select State"}
              </Text>
              <Entypo name="chevron-small-down" size={20} color="#cbd5e1" />
            </TouchableOpacity>

            <TextInput
              placeholder="PinCode"
              placeholderTextColor="#cbd5e1"
              style={localStyles.textInput}
              keyboardType="numeric"
              value={formData.postal_code}
              onChangeText={(text) => handleChange("postal_code", text)}
            />
          </View>

          <TouchableOpacity
            onPress={confirmAndSubmitLocation}
            style={localStyles.primaryButton}
            disabled={loading}
          >
            <Text style={localStyles.primaryButtonText}>
              {loading ? "Saving..." : buttonMsg}
            </Text>
          </TouchableOpacity>
        </BlurView>
      )}

      <Modal
        visible={showPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity
          style={localStyles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
        />
        <View style={localStyles.pickerContainer}>
          <Picker
            selectedValue={formData.state}
            onValueChange={(value) => {
              handleChange("state", value);
              setShowPicker(false);
            }}
            dropdownIconColor="#ffffff"
            style={localStyles.picker}
          >
            {states.map((state) => (
              <Picker.Item key={state} label={state} value={state} color="#ffffff" />
            ))}
          </Picker>
        </View>
      </Modal>
    </View>
  );
}

const { width } = Dimensions.get("window");

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#030712", // Clean premium deep background
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    paddingBottom: 80,
  },
  closeButton: {
    position: "absolute",
    top: 40,
    right: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    zIndex: 10,
  },
  closeButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
  },
  frostCard: {
    width: width * 0.9,
    padding: 24,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    overflow: "hidden",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    width: "100%",
  },
  backIconBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  pageTitle: {
    fontSize: 24,
    color: "#ffffff",
    textAlign: "center",
    fontWeight: "700",
    flex: 1,
  },
  subtitle: {
    fontSize: 15,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 15,
  },
  warnMessage: {
    color: "#f87171",
    marginBottom: 15,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
  },
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 24,
  },
  pulseRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(14, 165, 233, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(14, 165, 233, 0.3)",
  },
  inputContainer: {
    width: "100%",
    marginBottom: 10,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    color: "#ffffff",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    fontSize: 15,
  },
  pickerTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  primaryButton: {
    backgroundColor: "#0ea5e9", // Sky-blue accent
    borderRadius: 12,
    paddingVertical: 14,
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#0ea5e9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryLink: {
    color: "#0ea5e9",
    fontWeight: "600",
    fontSize: 15,
    marginTop: 20,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  pickerContainer: {
    backgroundColor: "#1e293b", // Slate 800 for dark mode compatibility
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    position: "absolute",
    bottom: 0,
    width: "100%",
  },
  picker: {
    width: "100%",
    height: 220,
    color: "#ffffff",
  },
});
