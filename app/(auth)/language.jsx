import { View, Text, TouchableOpacity, StyleSheet, Dimensions, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AuthBanner from "../../components/AuthBanner";
import { useRouter } from "expo-router";
import { useLanguageStore } from "../../scripts/store";
import { useState } from "react";
import { BlurView } from "expo-blur";

export default function LanguageScreen() {
  const router = useRouter();
  const { language: currentLang, setLanguage } = useLanguageStore();
  const [selectedLang, setSelectedLang] = useState(currentLang || "en");

  const languages = [
    { code: "en", label: "English", sublabel: "English" },
    { code: "te", label: "తెలుగు", sublabel: "Telugu" },
    { code: "hi", label: "हिंदी", sublabel: "Hindi" },
    { code: "ta", label: "தமிழ்", sublabel: "Tamil" },
    { code: "kn", label: "ಕನ್ನಡ", sublabel: "Kannada" },
  ];

  const handleConfirm = () => {
    setLanguage(selectedLang);
    router.replace("/(auth)/location");
  };

  const getButtonText = () => {
    switch (selectedLang) {
      case "te":
        return "స్థిరపరచండి & కొనసాగించండి";
      case "hi":
        return "पुष्टि करें और आगे बढ़ें";
      case "ta":
        return "உறுதிசெய்து தொடரவும்";
      case "kn":
        return "ದೃಢೀಕರಿಸಿ ಮತ್ತು ಮುಂದುವರಿಯಿರಿ";
      default:
        return "Confirm & Proceed";
    }
  };

  const getTitleText = () => {
    switch (selectedLang) {
      case "te":
        return "యాప్ భాషను ఎంచుకోండి";
      case "hi":
        return "ऐप की भाषा चुनें";
      case "ta":
        return "செயலி மொழியைத் தேர்ந்தெடுக்கவும்";
      case "kn":
        return "ಅಪ್ಲಿಕೇಶನ್ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ";
      default:
        return "Select App Language";
    }
  };

  const getSubtitleText = () => {
    switch (selectedLang) {
      case "te":
        return "భాషా ప్రాధాన్యతను ఎప్పుడైనా సెట్టింగులలో మార్చుకోవచ్చు.";
      case "hi":
        return "भाषा वरीयता को किसी भी समय सेटिंग्स में बदला जा सकता है।";
      case "ta":
        return "மொழி விருப்பத்தை எப்போது வேண்டுமானாலும் அமைப்புகளில் மாற்றிக்கொள்ளலாம்.";
      case "kn":
        return "ಭಾಷಾ ಆದ್ಯತೆಯನ್ನು ಯಾವುದೇ ಸಮಯದಲ್ಲಿ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಬದಲಾಯಿಸಬಹುದು.";
      default:
        return "You can change your language preference at any time in Settings.";
    }
  };

  return (
    <ScrollView
      contentContainerStyle={localStyles.scrollContainer}
      showsVerticalScrollIndicator={false}
      style={{ flex: 1, backgroundColor: "#030712" }}
    >
      <View style={localStyles.container}>
        <AuthBanner />

        <BlurView intensity={75} tint="light" style={localStyles.frostCard}>
          <Text style={localStyles.pageTitle}>{getTitleText()}</Text>
          <Text style={localStyles.subtitle}>{getSubtitleText()}</Text>

          <View style={localStyles.langList}>
            {languages.map((lang, index) => {
              const isSelected = selectedLang === lang.code;
              const isFullWidth = index === languages.length - 1 && languages.length % 2 !== 0;
              return (
                <TouchableOpacity
                  key={lang.code}
                  onPress={() => setSelectedLang(lang.code)}
                  style={[
                    localStyles.langItem,
                    isSelected && localStyles.langItemActive,
                    isFullWidth && localStyles.langItemFullWidth,
                  ]}
                  activeOpacity={0.8}
                >
                  {isSelected ? (
                    <Ionicons name="checkmark-circle" size={18} color="#0ea5e9" style={localStyles.checkIcon} />
                  ) : (
                    <View style={localStyles.checkboxOutline} />
                  )}
                  <View style={isFullWidth ? { alignItems: "center" } : null}>
                    <Text style={[localStyles.langLabel, isSelected && localStyles.langLabelActive]}>
                      {lang.label}
                    </Text>
                    <Text style={localStyles.langSublabel}>{lang.sublabel}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={handleConfirm}
            style={localStyles.primaryButton}
            activeOpacity={0.8}
          >
            <Text style={localStyles.primaryButtonText}>{getButtonText()}</Text>
            <Ionicons name="arrow-forward" size={18} color="white" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </BlurView>
      </View>
    </ScrollView>
  );
}

const { width } = Dimensions.get("window");

const localStyles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    paddingVertical: 40,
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
  pageTitle: {
    fontSize: 22,
    color: "#ffffff",
    textAlign: "center",
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  langList: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 10,
  },
  langItem: {
    width: "48%",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 12,
    marginBottom: 12,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    position: "relative",
  },
  langItemActive: {
    borderColor: "#0ea5e9",
    backgroundColor: "rgba(14, 165, 233, 0.1)",
  },
  langItemFullWidth: {
    width: "100%",
  },
  langLabel: {
    fontSize: 15,
    color: "#e2e8f0",
    fontWeight: "700",
    textAlign: "center",
    marginTop: 6,
  },
  langLabelActive: {
    color: "#0ea5e9",
  },
  langSublabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
    textAlign: "center",
  },
  checkIcon: {
    position: "absolute",
    top: 10,
    right: 12,
  },
  checkboxOutline: {
    position: "absolute",
    top: 10,
    right: 12,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  primaryButton: {
    backgroundColor: "#0ea5e9",
    borderRadius: 14,
    paddingVertical: 15,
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
});
