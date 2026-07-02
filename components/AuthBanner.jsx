import { View, Text } from "react-native";
import React from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { styles } from "../styles/auth.style";

export default function AuthBanner() {
  return (
    <View style={{ alignItems: "center" }}>
      <MaterialIcons
        style={styles.icon}
        name="health-and-safety"
        size={50}
        color="red"
      />
      <Text style={styles.text}>HealthCall</Text>
      <Text style={styles.subtext}>Health from everywhere</Text>
    </View>
  );
}
