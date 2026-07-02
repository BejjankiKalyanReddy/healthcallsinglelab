import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useState } from "react";
import { Link, useRouter } from "expo-router";
import { styles } from "../../styles/auth.style";
import { BlurView } from "expo-blur";
import AuthBanner from "../../components/AuthBanner";
import axios from "axios";
import Constants from "expo-constants";

export default function Signup() {
  const backendApi = Constants.expoConfig?.extra?.backendIp;

  const [fullname, setFullname] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState("");
  const [otp, setOtp] = useState("");
  const router = useRouter();

  const handleSignup = async () => {
    setMessage("");
    setOtpSent(false);

    try {
      const user = {
        fullname,
        mobile_number: mobileNumber,
        email,
      };

      // Simulate OTP sending
      const res = await axios.post(
        `http://${backendApi}/api/user/signup-request`,
        user,
      );

      setOtpSent(true);
    } catch (err) {
      if (err.response.status === 409) {
        setMessage(err.response.data);
      } else {
        setMessage("Error! please try again");
        console.log(err);
        setFullname("");
        setMobileNumber("");
        setEmail("");
      }
    }
  };

  const handleVerifyOtp = async () => {
    try {
      const res = await axios.post(
        `http://${backendApi}/api/user/verify-signup?phone=${mobileNumber}&otp=${otp}`,
      );
      console.log("red" + res.data);
      if (res.data === "User created successfully") {
        alert(
          "OTP verified successfully! You are now signed up. Login to continue.",
        );
        // Navigate to the next screen or perform any other action
        router.replace("/(auth)/login");
      } else {
        setMessage("Invalid OTP. Please try again.");
      }
    } catch (err) {
      if (err.response.status === 400) {
        setMessage("Invalid OTP. Please try again.");
        setOtp("");
      } else {
        console.log(err);
        setMessage("Error! please try again");
        otpSent(false);
        setFullname("");
        setEmail("");
        setMobileNumber("");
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
      {/* Frosted Signup Card */}
      <BlurView intensity={70} tint="light" style={styles.frostCard}>
        <Text style={styles.pageTitle}>Sign Up</Text>
        {message && <Text style={styles.warnMessage}>{message}</Text>}

        <TextInput
          placeholder="Full Name"
          placeholderTextColor="#ccc"
          value={fullname}
          onChangeText={setFullname}
          style={styles.textInput}
        />
        <TextInput
          placeholder="Mobile No"
          placeholderTextColor="#ccc"
          value={mobileNumber}
          onChangeText={setMobileNumber}
          style={styles.textInput}
        />
        <TextInput
          placeholder="Email"
          placeholderTextColor="#ccc"
          value={email}
          onChangeText={setEmail}
          style={styles.textInput}
        />

        <TouchableOpacity onPress={handleSignup} style={styles.signupbutton}>
          <Text style={styles.buttontext}>SIGN UP</Text>
        </TouchableOpacity>

        <Text style={{ color: "#fff", marginTop: 10 }}>
          Already have an account?
        </Text>
        <Link href="/(auth)/login">
          <Text style={styles.linkText}>Login</Text>
        </Link>
      </BlurView>

      {/* OTP Screen */}
      {otpSent && (
        <View style={styles.hoverScreenOtp}>
          <BlurView intensity={70} tint="light" style={styles.frostCard}>
            <Text style={styles.pageTitle}>Enter OTP</Text>
            <Text style={styles.warnMessage}>{message}</Text>
            <Text style={{ color: "#fff", marginBottom: 10 }}>
              An OTP has been sent to your mobile number
            </Text>
            <TextInput
              placeholder="Enter OTP"
              placeholderTextColor="#ccc"
              value={otp}
              onChangeText={setOtp}
              style={styles.textInput}
            />
            <TouchableOpacity
              onPress={handleVerifyOtp}
              style={styles.signupbutton}
            >
              <Text style={styles.buttontext}>Verify</Text>
            </TouchableOpacity>
          </BlurView>
        </View>
      )}
    </View>
  );
}
