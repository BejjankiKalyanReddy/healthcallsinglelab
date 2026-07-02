import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";
import { DrawerContentScrollView } from "@react-navigation/drawer";
import { useRouter } from "expo-router";
import { Ionicons, MaterialIcons, Feather } from "@expo/vector-icons";
import { useUserStore } from "../scripts/store";

export default function CustomDrawer(props) {
  const router = useRouter();
  const { user, setUser } = useUserStore();

  const handleLogout = () => {
    setUser({ user_id: null, fullname: "", mobileNumber: "", email: "", defaultAddressId: null });
    router.replace("/(auth)/login");
  };

  const handleLogin = () => {
    router.replace("/(auth)/login");
  };

  return (
    <View style={styles.container}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
        {/* Header / Branding */}
        <View style={styles.header}>
          <Text style={styles.brandingTitle}>Medicall</Text>
          <Text style={styles.brandingSubtitle}>Your Health Partner</Text>
        </View>

        {/* Links */}
        <View style={styles.linksContainer}>
          <TouchableOpacity style={styles.linkItem} onPress={() => router.push("/(tabs)")}>
            <Ionicons name="home-outline" size={24} color="#333" />
            <Text style={styles.linkText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkItem} onPress={() => router.push("/(tabs)/browsebyhealth")}>
            <MaterialIcons name="category" size={24} color="#333" />
            <Text style={styles.linkText}>Categories</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkItem} onPress={() => router.push("/(tabs)/Tests")}>
            <MaterialIcons name="science" size={24} color="#333" />
            <Text style={styles.linkText}>Tests</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkItem} onPress={() => router.push("/(tabs)/mytests")}>
            <Ionicons name="cart-outline" size={24} color="#333" />
            <Text style={styles.linkText}>My Tests</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkItem} onPress={() => router.push("/help")}>
            <Ionicons name="help-circle-outline" size={24} color="#333" />
            <Text style={styles.linkText}>Help Us</Text>
          </TouchableOpacity>
          {user && user.user_id && (
            <TouchableOpacity style={styles.linkItem} onPress={() => router.push("/(tabs)/profile")}>
              <Feather name="user" size={24} color="#333" />
              <Text style={styles.linkText}>Profile</Text>
            </TouchableOpacity>
          )}
        </View>
      </DrawerContentScrollView>

      {/* Footer Action */}
      <View style={styles.footer}>
        {user && user.user_id ? (
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.logoutButton, { backgroundColor: '#0ea5e9' }]} onPress={handleLogin}>
            <Ionicons name="log-in-outline" size={24} color="#fff" />
            <Text style={styles.logoutText}>Login</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 0,
  },
  header: {
    backgroundColor: "#53b4f1",
    padding: 20,
    paddingTop: 50,
    paddingBottom: 30,
    alignItems: "flex-start",
  },
  brandingTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  brandingSubtitle: {
    fontSize: 14,
    color: "#e0f2fe",
    marginTop: 4,
  },
  linksContainer: {
    padding: 20,
  },
  linkItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  linkText: {
    fontSize: 16,
    marginLeft: 15,
    color: "#333",
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ef4444",
    padding: 15,
    borderRadius: 8,
    justifyContent: "center",
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 10,
  },
});
