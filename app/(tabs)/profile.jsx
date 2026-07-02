import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons, FontAwesome5, MaterialIcons, FontAwesome } from "@expo/vector-icons";
import { useUserStore, useLanguageStore } from "../../scripts/store";
import { t } from "../../scripts/localization";
import axios from "axios";
import Constants from "expo-constants";

export default function Profile() {
  const { user } = useUserStore();
  const { language, setLanguage } = useLanguageStore();
  const isFocused = useIsFocused();

  const [activeTab, setActiveTab] = useState("profile"); // 'profile', 'health', 'addresses'
  
  // Family Members state
  const [familyMembers, setFamilyMembers] = useState([]);
  
  const [selectedMember, setSelectedMember] = useState(null); // member ID
  const [isFamilyModalVisible, setIsFamilyModalVisible] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberAge, setNewMemberAge] = useState("");
  const [newMemberGender, setNewMemberGender] = useState("Male");
  const [newMemberRelation, setNewMemberRelation] = useState("Spouse");
  const [newMemberMobile, setNewMemberMobile] = useState("");

  // Edit Family Member state
  const [isEditFamilyModalVisible, setIsEditFamilyModalVisible] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [editMemberName, setEditMemberName] = useState("");
  const [editMemberAge, setEditMemberAge] = useState("");
  const [editMemberGender, setEditMemberGender] = useState("Male");
  const [editMemberRelation, setEditMemberRelation] = useState("Spouse");
  const [editMemberMobile, setEditMemberMobile] = useState("");

  // Health Tracker state
  const [activeMetric, setActiveMetric] = useState("glucose"); // 'glucose', 'cholesterol'
  const [glucoseLogs, setGlucoseLogs] = useState([
    { id: 1, memberId: 1, value: 92, date: "May 28, 2026", status: "Normal" },
    { id: 2, memberId: 1, value: 105, date: "May 15, 2026", status: "Pre-diabetic" },
    { id: 3, memberId: 1, value: 95, date: "Apr 28, 2026", status: "Normal" },
    { id: 4, memberId: 2, value: 145, date: "May 25, 2026", status: "High" },
    { id: 5, memberId: 2, value: 138, date: "May 10, 2026", status: "High" },
    { id: 6, memberId: 3, value: 98, date: "May 20, 2026", status: "Normal" },
  ]);
  const [cholesterolLogs, setCholesterolLogs] = useState([
    { id: 1, memberId: 1, value: 185, date: "May 28, 2026", status: "Normal" },
    { id: 2, memberId: 1, value: 198, date: "May 10, 2026", status: "Normal" },
    { id: 3, memberId: 2, value: 240, date: "May 25, 2026", status: "High" },
    { id: 4, memberId: 2, value: 225, date: "May 08, 2026", status: "Borderline" },
    { id: 5, memberId: 3, value: 205, date: "May 20, 2026", status: "Borderline" },
  ]);

  const [isReadingModalVisible, setIsReadingModalVisible] = useState(false);
  const [newReadingValue, setNewReadingValue] = useState("");

  // Address Book state
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [isAddressModalVisible, setIsAddressModalVisible] = useState(false);
  
  // Address form fields
  const [addrFullname, setAddrFullname] = useState("");
  const [addrMobile, setAddrMobile] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrLine2, setAddrLine2] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrPostal, setAddrPostal] = useState("");

  const backendApi = Constants.expoConfig?.extra?.backendIp;

  // Fetch Saved Addresses
  const fetchAddresses = async () => {
    if (!user || !user.user_id) return;
    try {
      setLoadingAddresses(true);
      const response = await axios.get(
        `http://${backendApi}/api/user-address/get-by-user?id=${user.user_id}`
      );
      setAddresses(response.data || []);
    } catch (err) {
      console.log("Error fetching addresses:", err);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const fetchFamilyMembers = async () => {
    if (!user || !user.user_id) return;
    try {
      const response = await axios.get(
        `http://${backendApi}/api/family-profiles/get-by-user?id=${user.user_id}`
      );
      if (response.data && response.data.length > 0) {
        const mapped = response.data.map(p => ({
          id: p.profileId,
          name: p.fullname,
          relation: p.relation,
          age: p.age,
          gender: p.gender,
          mobile: p.mobile
        }));
        setFamilyMembers(mapped);
        setSelectedMember(mapped[0].id);
      } else {
        // If no profiles exist, let's create a default "Self" profile for the user!
        const selfPayload = {
          userId: user.user_id,
          fullname: user.fullname || "User",
          mobile: user.mobileNumber || user.mobile_number || "",
          relation: "Self",
          age: 25,
          gender: "Male"
        };
        const createRes = await axios.post(`http://${backendApi}/api/family-profiles/`, selfPayload);
        if (createRes.status === 201 || createRes.status === 200) {
          const p = createRes.data;
          const mapped = [{
            id: p.profileId,
            name: p.fullname,
            relation: p.relation,
            age: p.age,
            gender: p.gender,
            mobile: p.mobile
          }];
          setFamilyMembers(mapped);
          setSelectedMember(mapped[0].id);
        }
      }
    } catch (err) {
      console.log("Error fetching family members:", err);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchFamilyMembers();
      console.log(user);
      if (activeTab === "addresses") {
        fetchAddresses();
      }
    }
  }, [isFocused, activeTab, backendApi]);

  // Handle Family Member Add
  const handleAddFamilyMember = async () => {
    if (!newMemberName.trim() || !newMemberAge.trim() || !newMemberMobile.trim()) {
      Alert.alert("Invalid Input", "Please fill in all fields.");
      return;
    }
    const payload = {
      userId: user?.user_id || 123497,
      fullname: newMemberName.trim(),
      mobile: newMemberMobile.trim(),
      age: parseInt(newMemberAge),
      gender: newMemberGender,
      relation: newMemberRelation,
    };
    try {
      const response = await axios.post(`http://${backendApi}/api/family-profiles/`, payload);
      if (response.status === 201 || response.status === 200) {
        Alert.alert("Success", "Family profile added successfully.");
        setNewMemberName("");
        setNewMemberAge("");
        setNewMemberMobile("");
        setIsFamilyModalVisible(false);
        fetchFamilyMembers();
      } else {
        Alert.alert("Error", "Failed to add family member.");
      }
    } catch (err) {
      console.log("Error adding family member:", err);
      Alert.alert("Error", "Failed to connect to server.");
    }
  };

  const handleFamilyMemberPress = (member) => {
    const isSelf = member.relation.toLowerCase() === 'self';
    const alertButtons = [
      {
        text: "Edit Details",
        onPress: () => {
          setEditingMemberId(member.id);
          setEditMemberName(member.name);
          setEditMemberMobile(member.mobile);
          setEditMemberAge(String(member.age));
          setEditMemberGender(member.gender);
          setEditMemberRelation(member.relation);
          setIsEditFamilyModalVisible(true);
        }
      }
    ];

    if (!isSelf) {
      alertButtons.push({
        text: "Delete Member",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            "Confirm Deletion",
            `Are you sure you want to remove ${member.name} (${member.relation})?`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => deleteFamilyMember(member.id)
              }
            ]
          );
        }
      });
    }

    alertButtons.push({ text: "Cancel", style: "cancel" });

    Alert.alert(
      member.name,
      `Manage family profile (${member.relation})`,
      alertButtons
    );
  };

  const handleEditFamilyMember = async () => {
    if (!editMemberName.trim() || !editMemberAge.trim() || !editMemberMobile.trim()) {
      Alert.alert("Invalid Input", "Please fill in all fields.");
      return;
    }
    const payload = {
      profileId: editingMemberId,
      userId: user?.user_id,
      fullname: editMemberName.trim(),
      mobile: editMemberMobile.trim(),
      age: parseInt(editMemberAge),
      gender: editMemberGender,
      relation: editMemberRelation,
    };
    try {
      const response = await axios.put(`http://${backendApi}/api/family-profiles/update`, payload);
      if (response.status === 200 || response.status === 204) {
        Alert.alert("Success", "Family profile updated successfully.");
        setIsEditFamilyModalVisible(false);
        fetchFamilyMembers();
      } else {
        Alert.alert("Error", "Failed to update family member.");
      }
    } catch (err) {
      console.log("Error updating family member:", err);
      Alert.alert("Error", "Failed to connect to server.");
    }
  };

  const deleteFamilyMember = async (id) => {
    try {
      const response = await axios.delete(`http://${backendApi}/api/family-profiles/delete?id=${id}`);
      if (response.status === 200 || response.status === 204) {
        Alert.alert("Success", "Family profile removed successfully.");
        fetchFamilyMembers();
      } else {
        Alert.alert("Error", "Failed to delete family member.");
      }
    } catch (err) {
      console.log("Error deleting family member:", err);
      Alert.alert("Error", "Failed to connect to server.");
    }
  };

  // Handle Reading Log Add
  const handleAddReading = () => {
    const val = parseInt(newReadingValue);
    if (isNaN(val) || val <= 0) {
      Alert.alert("Invalid Input", "Please enter a valid numeric value.");
      return;
    }

    let status = "Normal";
    if (activeMetric === "glucose") {
      if (val > 125) status = "High";
      else if (val >= 100) status = "Pre-diabetic";
    } else {
      if (val >= 240) status = "High";
      else if (val >= 200) status = "Borderline";
    }

    const newLog = {
      id: Date.now(),
      memberId: selectedMember,
      value: val,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      status: status,
    };

    if (activeMetric === "glucose") {
      setGlucoseLogs([newLog, ...glucoseLogs]);
    } else {
      setCholesterolLogs([newLog, ...cholesterolLogs]);
    }

    setNewReadingValue("");
    setIsReadingModalVisible(false);
    Alert.alert("Logged", "Health reading recorded successfully.");
  };

  // Handle Address Add
  const handleCreateAddress = async () => {
    if (!addrLine1.trim() || !addrCity.trim() || !addrPostal.trim()) {
      Alert.alert("Invalid Input", "Please fill in all required fields.");
      return;
    }
    const payload = {
      user_id: user?.user_id || 123497,
      address_line1: addrLine1.trim(),
      address_line2: addrLine2.trim(),
      city: addrCity.trim(),
      state: addrState.trim() || "Telangana",
      postal_code: addrPostal.trim(),
      latitude: 19.0,
      longitude: 78.0,
      accuracy: 1.0,
      altitude: 0.0,
    };

    try {
      await axios.post(`http://${backendApi}/api/user-address/`, payload);
      Alert.alert("Success", "Address created successfully.");
      setIsAddressModalVisible(false);
      
      // Reset Form
      setAddrFullname("");
      setAddrMobile("");
      setAddrLine1("");
      setAddrLine2("");
      setAddrCity("");
      setAddrState("");
      setAddrPostal("");

      fetchAddresses();
    } catch (err) {
      console.log("Error creating address:", err);
      Alert.alert("Error", "Could not save address to the database.");
    }
  };

  // Handle Address Delete
  const handleDeleteAddress = async (addressId) => {
    Alert.alert("Delete Address", "Are you sure you want to remove this address?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await axios.delete(`http://${backendApi}/api/user-address/delete?addressId=${addressId}`);
            Alert.alert("Removed", "Address removed successfully.");
            fetchAddresses();
          } catch (err) {
            console.log("Error deleting address:", err);
            Alert.alert("Error", "Could not delete address from the database.");
          }
        },
      },
    ]);
  };

  // Get active logs for the selected family member
  const getActiveLogs = () => {
    const allLogs = activeMetric === "glucose" ? glucoseLogs : cholesterolLogs;
    return allLogs
      .filter((log) => log.memberId === selectedMember)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const currentMember = familyMembers.find((m) => m.id === selectedMember) || familyMembers[0];
  const currentLogs = getActiveLogs();

  // Rendering Helper: Health Tracker chart values
  const renderChart = () => {
    if (currentLogs.length === 0) {
      return (
        <View style={styles.chartEmpty}>
          <FontAwesome5 name="chart-bar" size={32} color="#94a3b8" />
          <Text style={styles.chartEmptyText}>No readings logged yet for this member.</Text>
        </View>
      );
    }

    const sortedLogs = [...currentLogs].reverse(); // oldest to newest
    const maxVal = Math.max(...sortedLogs.map((l) => l.value), activeMetric === "glucose" ? 150 : 250);

    return (
      <View style={styles.chartContainer}>
        <View style={styles.chartYAxis}>
          <Text style={styles.chartYText}>{Math.round(maxVal)}</Text>
          <Text style={styles.chartYText}>{Math.round(maxVal / 2)}</Text>
          <Text style={styles.chartYText}>0</Text>
        </View>
        <View style={styles.chartBarsContainer}>
          <View style={styles.chartGridLine1} />
          <View style={styles.chartGridLine2} />
          {sortedLogs.map((log) => {
            const pct = (log.value / maxVal) * 100;
            const barColor = log.status === "High" ? "#ef4444" : log.status === "Borderline" || log.status === "Pre-diabetic" ? "#f97316" : "#10b981";
            
            return (
              <View key={log.id} style={styles.chartBarWrapper}>
                <View style={styles.chartBarValueContainer}>
                  <Text style={[styles.chartBarValue, { color: barColor }]}>{log.value}</Text>
                </View>
                <View style={styles.chartBarOutline}>
                  <View style={[styles.chartBarInner, { height: `${pct}%`, backgroundColor: barColor }]} />
                </View>
                <Text style={styles.chartBarLabel} numberOfLines={1}>
                  {log.date.split(",")[0]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Dynamic Dashboard Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("personal_dashboard", language)}</Text>
      </View>

      {/* Navigation Segments */}
      <View style={styles.segmentedControl}>
        <TouchableOpacity
          style={[styles.segmentButton, activeTab === "profile" && styles.segmentActive]}
          onPress={() => setActiveTab("profile")}
        >
          <Ionicons name="person-circle" size={18} color={activeTab === "profile" ? "#0ea5e9" : "#64748b"} style={{ marginRight: 6 }} />
          <Text style={[styles.segmentLabel, activeTab === "profile" && styles.segmentLabelActive]}>
            {t("tab_profiles", language)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentButton, activeTab === "health" && styles.segmentActive]}
          onPress={() => setActiveTab("health")}
        >
          <FontAwesome5 name="heartbeat" size={16} color={activeTab === "health" ? "#0ea5e9" : "#64748b"} style={{ marginRight: 6 }} />
          <Text style={[styles.segmentLabel, activeTab === "health" && styles.segmentLabelActive]}>
            {t("tab_analytics", language)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentButton, activeTab === "addresses" && styles.segmentActive]}
          onPress={() => setActiveTab("addresses")}
        >
          <Ionicons name="location" size={18} color={activeTab === "addresses" ? "#0ea5e9" : "#64748b"} style={{ marginRight: 6 }} />
          <Text style={[styles.segmentLabel, activeTab === "addresses" && styles.segmentLabelActive]}>
            {t("tab_addresses", language)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* ==================== TAB 1: PROFILE & FAMILY ==================== */}
        {activeTab === "profile" && (
          <View>
            {/* Primary Profile details */}
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <View style={styles.avatarLarge}>
                  <Text style={styles.avatarLargeText}>
                    {user?.fullname?.split(" ").map(n => n[0]).join("") || "KR"}
                  </Text>
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>{user?.fullname }</Text>
                  <Text style={styles.profileEmail}>{user?.email }</Text>
                  <Text style={styles.profilePhone}>{user?.mobileNumber }</Text>
                </View>
              </View>
            </View>

            {/* Family profiles Section */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t("family_members_title", language)}</Text>
              <TouchableOpacity
                style={styles.textActionButton}
                onPress={() => setIsFamilyModalVisible(true)}
              >
                <Ionicons name="add-circle" size={16} color="#0ea5e9" style={{ marginRight: 4 }} />
                <Text style={styles.textActionButtonLabel}>{t("add_member", language)}</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.familyCarousel}>
              {familyMembers.map((member) => (
                <TouchableOpacity
                  key={member.id}
                  style={styles.familyCard}
                  onPress={() => handleFamilyMemberPress(member)}
                  activeOpacity={0.7}
                >
                  <View style={styles.relationBadge}>
                    <Text style={styles.relationBadgeText}>{member.relation}</Text>
                  </View>
                  <View style={styles.avatarMedium}>
                    <Text style={styles.avatarMediumText}>
                      {member.name ? member.name.split(" ").map(n => n[0]).join("") : "M"}
                    </Text>
                  </View>
                  <Text style={styles.memberName} numberOfLines={1}>{member.name}</Text>
                  <Text style={styles.memberMeta}>
                    {member.age} {t("hours_label", language) === "గంటలు" ? "సం" : "yrs"} • {member.gender}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Language Settings Card */}
            <View style={styles.languageCard}>
              <View style={styles.languageHeader}>
                <Ionicons name="language" size={20} color="#0ea5e9" style={{ marginRight: 8 }} />
                <Text style={styles.languageTitle}>{t("app_language", language)}</Text>
              </View>
              <View style={styles.languageSelectorRow}>
                {[
                  { code: "en", name: "English" },
                  { code: "te", name: "తెలుగు" },
                  { code: "hi", name: "हिंदी" },
                  { code: "ta", name: "தமிழ்" },
                  { code: "kn", name: "ಕನ್ನಡ" }
                ].map((lang) => {
                  const active = language === lang.code;
                  return (
                    <TouchableOpacity
                      key={lang.code}
                      style={[styles.languageOptionBtn, active && styles.languageOptionActive]}
                      onPress={() => setLanguage(lang.code)}
                    >
                      <Text style={[styles.languageOptionText, active && styles.languageOptionTextActive]}>
                        {lang.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* ==================== TAB 2: HEALTH METRICS ANALYTICS ==================== */}
        {activeTab === "health" && (
          <View>
            {/* Member selector */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t("selected_patient", language)}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.memberSelectCarousel}>
              {familyMembers.map((member) => {
                const isSelected = selectedMember === member.id;
                return (
                  <TouchableOpacity
                    key={member.id}
                    style={[styles.memberSelectButton, isSelected && styles.memberSelectButtonActive]}
                    onPress={() => setSelectedMember(member.id)}
                  >
                    <Text style={[styles.memberSelectText, isSelected && styles.memberSelectTextActive]}>
                      {member.name} ({member.relation})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
 
            {/* Metric Selector Toggle */}
            <View style={styles.toggleContainer}>
              <TouchableOpacity
                style={[styles.toggleButton, activeMetric === "glucose" && styles.toggleButtonActive]}
                onPress={() => setActiveMetric("glucose")}
              >
                <FontAwesome5 name="tint" size={14} color={activeMetric === "glucose" ? "#fff" : "#64748b"} style={{ marginRight: 8 }} />
                <Text style={[styles.toggleText, activeMetric === "glucose" && styles.toggleTextActive]}>
                  {t("blood_glucose", language)}
                </Text>
              </TouchableOpacity>
 
              <TouchableOpacity
                style={[styles.toggleButton, activeMetric === "cholesterol" && styles.toggleButtonActive]}
                onPress={() => setActiveMetric("cholesterol")}
              >
                <FontAwesome name="heartbeat" size={14} color={activeMetric === "cholesterol" ? "#fff" : "#64748b"} style={{ marginRight: 8 }} />
                <Text style={[styles.toggleText, activeMetric === "cholesterol" && styles.toggleTextActive]}>
                  {t("total_cholesterol", language)}
                </Text>
              </TouchableOpacity>
            </View>
 
            {/* Dynamic Trend Chart Card */}
            <View style={styles.analyticsCard}>
              <View style={styles.analyticsCardHeader}>
                <Text style={styles.analyticsTitle}>{t("readings_trend", language)}</Text>
                <TouchableOpacity
                  style={styles.logReadingBtn}
                  onPress={() => setIsReadingModalVisible(true)}
                >
                  <Text style={styles.logReadingBtnText}>{t("log_value", language)}</Text>
                </TouchableOpacity>
              </View>
              {renderChart()}
            </View>
 
            {/* Range Guidelines reference */}
            <View style={styles.guidelineCard}>
              <MaterialIcons name="info-outline" size={20} color="#0284c7" style={{ marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.guidelineTitle}>{t("guidelines_title", language)}</Text>
                {activeMetric === "glucose" ? (
                  <Text style={styles.guidelineDesc}>
                    {t("glucose_guide", language)}
                  </Text>
                ) : (
                  <Text style={styles.guidelineDesc}>
                    {t("cholesterol_guide", language)}
                  </Text>
                )}
              </View>
            </View>
 
            {/* Historical logs lists */}
            <Text style={styles.sectionTitle}>{t("logged_history", language)}</Text>
            {currentLogs.length === 0 ? (
              <View style={styles.emptyHistoryCard}>
                <Text style={styles.emptyHistoryText}>{t("no_history", language)}</Text>
              </View>
            ) : (
              currentLogs.map((log) => {
                const isHigh = log.status === "High";
                const isBorderline = log.status === "Borderline" || log.status === "Pre-diabetic";
                
                return (
                  <View key={log.id} style={styles.logItemCard}>
                    <View>
                      <Text style={styles.logDateText}>{log.date}</Text>
                      <Text style={styles.logValueMeta}>
                        Metric: {activeMetric === "glucose" ? t("blood_glucose", language) : t("total_cholesterol", language)}
                      </Text>
                    </View>
                    <View style={styles.logValueRow}>
                      <Text style={styles.logValueText}>
                        {log.value} <Text style={styles.logValueUnit}>mg/dL</Text>
                      </Text>
                      <View
                        style={[
                          styles.statusBadgeSmall,
                          isHigh ? styles.badgeHigh : isBorderline ? styles.badgeBorderline : styles.badgeNormal,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeSmallText,
                            isHigh ? styles.textHigh : isBorderline ? styles.textBorderline : styles.textNormal,
                          ]}
                        >
                          {log.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* ==================== TAB 3: SAVED ADDRESS BOOK ==================== */}
        {activeTab === "addresses" && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>{t("saved_addresses", language)}</Text>
              <TouchableOpacity
                style={styles.textActionButton}
                onPress={() => setIsAddressModalVisible(true)}
              >
                <Ionicons name="add-circle" size={16} color="#0ea5e9" style={{ marginRight: 4 }} />
                <Text style={styles.textActionButtonLabel}>{t("new_address", language)}</Text>
              </TouchableOpacity>
            </View>

            {loadingAddresses ? (
              <ActivityIndicator size="large" color="#0ea5e9" style={{ marginTop: 40 }} />
            ) : addresses.length === 0 ? (
              <View style={styles.emptyAddressContainer}>
                <Ionicons name="map-outline" size={48} color="#cbd5e1" />
                <Text style={styles.emptyAddressTitle}>{t("no_saved_addresses", language)}</Text>
                <Text style={styles.emptyAddressDesc}>
                  {t("no_saved_addresses_desc", language)}
                </Text>
              </View>
            ) : (
              addresses.map((addr) => (
                <View key={addr.address_id} style={styles.addressCard}>
                  <View style={styles.addressCardHeader}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Ionicons name="home-outline" size={16} color="#475569" style={{ marginRight: 6 }} />
                      <Text style={styles.addressName}>{t("address_name", language)} #{addr.address_id}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleDeleteAddress(addr.address_id)}>
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.addressBody}>
                    {addr.address_line1}
                    {addr.address_line2 ? `, ${addr.address_line2}` : ""}
                  </Text>
                  <Text style={styles.addressLocationMeta}>
                    {addr.city}, {addr.state} - {addr.postal_code}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* ==================== FAMILY MEMBER MODAL OVERLAY ==================== */}
      <Modal visible={isFamilyModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("add_family_member", language)}</Text>
              <TouchableOpacity onPress={() => setIsFamilyModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>{t("full_name", language)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. Ramachandra Reddy"
              value={newMemberName}
              onChangeText={setNewMemberName}
            />

            <Text style={styles.inputLabel}>{t("mobile_number", language)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 9701636471"
              keyboardType="phone-pad"
              value={newMemberMobile}
              onChangeText={setNewMemberMobile}
            />

            <Text style={styles.inputLabel}>{t("age_years", language)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 60"
              keyboardType="numeric"
              value={newMemberAge}
              onChangeText={setNewMemberAge}
            />

            <Text style={styles.inputLabel}>{t("gender", language)}</Text>
            <View style={styles.modalSelectRow}>
              {["Male", "Female", "Other"].map((g) => {
                const active = newMemberGender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    style={[styles.selectChoiceButton, active && styles.selectChoiceActive]}
                    onPress={() => setNewMemberGender(g)}
                  >
                    <Text style={[styles.selectChoiceText, active && styles.selectChoiceTextActive]}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>{t("relation", language)}</Text>
            <View style={styles.modalSelectRow}>
              {["Spouse", "Father", "Mother", "Child"].map((r) => {
                const active = newMemberRelation === r;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[styles.selectChoiceButton, active && styles.selectChoiceActive]}
                    onPress={() => setNewMemberRelation(r)}
                  >
                    <Text style={[styles.selectChoiceText, active && styles.selectChoiceTextActive]}>
                      {r}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleAddFamilyMember}>
              <Text style={styles.modalPrimaryBtnText}>{t("save_profile", language)}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ==================== EDIT FAMILY MEMBER MODAL OVERLAY ==================== */}
      <Modal visible={isEditFamilyModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("edit_family_member", language)}</Text>
              <TouchableOpacity onPress={() => setIsEditFamilyModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>{t("full_name", language)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. Ramachandra Reddy"
              value={editMemberName}
              onChangeText={setEditMemberName}
            />

            <Text style={styles.inputLabel}>{t("mobile_number", language)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 9701636471"
              keyboardType="phone-pad"
              value={editMemberMobile}
              onChangeText={setEditMemberMobile}
            />

            <Text style={styles.inputLabel}>{t("age_years", language)}</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 60"
              keyboardType="numeric"
              value={editMemberAge}
              onChangeText={setEditMemberAge}
            />

            <Text style={styles.inputLabel}>{t("gender", language)}</Text>
            <View style={styles.modalSelectRow}>
              {["Male", "Female", "Other"].map((g) => {
                const active = editMemberGender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    style={[styles.selectChoiceButton, active && styles.selectChoiceActive]}
                    onPress={() => setEditMemberGender(g)}
                  >
                    <Text style={[styles.selectChoiceText, active && styles.selectChoiceTextActive]}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>{t("relation", language)}</Text>
            <View style={styles.modalSelectRow}>
              {["Self", "Spouse", "Father", "Mother", "Child"].map((r) => {
                const active = editMemberRelation === r;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[styles.selectChoiceButton, active && styles.selectChoiceActive]}
                    onPress={() => setEditMemberRelation(r)}
                  >
                    <Text style={[styles.selectChoiceText, active && styles.selectChoiceTextActive]}>
                      {r}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleEditFamilyMember}>
              <Text style={styles.modalPrimaryBtnText}>{t("save_profile", language)}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ==================== HEALTH METRIC READING MODAL OVERLAY ==================== */}
      <Modal visible={isReadingModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Log {activeMetric === "glucose" ? "Blood Glucose" : "Total Cholesterol"}
              </Text>
              <TouchableOpacity onPress={() => setIsReadingModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDesc}>
              Logging value for patient: <Text style={{ fontWeight: "700" }}>{currentMember?.name || ""}</Text>
            </Text>

            <Text style={styles.inputLabel}>Measured Reading Value (mg/dL)</Text>
            <TextInput
              style={styles.textInput}
              placeholder={activeMetric === "glucose" ? "e.g. 95" : "e.g. 190"}
              keyboardType="numeric"
              value={newReadingValue}
              onChangeText={setNewReadingValue}
              autoFocus
            />

            <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleAddReading}>
              <Text style={styles.modalPrimaryBtnText}>Log Value</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ==================== SAVED ADDRESS MODAL OVERLAY ==================== */}
      <Modal visible={isAddressModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Saved Address</Text>
              <TouchableOpacity onPress={() => setIsAddressModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Address Line 1 *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Flat 302, Cell Tower Lane"
                value={addrLine1}
                onChangeText={setAddrLine1}
              />

              <Text style={styles.inputLabel}>Address Line 2</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Near Cell Tower, Kamol"
                value={addrLine2}
                onChangeText={setAddrLine2}
              />

              <Text style={styles.inputLabel}>City *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Bhainsa"
                value={addrCity}
                onChangeText={addrCity => setAddrCity(addrCity)}
              />

              <Text style={styles.inputLabel}>State *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Telangana"
                value={addrState}
                onChangeText={setAddrState}
              />

              <Text style={styles.inputLabel}>Postal Code (PIN) *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. 504102"
                keyboardType="numeric"
                value={addrPostal}
                onChangeText={setAddrPostal}
              />
            </ScrollView>

            <TouchableOpacity style={styles.modalPrimaryBtn} onPress={handleCreateAddress}>
              <Text style={styles.modalPrimaryBtnText}>Create Address</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    backgroundColor: "#0ea5e9",
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
  },
  segmentedControl: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  segmentButton: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  segmentActive: {
    borderBottomColor: "#0ea5e9",
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748b",
  },
  segmentLabelActive: {
    color: "#0ea5e9",
    fontWeight: "600",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 24,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#e0f2fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  avatarLargeText: {
    fontSize: 20,
    color: "#0369a1",
    fontWeight: "700",
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
  },
  profileEmail: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 2,
  },
  profilePhone: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
  },
  textActionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f9ff",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  textActionButtonLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0ea5e9",
  },
  familyCarousel: {
    paddingVertical: 4,
  },
  familyCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    alignItems: "center",
    width: 130,
    marginRight: 12,
  },
  relationBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  relationBadgeText: {
    fontSize: 10,
    color: "#475569",
    fontWeight: "600",
  },
  avatarMedium: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#f0fdf4",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 10,
  },
  avatarMediumText: {
    fontSize: 15,
    color: "#16a34a",
    fontWeight: "700",
  },
  memberName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1e293b",
    textAlign: "center",
  },
  memberMeta: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  memberSelectCarousel: {
    paddingVertical: 4,
    marginBottom: 16,
  },
  memberSelectButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 10,
  },
  memberSelectButtonActive: {
    borderColor: "#0ea5e9",
    backgroundColor: "#f0f9ff",
  },
  memberSelectText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#475569",
  },
  memberSelectTextActive: {
    color: "#0ea5e9",
    fontWeight: "600",
  },
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    padding: 4,
    borderRadius: 8,
    marginBottom: 16,
  },
  toggleButton: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 8,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: "#0ea5e9",
  },
  toggleText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  toggleTextActive: {
    color: "#fff",
  },
  analyticsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  analyticsCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  analyticsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
  },
  logReadingBtn: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  logReadingBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "600",
  },
  chartEmpty: {
    height: 150,
    justifyContent: "center",
    alignItems: "center",
  },
  chartEmptyText: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 8,
    textAlign: "center",
  },
  chartContainer: {
    height: 180,
    flexDirection: "row",
  },
  chartYAxis: {
    width: 32,
    height: 140,
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingRight: 8,
    borderRightWidth: 1,
    borderRightColor: "#e2e8f0",
  },
  chartYText: {
    fontSize: 9,
    color: "#94a3b8",
    fontWeight: "500",
  },
  chartBarsContainer: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    height: 140,
    paddingHorizontal: 10,
    position: "relative",
  },
  chartGridLine1: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 45,
    height: 1,
    borderWidth: 0.5,
    borderColor: "#cbd5e1",
    borderStyle: "dashed",
  },
  chartGridLine2: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 90,
    height: 1,
    borderWidth: 0.5,
    borderColor: "#cbd5e1",
    borderStyle: "dashed",
  },
  chartBarWrapper: {
    alignItems: "center",
    width: 48,
  },
  chartBarValueContainer: {
    marginBottom: 4,
  },
  chartBarValue: {
    fontSize: 10,
    fontWeight: "700",
  },
  chartBarOutline: {
    width: 14,
    height: 90,
    backgroundColor: "#f1f5f9",
    borderRadius: 7,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  chartBarInner: {
    width: "100%",
    borderRadius: 7,
  },
  chartBarLabel: {
    fontSize: 9,
    color: "#64748b",
    marginTop: 6,
  },
  guidelineCard: {
    backgroundColor: "#f0f9ff",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#bae6fd",
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  guidelineTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0369a1",
  },
  guidelineDesc: {
    fontSize: 11,
    color: "#0284c7",
    marginTop: 2,
    lineHeight: 15,
  },
  emptyHistoryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 24,
    alignItems: "center",
    marginBottom: 16,
  },
  emptyHistoryText: {
    fontSize: 12,
    color: "#64748b",
  },
  logItemCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  logDateText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1e293b",
  },
  logValueMeta: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  logValueRow: {
    alignItems: "flex-end",
  },
  logValueText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1e293b",
  },
  logValueUnit: {
    fontSize: 11,
    fontWeight: "500",
    color: "#64748b",
  },
  statusBadgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  statusBadgeSmallText: {
    fontSize: 9,
    fontWeight: "700",
  },
  badgeNormal: {
    backgroundColor: "#f0fdf4",
  },
  badgeBorderline: {
    backgroundColor: "#fff7ed",
  },
  badgeHigh: {
    backgroundColor: "#fdf2f8",
  },
  textNormal: {
    color: "#16a34a",
  },
  textBorderline: {
    color: "#ea580c",
  },
  textHigh: {
    color: "#e11d48",
  },
  emptyAddressContainer: {
    alignItems: "center",
    padding: 40,
    marginTop: 20,
  },
  emptyAddressTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#475569",
    marginTop: 12,
  },
  emptyAddressDesc: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  addressCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 12,
  },
  addressCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  addressName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
  },
  addressPhone: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 4,
  },
  addressBody: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 18,
  },
  addressLocationMeta: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
  },
  modalDesc: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 6,
    marginTop: 12,
  },
  textInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#1e293b",
  },
  modalSelectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  selectChoiceButton: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "transparent",
  },
  selectChoiceActive: {
    borderColor: "#0ea5e9",
    backgroundColor: "#f0f9ff",
  },
  selectChoiceText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
  },
  selectChoiceTextActive: {
    color: "#0ea5e9",
    fontWeight: "700",
  },
  modalPrimaryBtn: {
    backgroundColor: "#0ea5e9",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 24,
  },
  modalPrimaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  languageCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginTop: 20,
    marginBottom: 20,
  },
  languageHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  languageTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
  },
  languageSelectorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  languageOptionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#f8fafc",
  },
  languageOptionActive: {
    borderColor: "#0ea5e9",
    backgroundColor: "#e0f2fe",
  },
  languageOptionText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
  },
  languageOptionTextActive: {
    color: "#0369a1",
    fontWeight: "700",
  },
});
