import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform, ActivityIndicator, Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { Ionicons, FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { useCartStore, useUserStore, useLabIdStore } from '../../scripts/store';
import axios from 'axios';
import Constants from 'expo-constants';

export default function Payment() {
  const { cartItems, collectionType, selectedSlot, selectedAddress, clearCart, selectedLab, selectedProfile, prescriptionUrl } = useCartStore();
  const { user } = useUserStore();
  const { labId } = useLabIdStore();
  
  const [loading, setLoading] = useState(false);
  const backendApi = Constants.expoConfig?.extra?.backendIp;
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
    Linking.openURL(`tel:${cleanNum}`).catch(() => alert("Call is not supported on this device."));
  };

  const handleSupportWhatsApp = () => {
    const cleanNum = labContact.replace(/[^0-9]/g, "");
    const formattedNum = cleanNum.startsWith("91") ? cleanNum : "91" + cleanNum;
    Linking.openURL(`https://wa.me/${formattedNum}?text=Hello%20${encodeURIComponent(labName)},%20I%20need%20help%20with%20my%20booking.`).catch(() => {
      alert("WhatsApp is not installed.");
    });
  };

  const calculateTotal = () => {
    let total = 0;
    cartItems.forEach(item => total += (item.testDiscountedPrice || 0));
    return total;
  };

  const calculateMRP = () => {
    let total = 0;
    cartItems.forEach(item => total += (item.testOriginalPrice || 0));
    return total;
  };

  const total = calculateTotal();
  const mrp = calculateMRP();
  const discount = mrp - total;

  const handleCompleteOrder = async () => {
    if (!user || !user.user_id) {
      Alert.alert('Session Error', 'Please log in to complete your order.');
      return;
    }

    try {
      setLoading(true);

      // Map cart items to order items structure
      const items = cartItems.map((item) => ({
        testId: item.testId,
        testName: item.testName,
        price: item.testDiscountedPrice,
      }));

      // Construct backend order payload
      const orderPayload = {
        userId: user.user_id,
        labId: effectiveLabId,
        fullname: selectedProfile?.fullname || selectedAddress?.name || user.fullname,
        mobile: selectedProfile?.mobile || selectedAddress?.mobile || user.mobileNumber || user.mobile_number || "",
        addressDetails: selectedAddress?.details || '',
        collectionType: collectionType,
        slotDate: selectedSlot?.slotDate || new Date().toISOString().split('T')[0],
        slotTime: selectedSlot?.time || '',
        slotId: selectedSlot?.slotId || null,
        paymentMode: 'CASH',
        paymentStatus: 'PENDING',
        orderStatus: 'PENDING',
        totalAmount: total,
        items: items,
        prescriptionUrl: prescriptionUrl || null,
      };

      console.log('Sending order payload to backend:', orderPayload);

      const response = await axios.post(`http://${backendApi}/api/orders/create`, orderPayload);

      if (response.status === 201 || response.status === 200) {
        Alert.alert(
          'Booking Confirmed',
          'Your order has been placed successfully. Thank you!',
          [
            {
              text: 'OK',
              onPress: () => {
                clearCart();
                if (router.dismissAll) {
                  try {
                    router.dismissAll();
                  } catch (e) {
                    console.log('Error dismissing booking stack:', e);
                  }
                }
                router.replace('/(tabs)');
              },
            },
          ]
        );
      } else {
        Alert.alert('Order Failed', 'Failed to place your order. Please try again.');
      }
    } catch (err) {
      console.log('Error completing order:', err);
      Alert.alert('Network Error', 'Could not reach server to place booking.');
    } finally {
      setLoading(false);
    }
  };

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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Method</Text>
      </View>

      {renderCheckoutStepper(3)}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Payment Modes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Payment Mode</Text>
          
          {/* Cash Mode */}
          <View style={[styles.paymentModeCard, styles.paymentModeSelected]}>
            <View style={styles.modeIconContainer}>
              <FontAwesome name="money" size={24} color="#0ea5e9" />
            </View>
            <View style={styles.modeInfo}>
              <Text style={styles.modeTitle}>
                {collectionType === 'home' ? 'Cash on Delivery (COD)' : 'Pay on Collection / Visit'}
              </Text>
              <Text style={styles.modeDesc}>Pay via Cash or UPI at the time of checkup.</Text>
            </View>
            <View style={styles.radioSelectedOuter}>
              <View style={styles.radioSelectedInner} />
            </View>
          </View>

          {/* Other Payment Modes (Disabled) */}
          <View style={[styles.paymentModeCard, styles.paymentModeDisabled]}>
            <View style={styles.modeIconContainerDisabled}>
              <FontAwesome name="credit-card" size={24} color="#94a3b8" />
            </View>
            <View style={styles.modeInfo}>
              <Text style={styles.modeTitleDisabled}>Credit / Debit Card</Text>
              <Text style={styles.modeDescDisabled}>Online cards payment is currently unavailable.</Text>
            </View>
            <View style={styles.radioDisabledOuter} />
          </View>
        </View>

        {/* Booking Details Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryCardTitle}>Booking Summary</Text>

          {/* Recipient Details */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="person" size={20} color="#64748b" style={styles.summaryIcon} />
            <View style={styles.summaryTextContent}>
              <Text style={styles.summaryLabel}>Recipient</Text>
              <Text style={styles.summaryVal}>
                {selectedProfile?.fullname || selectedAddress?.name || user?.fullname} ({selectedProfile?.mobile || selectedAddress?.mobile || user?.mobileNumber || user?.mobile_number || ""})
              </Text>
            </View>
          </View>

          {/* Collection Mode */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="local-shipping" size={20} color="#64748b" style={styles.summaryIcon} />
            <View style={styles.summaryTextContent}>
              <Text style={styles.summaryLabel}>Collection Mode</Text>
              <Text style={styles.summaryVal}>
                {collectionType === 'home' ? 'Home Sample Collection' : 'Clinic Visit / Walk-in'}
              </Text>
            </View>
          </View>

          {/* Address Details */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="location-on" size={20} color="#64748b" style={styles.summaryIcon} />
            <View style={styles.summaryTextContent}>
              <Text style={styles.summaryLabel}>
                {collectionType === 'home' ? 'Pickup Address' : 'Billing Address'}
              </Text>
              <Text style={styles.summaryVal}>{selectedAddress?.details || 'Not Set'}</Text>
            </View>
          </View>

          {/* Scheduled Slot */}
          <View style={styles.summaryRow}>
            <MaterialIcons name="event" size={20} color="#64748b" style={styles.summaryIcon} />
            <View style={styles.summaryTextContent}>
              <Text style={styles.summaryLabel}>Scheduled Slot</Text>
              <Text style={styles.summaryVal}>
                {selectedSlot ? `${selectedSlot.date}, ${selectedSlot.time}` : 'Not Selected'}
              </Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.summaryDivider} />

          {/* Contact support */}
          <View style={styles.supportRow}>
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
        </View>

        {/* Price Breakdown */}
        <View style={styles.billSection}>
          <Text style={styles.billTitle}>Bill Breakdown</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>MRP Total</Text>
            <Text style={styles.billValue}>₹{mrp}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Discount</Text>
            <Text style={styles.billValue}>-₹{discount}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Service / Visit Charges</Text>
            <Text style={[styles.billValue, { color: '#22c55e' }]}>Free</Text>
          </View>
          <View style={styles.billDivider} />
          <View style={styles.billRowTotal}>
            <Text style={styles.billTotalLabel}>Amount Payable</Text>
            <Text style={styles.billTotalValue}>₹{total}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer / Trigger Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.completeBtn, loading && styles.completeBtnLoading]} 
          onPress={handleCompleteOrder}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Text style={styles.completeBtnText}>Complete Booking</Text>
              <Ionicons name="checkmark-circle-outline" size={22} color="#fff" style={{ marginLeft: 8 }} />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 12,
  },
  paymentModeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  paymentModeSelected: {
    borderColor: '#0ea5e9',
    backgroundColor: '#f0f9ff',
  },
  paymentModeDisabled: {
    opacity: 0.6,
  },
  modeIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  modeIconContainerDisabled: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  modeInfo: {
    flex: 1,
  },
  modeTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  modeTitleDisabled: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
  },
  modeDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  modeDescDisabled: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  radioSelectedOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#0ea5e9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioSelectedInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0ea5e9',
  },
  radioDisabledOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  summaryCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 10,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  summaryIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  summaryTextContent: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#94a3b8',
    textTransform: 'uppercase',
    fontWeight: '500',
  },
  summaryVal: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
    marginTop: 2,
  },
  billSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  billTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 12,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  billLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  billValue: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  billDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  billRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  billTotalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0ea5e9',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 30 : 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  completeBtn: {
    backgroundColor: '#0ea5e9',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  completeBtnLoading: {
    backgroundColor: '#7dd3fc',
  },
  completeBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  supportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  supportText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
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
