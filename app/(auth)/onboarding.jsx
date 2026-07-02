import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
} from "react-native";
import { useRouter } from "expo-router";
import { useDefaultLocPincodeStore } from "../../scripts/store";

const { width } = Dimensions.get("window");

const slides = [
  {
    id: 1,
    image: require("../../assets/images/onboarding_booking.png"),
    title: "Book Diagnostic Tests",
    description:
      "Choose from a comprehensive directory of health packages, blood tests, and screenings from certified clinical laboratories near you.",
  },
  {
    id: 2,
    image: require("../../assets/images/onboarding_collection.png"),
    title: "Home Sample Collection",
    description:
      "A professional, certified phlebotomist will visit your home or office at your selected time slot to safely collect your samples.",
  },
  {
    id: 3,
    image: require("../../assets/images/onboarding_reports.png"),
    title: "Secure Digital Reports",
    description:
      "Track sample progress in real-time, monitor technician transit, and download secure medical test results directly on your phone.",
  },
];

export default function Onboarding() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { completeOnboarding } = useDefaultLocPincodeStore();
  const router = useRouter();

  const handleFinish = () => {
    completeOnboarding();
    // Redirect to language flow
    router.replace("/(auth)/language");
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Skip button */}
      <View style={styles.header}>
        {currentIndex < slides.length - 1 ? (
          <TouchableOpacity onPress={handleSkip}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.emptyHeader} />
        )}
      </View>

      {/* Main Slide Content */}
      <View style={styles.slideContainer}>
        <Image
          source={slides[currentIndex].image}
          style={styles.image}
          resizeMode="contain"
        />
        <Text style={styles.title}>{slides[currentIndex].title}</Text>
        <Text style={styles.description}>
          {slides[currentIndex].description}
        </Text>
      </View>

      {/* Slide Dots and Control Buttons */}
      <View style={styles.footer}>
        <View style={styles.dotContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                currentIndex === index ? styles.activeDot : styles.inactiveDot,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={handleNext}
          style={[
            styles.button,
            currentIndex === slides.length - 1 ? styles.startBtn : styles.nextBtn,
          ]}
        >
          <Text style={styles.buttonText}>
            {currentIndex === slides.length - 1 ? "GET STARTED" : "NEXT"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    height: 50,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingHorizontal: 25,
  },
  emptyHeader: {
    height: 20,
  },
  skipText: {
    fontSize: 16,
    color: "#64748b",
    fontWeight: "500",
  },
  slideContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  image: {
    width: width * 0.8,
    height: width * 0.8,
    marginBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#0f172a",
    textAlign: "center",
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: "#475569",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  footer: {
    paddingBottom: 50,
    paddingHorizontal: 25,
    alignItems: "center",
  },
  dotContainer: {
    flexDirection: "row",
    marginBottom: 35,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 5,
  },
  activeDot: {
    width: 24,
    backgroundColor: "#0ea5e9", // Sky-blue active indicator
  },
  inactiveDot: {
    width: 8,
    backgroundColor: "#cbd5e1",
  },
  button: {
    width: "100%",
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#0ea5e9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  nextBtn: {
    backgroundColor: "#0ea5e9",
  },
  startBtn: {
    backgroundColor: "#0284c7",
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 1,
  },
});
