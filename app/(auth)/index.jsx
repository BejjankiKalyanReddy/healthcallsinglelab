import { View, Text, Image, TouchableOpacity } from "react-native";
import React from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { styles } from "../../styles/auth.style";
import AuthBanner from "../../components/AuthBanner";

export default function Index() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Branding */}
      <AuthBanner />

      {/* Illustration */}
      <View>
        <Image
          style={styles.illustrationImage}
          source={require("../../assets/images/Laboratory.png")}
        />
      </View>

      <View style={styles.logincontainer}>
        <TouchableOpacity
          onPress={() => router.push("/(auth)/signup")}
          style={styles.buttonindex}
        >
          <Text style={styles.buttontext}>SIGNUP</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push("/(auth)/login")}
          style={styles.buttonindex}
        >
          <Text style={styles.buttontext}>LOGIN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.replace("/(tabs)")}
          style={styles.buttonindex}
        >
          <Text style={styles.buttontext}>HOME</Text>
        </TouchableOpacity>
        <Text style={styles.termstext}>
          By continuing you are accepting all terms and conditions
        </Text>
      </View>
    </View>
  );
}
