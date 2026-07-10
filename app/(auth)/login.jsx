import { View, Text, TextInput, TouchableOpacity } from "react-native";
import React, { useState, useEffect } from "react";
import { Link, useRouter, useLocalSearchParams } from "expo-router";
import { styles } from "../../styles/auth.style";
import { BlurView } from "expo-blur";
import AuthBanner from "../../components/AuthBanner";
import { useLocationStore, useUserStore } from "../../scripts/store";
import axios from "axios";
import Constants from "expo-constants";

export default function Login() {
  const backendApi = Constants.expoConfig?.extra?.backendIp || "192.168.29.50:8080";

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [loginMethod, setLoginMethod] = useState("OTP"); // OTP or PASSWORD
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");

  const router = useRouter();
  const { returnTo } = useLocalSearchParams();

  const { user, setUser } = useUserStore();
  const { locations, setLocations } = useLocationStore();

  useEffect(() => {
    const fetchLoginMethod = async () => {
      try {
        const response = await axios.get(`http://${backendApi}/api/config/get/patient_login_method`);
        if (response.status === 200 && response.data) {
          setLoginMethod(response.data);
        }
      } catch (err) {
        console.log("Error loading patient login method configuration:", err.message);
      }
    };
    fetchLoginMethod();
  }, []);

  const handleSendOTP = async () => {
    setMessage("");
    if (mobile.trim().length < 10) {
      setMessage("Enter a valid mobile number");
      return;
    }

    try {
      // Simulate OTP send
      console.log("backend api: " + backendApi);
      // const resp = await axios.post(
      //   `http://${backendApi}/api/user/login-request?phone=${mobile}`,
      // );
      console.log(`OTP sent to ${mobile}`);
      setOtpSent(true);
    } catch (err) {
      if (err.response.status === 404) {
        setMessage(`User doesnot exist with: +91${mobile}`);
        setMobile("");
        setOtpSent(false);
      } else {
        setMessage("An Error occured, try after some time");
        console.log(err);
      }
      setOtpSent(false);
    }
  };

  const handleVerifyOTP = async () => {
    setMessage("");
    if (otp.trim().length < 4) {
      alert("Please enter the OTP");
      return;
    }
    console.log(`Verifying OTP: ${otp}`);
    // Here you would actually verify the OTP and redirect
    try {
      // const resp = await axios.post(
      //   `http://${backendApi}/api/user/verify-login?phone=${mobile}&otp=${otp}`,
      // );
      const resp = await axios.get(
        `http://${backendApi}/api/user/get/123498`,
      );

      if (resp.data.user_id !== null) {
        setUser(resp.data);
        router.push({
          pathname: "/(auth)/location",
          params: { fromLogin: "true", returnTo: returnTo },
        });
      }
    } catch (err) {
      if (err.response) {
        setMessage("Invalid otp");
      } else {
        console.log(err + err.message);
        setMessage("Error! please try after... ");
      }
    }
  };

  const handlePasswordLogin = async () => {
    setMessage("");
    if (mobile.trim().length < 10) {
      setMessage("Enter a valid mobile number");
      return;
    }
    if (!password.trim()) {
      setMessage("Please enter your password");
      return;
    }

    try {
      const resp = await axios.post(
        `http://${backendApi}/api/user/login-password?phone=${mobile}&password=${password}`
      );
      if (resp.data && resp.data.user_id !== null) {
        setUser(resp.data);
        router.push({
          pathname: "/(auth)/location",
          params: { fromLogin: "true", returnTo: returnTo },
        });
      }
    } catch (err) {
      if (err.response) {
        setMessage("Invalid credentials");
      } else {
        console.log(err);
        setMessage("Authentication error! Please try again later.");
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Header Section */}
      {/* <View style={{ alignItems: "center" }}>
        <MaterialIcons
          style={styles.icon}
          name="health-and-safety"
          size={50}
          color="red"
        />
        <Text style={styles.text}>HealthCall</Text>
        <Text style={styles.subtext}>Health from everywhere</Text>
      </View> */}
      <AuthBanner />
      {/* Frosted Login Card */}
      <BlurView intensity={70} tint="light" style={styles.frostCard}>
        <Text style={styles.pageTitle}>Login</Text>
        {message && <Text style={styles.warnMessage}>{message}</Text>}

        <TextInput
          placeholder="Mobile No"
          placeholderTextColor="#ccc"
          style={styles.textInput}
          keyboardType="phone-pad"
          value={mobile}
          onChangeText={setMobile}
        />

        {loginMethod === "PASSWORD" ? (
          <TextInput
            placeholder="Password"
            placeholderTextColor="#ccc"
            style={styles.textInput}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        ) : (
          otpSent && (
            <TextInput
              placeholder="Enter OTP"
              placeholderTextColor="#ccc"
              style={styles.textInput}
              keyboardType="number-pad"
              value={otp}
              onChangeText={setOtp}
            />
          )
        )}

        <TouchableOpacity
          onPress={
            loginMethod === "PASSWORD"
              ? handlePasswordLogin
              : otpSent
              ? handleVerifyOTP
              : handleSendOTP
          }
          style={styles.signupbutton}
        >
          <Text style={styles.buttontext}>
            {loginMethod === "PASSWORD"
              ? "Login"
              : otpSent
              ? "Login"
              : "Send OTP"}
          </Text>
        </TouchableOpacity>

        <Text style={{ color: "#fff", marginTop: 10 }}>
          Don&apos;t have an account?
        </Text>
        <Link href="/(auth)/signup">
          <Text style={styles.linkText}>Sign up</Text>
        </Link>

        <Text style={{ color: "#fff", marginTop: 10 }}>
          Want to check products without login
        </Text>
        <Link href="/(tabs)">
          {/* <Link href="/(auth)/location"> */}
          <Text style={styles.linkText}>Go Home</Text>
        </Link>
        <TouchableOpacity onPress={handleVerifyOTP}>
          <Text>By pass login</Text>
        </TouchableOpacity>
      </BlurView>
    </View>
  );
}
