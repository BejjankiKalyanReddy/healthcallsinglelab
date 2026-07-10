import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform, Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { useCartStore, useLocationStore, useUserStore, useEditLocationStore, useLabIdStore, useLanguageStore } from '../../scripts/store';
import { t } from '../../scripts/localization';
import axios from 'axios';
import Constants from 'expo-constants';

export default function Checkout() {
  const { cartItems, setSelectedAddress, collectionType, setSelectedProfile } = useCartStore();
  const { locations, setLocations } = useLocationStore();
  const { user } = useUserStore();
  const { setEditId } = useEditLocationStore();
  const { language } = useLanguageStore();
  const [selectedAddrId, setSelectedAddrId] = useState(locations.length > 0 ? locations[0].address_id : null);
  const [profiles, setProfiles] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState(null);

  const backendApi = Constants.expoConfig?.extra?.backendIp;
  const { labId } = useLabIdStore();
  const effectiveLabId = labId || cartItems[0]?.labId || cartItems[0]?.lab_id;

  const [labContact, setLabContact] = useState("+91 98765 43210");
  const [labName, setLabName] = useState("Associated Diagnostics Lab");

  useEffect(() => {
    const fetchLab = async () => {
      try {
        const response = await axios.get(`http://${backendApi}/api/lab/labbyid?id=${effectiveLabId}`);
        if (response.data) {
          if (response.data.labContactNumber) setLabContact(response.data.labContactNumber);
          if (response.data.labName) setLabName(response.data.labName);
        }
      } catch (e) {
        console.log("Error loading lab details for contact:", e);
      }
    };
    if (backendApi && effectiveLabId) {
      fetchLab();
    }
  }, [backendApi, effectiveLabId]);

  const handleSupportCall = () => {
    const cleanNum = labContact.replace(/[^0-9]/g, "");
    Linking.openURL(`tel:${cleanNum}`).catch(() => Alert.alert("Error", "Call is not supported on this device."));
  };

  const handleSupportWhatsApp = () => {
    const cleanNum = labContact.replace(/[^0-9]/g, "");
    const formattedNum = cleanNum.startsWith("91") ? cleanNum : "91" + cleanNum;
    Linking.openURL(`https://wa.me/${formattedNum}?text=Hello%20${encodeURIComponent(labName)},%20I%20need%20help%20with%20my%20booking.`).catch(() => {
      Alert.alert("Error", "WhatsApp is not installed.");
    });
  };

  useEffect(() => {
    const fetchLocations = async () => {
      if (!user || !user.user_id) return;
      try {
        const response = await axios.get(`http://${backendApi}/api/user-address/get-by-user?id=${user.user_id}`);
        setLocations(response.data);
      } catch (err) {
        console.log("Error fetching addresses in checkout:", err);
      }
    };
    const fetchProfiles = async () => {
      if (!user || !user.user_id) return;
      try {
        const response = await axios.get(`http://${backendApi}/api/family-profiles/get-by-user?id=${user.user_id}`);
        const apiProfiles = response.data || [];
        
        const selfProfile = {
          profileId: 'self',
          fullname: user.fullname || 'Me',
          mobile: user.mobileNumber || user.mobile_number || '',
          relation: 'Self',
          age: 25,
          gender: 'Male'
        };
        
        const hasSelfInApi = apiProfiles.some(p => p.relation.toLowerCase() === 'self');
        const combined = hasSelfInApi ? apiProfiles : [selfProfile, ...apiProfiles];
        
        setProfiles(combined);
      } catch (err) {
        console.log("Error fetching family profiles in checkout:", err);
        setProfiles([{
          profileId: 'self',
          fullname: user.fullname || 'Me',
          mobile: user.mobileNumber || user.mobile_number || '',
          relation: 'Self',
          age: 25,
          gender: 'Male'
        }]);
      }
    };
    fetchLocations();
    fetchProfiles();
  }, [user, backendApi]);

  useEffect(() => {
    if (locations.length > 0 && !selectedAddrId) {
      setSelectedAddrId(locations[0].address_id);
    }
  }, [locations, selectedAddrId]);

  const calculateTotal = () => {
    let total = 0;
    cartItems.forEach(item => total += (item.testDiscountedPrice || 0));
    return total;
  };

  const total = calculateTotal();

  const handleProceed = () => {
    if (!selectedProfileId) {
      Alert.alert(t("selected_patient", language) === "Selected Patient" ? "Patient Required" : t("selected_patient", language), t("fasting_req", language) === "ఉపవాసం అవసరం" ? "దయచేసి కొనసాగడానికి రోగి ప్రొఫైల్‌ను ఎంచుకోండి." : "Please select a patient profile to proceed.");
      return;
    }
    if (!selectedAddrId) {
      Alert.alert(t("fasting_req", language) === "ఉపవాసం అవసరం" ? "చిరునామా అవసరం" : "Address Required", t("fasting_req", language) === "ఉపవాసం అవసరం" ? "దయచేసి కొనసాగడానికి చిరునామాను ఎంచుకోండి." : "Please select an address to proceed.");
      return;
    }
    const profile = profiles.find(p => p.profileId === selectedProfileId);
    const addr = locations.find(a => a.address_id === selectedAddrId);
    
    if (!profile) {
      Alert.alert("Patient Profile Required", "The selected patient profile could not be found.");
      return;
    }
    if (!addr) {
      Alert.alert("Address Required", "The selected address could not be found.");
      return;
    }

    setSelectedProfile(profile);
    setSelectedAddress({
      name: profile.fullname,
      details: `${addr.address_line1}, ${addr.address_line2 ? addr.address_line2 + ',' : ''} ${addr.city}, ${addr.postal_code}`,
      mobile: profile.mobile || user.mobileNumber || user.mobile_number || ""
    });
    router.push('/Payment');
  };

  const isHomePickup = collectionType === 'home';
  const addressHeaderTitle = isHomePickup 
    ? (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పికప్ చిరునామాను ఎంచుకోండి" : "Select Pickup Address")
    : (t("fasting_req", language) === "ఉపవాసం అవసరం" ? "బిల్లింగ్ చిరునామాను ఎంచుకోండి" : "Select Billing Address");

  const renderCheckoutStepper = (activeStep) => {
    const steps = [
      { number: 1, title: 'Cart' },
      { number: 2, title: 'Details' },
      { number: 3, title: 'Payment' }
    ];
    return (
      <View style={stepperStyles.stepperContainer}>
        {steps.map((step, idx) => {
          const isDone = step.number < activeStep;
          const isActive = step.number === activeStep;
          const isLast = idx === steps.length - 1;
          return (
            <React.Fragment key={step.number}>
              <View style={stepperStyles.stepWrapper}>
                <View style={[
                  stepperStyles.circle,
                  isDone && stepperStyles.circleDone,
                  isActive && stepperStyles.circleActive
                ]}>
                  {isDone ? (
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  ) : (
                    <Text style={[
                      stepperStyles.circleText,
                      isActive && stepperStyles.circleTextActive
                    ]}>{step.number}</Text>
                  )}
                </View>
                <Text style={[
                  stepperStyles.stepTitle,
                  isActive && stepperStyles.stepTitleActive,
                  isDone && stepperStyles.stepTitleDone
                ]}>{step.title}</Text>
              </View>
              {!isLast && (
                <View style={[
                  stepperStyles.line,
                  isDone && stepperStyles.lineDone
                ]} />
              )}
            </React.Fragment>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/SlotSelection')} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("checkout", language) === "Proceed to Checkout" ? "Checkout" : t("checkout", language)}</Text>
      </View>

      {renderCheckoutStepper(2)}

      <ScrollView contentContainerStyle={styles.content}>
        {/* Patient/Family Profile Selection */}
        <View style={{ marginBottom: 24 }}>
          <View style={styles.addressHeader}>
            <Text style={styles.addressTitle}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "ఈ పరీక్ష ఎవరి కోసం?" : "Who is this test for?"}</Text>
            <TouchableOpacity 
              onPress={() => {
                router.push({ pathname: '/(tabs)/profile' });
              }}
            >
              <Text style={styles.addNewText}>{t("add_member", language)}</Text>
            </TouchableOpacity>
          </View>

          {profiles.length === 0 ? (
            <Text style={{ textAlign: 'center', marginVertical: 10, color: '#64748b' }}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "కుటుంబ ప్రొఫైల్‌లు ఏవీ కనుగొనబడలేదు. దయచేసి ప్రొఫైల్ ట్యాబ్‌లో ఒకదాన్ని జోడించండి." : "No family profiles found. Please add one in Profile tab."}</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
              {profiles.map((prof) => {
                const isSelected = selectedProfileId === prof.profileId;
                return (
                  <TouchableOpacity
                    key={prof.profileId}
                    onPress={() => setSelectedProfileId(prof.profileId)}
                    style={[
                      styles.profileChoiceCard,
                      isSelected && styles.profileChoiceCardSelected
                    ]}
                    activeOpacity={0.7}
                  >
                    <View style={styles.profileBadge}>
                      <Text style={styles.profileBadgeText}>{prof.relation}</Text>
                    </View>
                    <Text style={styles.profileNameText} numberOfLines={1}>{prof.fullname}</Text>
                    <Text style={styles.profileMetaText}>{prof.age} yrs • {prof.gender}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        <View style={styles.addressHeader}>
          <Text style={styles.addressTitle}>{addressHeaderTitle}</Text>
          <TouchableOpacity 
            onPress={() => {
              setEditId(null);
              router.push({ pathname: '/(auth)/location', params: { returnTo: '/Checkout' } });
            }}
          >
            <Text style={styles.addNewText}>{t("new_address", language) === "New Address" ? "Add New" : t("new_address", language)}</Text>
          </TouchableOpacity>
        </View>

        {locations.length === 0 ? (
          <Text style={{ textAlign: 'center', marginTop: 20, color: '#64748b' }}>{t("no_saved_addresses_desc", language)}</Text>
        ) : (
          locations.map((addr) => {
            const isSelected = selectedAddrId === addr.address_id;
            return (
              <View 
                key={addr.address_id}
                style={[styles.addressCard, isSelected && styles.addressCardSelected]}
              >
                <TouchableOpacity 
                  style={styles.addressCardTouchable}
                  onPress={() => setSelectedAddrId(addr.address_id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.radioContainer}>
                    <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                  </View>
                  <View style={styles.addressDetails}>
                    <Text style={styles.addressName}>{t("address_name", language)} #{addr.address_id}</Text>
                    <Text style={styles.addressText}>
                      {addr.address_line1}, {addr.address_line2 ? addr.address_line2 + ', ' : ''}
                      {addr.city}, {addr.state} {addr.postal_code}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.editButton} 
                  onPress={() => {
                    setEditId(addr.address_id);
                    router.push({ pathname: '/(auth)/location', params: { returnTo: '/Checkout' } });
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="create-outline" size={22} color="#0ea5e9" />
                </TouchableOpacity>
              </View>
            );
          })
        )}

        {/* Support Section */}
        <View style={styles.supportCard}>
          <Text style={styles.supportText}>Need help with booking?</Text>
          <View style={styles.supportButtons}>
            <TouchableOpacity style={styles.supportIconBtn} onPress={handleSupportCall}>
              <Ionicons name="call" size={16} color="#0ea5e9" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.supportIconBtn, { borderColor: '#22c55e' }]} onPress={handleSupportWhatsApp}>
              <FontAwesome name="whatsapp" size={18} color="#22c55e" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomLeft}>
          <Ionicons name="cart" size={28} color="#fff" />
          <View style={{ marginLeft: 8 }}>
            <Text style={styles.bottomItemCount}>{cartItems.length} {t("fasting_req", language) === "ఉపవాసం అవసరం" ? "పరీక్షలు" : "items"}</Text>
            <Text style={styles.bottomTotal}>₹{total}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.proceedBtn} onPress={handleProceed}>
          <Text style={styles.proceedText}>{t("checkout", language) === "Proceed to Checkout" ? "Proceed" : t("checkout", language)}</Text>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    backgroundColor: '#0ea5e9',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 15,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '500',
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  addressTitle: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  addNewText: {
    color: '#0ea5e9',
    fontSize: 15,
    fontWeight: '500',
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingVertical: 12,
  },
  addressCardSelected: {
    // No background change based on design, just radio button updates
  },
  addressCardTouchable: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  radioContainer: {
    marginTop: 2,
    marginRight: 12,
  },
  editButton: {
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#94a3b8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#0ea5e9',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0ea5e9',
  },
  addressDetails: {
    flex: 1,
  },
  addressType: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  addressName: {
    fontSize: 15,
    color: '#333',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 6,
  },
  addressMobile: {
    fontSize: 13,
    color: '#333',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0ea5e9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomItemCount: {
    color: '#fff',
    fontSize: 12,
  },
  bottomTotal: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  proceedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  proceedText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
    marginRight: 4,
  },
  profileChoiceCard: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    width: 140,
    alignItems: 'center',
  },
  profileChoiceCardSelected: {
    borderColor: '#0ea5e9',
    backgroundColor: '#f0f9ff',
  },
  profileBadge: {
    backgroundColor: '#e0f2fe',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  profileBadgeText: {
    fontSize: 11,
    color: '#0ea5e9',
    fontWeight: '600',
  },
  profileNameText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 2,
  },
  profileMetaText: {
    fontSize: 11,
    color: '#64748b',
  },
  supportCard: {
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#bae6fd',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  supportText: {
    fontSize: 13,
    color: '#0369a1',
    fontWeight: '600',
  },
  supportButtons: {
    flexDirection: 'row',
  },
  supportIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#0ea5e9',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginLeft: 10,
  },
});

const stepperStyles = StyleSheet.create({
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  stepWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  circleActive: {
    borderColor: '#0ea5e9',
    backgroundColor: '#0ea5e9',
  },
  circleDone: {
    borderColor: '#10b981',
    backgroundColor: '#10b981',
  },
  circleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  circleTextActive: {
    color: '#fff',
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  stepTitleActive: {
    color: '#0ea5e9',
  },
  stepTitleDone: {
    color: '#10b981',
  },
  line: {
    height: 2,
    width: 40,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 8,
  },
  lineDone: {
    backgroundColor: '#10b981',
  },
});
