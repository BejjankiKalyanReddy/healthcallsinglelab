import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useState, useEffect } from "react";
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
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loginMethod, setLoginMethod] = useState("OTP"); // OTP or PASSWORD
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState("");
  const [otp, setOtp] = useState("");
  const router = useRouter();

  useEffect(() => {
    const fetchLoginMethod = async () => {
      try {
        const response = await axios.get(`http://${backendApi}/api/config/get/patient_login_method`);
        if (response.status === 200 && response.data) {
          setLoginMethod(response.data);
        }
      } catch (err) {
        console.log("Error loading patient login method configuration inside signup:", err.message);
      }
    };
    if (backendApi) {
      fetchLoginMethod();
    }
  }, [backendApi]);

  const handleSignup = async () => {
    setMessage("");
    setOtpSent(false);

    if (!fullname.trim()) {
      setMessage("Full name is required");
      return;
    }
    if (mobileNumber.trim().length < 10) {
      setMessage("Enter a valid mobile number");
      return;
    }
    if (!email.trim()) {
      setMessage("Email is required");
      return;
    }

    if (loginMethod === "PASSWORD") {
      if (!password.trim()) {
        setMessage("Password is required");
        return;
      }
      if (password !== confirmPassword) {
        setMessage("Passwords do not match");
        return;
      }

      try {
        const user = {
          fullname,
          mobile_number: mobileNumber.trim(),
          email: email.trim(),
          password,
        };

        const res = await axios.post(
          `http://${backendApi}/api/user/signup-password`,
          user
        );
        if (res.status === 201 || res.status === 200) {
          alert("Sign up successful! Please log in to continue.");
          router.replace("/(auth)/login");
        }
      } catch (err) {
        if (err.response && err.response.status === 409) {
          setMessage(err.response.data);
        } else {
          setMessage("Error! please try again");
          console.log(err);
        }
      }
    } else {
      // OTP-based signup flow
      try {
        const user = {
          fullname,
          mobile_number: mobileNumber.trim(),
          email: email.trim(),
        };

        const res = await axios.post(
          `http://${backendApi}/api/user/signup-request`,
          user
        );
        console.log(res.data);
        setOtpSent(true);
      } catch (err) {
        if (err.response && err.response.status === 409) {
          setMessage(err.response.data);
        } else {
          setMessage("Error! please try again");
          console.log(err);
          setFullname("");
          setMobileNumber("");
          setEmail("");
        }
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
        router.replace("/(auth)/login");
      } else {
        setMessage("Invalid OTP. Please try again.");
      }
    } catch (err) {
      if (err.response && err.response.status === 400) {
        setMessage("Invalid OTP. Please try again.");
        setOtp("");
      } else {
        console.log(err);
        setMessage("Error! please try again");
        setOtpSent(false);
        setFullname("");
        setEmail("");
        setMobileNumber("");
      }
    }
  };

  return (
    <View style={styles.container}>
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
          keyboardType="phone-pad"
        />
        <TextInput
          placeholder="Email"
          placeholderTextColor="#ccc"
          value={email}
          onChangeText={setEmail}
          style={styles.textInput}
          keyboardType="email-address"
        />
        {loginMethod === "PASSWORD" && (
          <>
            <TextInput
              placeholder="Password"
              placeholderTextColor="#ccc"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={styles.textInput}
            />
            <TextInput
              placeholder="Confirm Password"
              placeholderTextColor="#ccc"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.textInput}
            />
          </>
        )}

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

      {/* OTP Screen (Only used if loginMethod is OTP) */}
      {otpSent && loginMethod === "OTP" && (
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
              keyboardType="number-pad"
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
