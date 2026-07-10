import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Platform, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCartStore, useLabIdStore, useLanguageStore } from '../../scripts/store';
import { t } from '../../scripts/localization';
import axios from 'axios';
import Constants from 'expo-constants';

export default function SlotSelection() {
  const { setSelectedSlot, cartItems } = useCartStore();
  const { labId } = useLabIdStore();
  const { language } = useLanguageStore();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [datesList, setDatesList] = useState([]);
  const [timeSlotsByDate, setTimeSlotsByDate] = useState({});
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);

  const effectiveLabId = labId || cartItems[0]?.labId || cartItems[0]?.lab_id;
  const backendApi = Constants.expoConfig?.extra?.backendIp || '192.168.29.50:8080';

  useEffect(() => {
    const fetchSlots = async () => {
      if (!effectiveLabId) {
        setError('No lab selected. Please select a lab to view slots.');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        let slots = [];
        const slotUrl = `http://${backendApi}/api/timeslots/customer/lab/${effectiveLabId}/available`;
        console.log('Fetching available slots from URL:', slotUrl);
        try {
          const response = await axios.get(slotUrl);
          slots = response.data || [];
          console.log(`Fetched ${slots.length} available slots from backend.`);
        } catch (err) {
          console.log('Error fetching slots from backend, generating fallback slots:', err.message || err);
        }

        // Get timezone-safe local YYYY-MM-DD today string
        const getLocalDateString = () => {
          const d = new Date();
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };
        const todayStr = getLocalDateString();

        // Filter out past slots (keep today and future slots)
        const activeSlots = slots.filter(slot => slot.slotDate >= todayStr);

        let finalSlots = activeSlots;
        if (!finalSlots || finalSlots.length === 0) {
          console.log('Generating fallback dummy slots for testing...');
          finalSlots = [];
          const today = new Date();
          const times = [
            { start: '09:00:00', end: '11:00:00' },
            { start: '11:00:00', end: '13:00:00' },
            { start: '14:00:00', end: '16:00:00' },
            { start: '16:00:00', end: '18:00:00' }
          ];

          for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(today.getDate() + i);
            
            const yr = date.getFullYear();
            const mo = String(date.getMonth() + 1).padStart(2, '0');
            const dy = String(date.getDate()).padStart(2, '0');
            const dateStr = `${yr}-${mo}-${dy}`;

            times.forEach((t, idx) => {
              finalSlots.push({
                slotId: 1000 + i * 10 + idx,
                labId: effectiveLabId,
                slotDate: dateStr,
                startTime: t.start,
                endTime: t.end,
                available: true
              });
            });
          }
        }

        // Group slots by date
        const grouped = {};
        finalSlots.forEach(slot => {
          const dateStr = slot.slotDate;
          if (!grouped[dateStr]) {
            grouped[dateStr] = [];
          }
          grouped[dateStr].push(slot);
        });

        // Get sorted unique dates
        const sortedDates = Object.keys(grouped).sort();

        // Format dates list
        const formattedDates = sortedDates.map((dateStr) => {
          const parsedDate = new Date(dateStr);
          const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
          const dayName = days[parsedDate.getDay()];

          const today = new Date();
          const tomorrow = new Date();
          tomorrow.setDate(today.getDate() + 1);

          const getLocalDateString = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          };
          const todayStr = getLocalDateString(today);
          const tomorrowStr = getLocalDateString(tomorrow);

          let dateLabel = dateStr;
          if (dateStr === todayStr) {
            dateLabel = 'Today';
          } else if (dateStr === tomorrowStr) {
            dateLabel = 'Tomorrow';
          } else {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            dateLabel = `${parsedDate.getDate()} ${months[parsedDate.getMonth()]}`;
          }

          return {
            id: dateStr,
            day: dayName,
            date: dateLabel,
            rawDateStr: dateStr
          };
        });

        // Format timeslots list for each date
        const formattedTimeSlots = {};
        const formatTime = (timeStr) => {
          if (!timeStr) return '';
          const [hoursStr, minutesStr] = timeStr.split(':');
          const hours = parseInt(hoursStr, 10);
          const minutes = parseInt(minutesStr, 10);
          const ampm = hours >= 12 ? 'PM' : 'AM';
          const formattedHours = hours % 12 || 12;
          const formattedMinutes = minutes > 0 ? `:${minutes.toString().padStart(2, '0')}` : '';
          return `${formattedHours}${formattedMinutes} ${ampm}`;
        };

        sortedDates.forEach(dateStr => {
          const daySlots = grouped[dateStr].sort((a, b) => a.startTime.localeCompare(b.startTime));
          formattedTimeSlots[dateStr] = daySlots.map((slot) => {
            const timeRange = `${formatTime(slot.startTime)} - ${formatTime(slot.endTime)}`;
            return {
              id: String(slot.slotId),
              time: timeRange,
              tag: 'Available Slot',
              rawSlot: slot
            };
          });
        });

        setDatesList(formattedDates);
        setTimeSlotsByDate(formattedTimeSlots);

        // Set default selection
        if (formattedDates.length > 0) {
          const initialDate = formattedDates[0];
          setSelectedDate(initialDate);

          const initialTimes = formattedTimeSlots[initialDate.rawDateStr];
          if (initialTimes && initialTimes.length > 0) {
            setSelectedTime(initialTimes[0]);
          }
        }
        setLoading(false);
      } catch (err) {
        console.log('Error fetching slots:', err);
        setError('Failed to load slots. Please try again.');
        setLoading(false);
      }
    };

    fetchSlots();
  }, [effectiveLabId, backendApi]);

  const handleDone = () => {
    if (selectedDate && selectedTime) {
      setSelectedSlot({
        date: selectedDate.date,
        time: selectedTime.time,
        slotId: selectedTime.rawSlot?.slotId,
        slotDate: selectedDate.rawDateStr,
        startTime: selectedTime.rawSlot?.startTime,
        endTime: selectedTime.rawSlot?.endTime
      });
      router.push('/Checkout');
    } else {
      Alert.alert('Slot Required', 'Please select a date and time slot.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#0ea5e9" />
        <Text style={styles.loadingText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "లభించే స్లాట్‌లను లోడ్ చేస్తోంది..." : "Fetching available slots..."}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.navigate('/Cart')} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("select_slot", language)}</Text>
        </View>
        <View style={[styles.container, styles.centered, { padding: 20 }]}>
          <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => router.navigate('/Cart')}
          >
            <Text style={styles.retryBtnText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "కార్ట్‌కు తిరిగి వెళ్లండి" : "Go Back to Cart"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.navigate('/Cart')} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("select_slot", language)}</Text>
      </View>

      {/* Date Selector */}
      <View style={styles.dateSelectorContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateScroll}>
          {datesList.map((d) => {
            const isSelected = selectedDate?.id === d.id;
            return (
              <TouchableOpacity
                key={d.id}
                style={[styles.dateCard, isSelected && styles.dateCardSelected]}
                onPress={() => {
                  setSelectedDate(d);
                  const times = timeSlotsByDate[d.rawDateStr];
                  if (times && times.length > 0) {
                    setSelectedTime(times[0]);
                  } else {
                    setSelectedTime(null);
                  }
                }}
              >
                <Text style={[styles.dateDay, isSelected && styles.dateTextSelected]}>{d.day}</Text>
                <Text style={[styles.dateFull, isSelected && styles.dateTextSelected]}>{d.date}</Text>
                {isSelected && <View style={styles.dateTriangle} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Time Slots */}
      <ScrollView style={styles.slotsContainer}>
        {selectedDate && timeSlotsByDate[selectedDate.rawDateStr]?.map((slot) => {
          const isSelected = selectedTime?.id === slot.id;
          return (
            <TouchableOpacity
              key={slot.id}
              style={[styles.slotItem, isSelected && styles.slotItemSelected]}
              onPress={() => setSelectedTime(slot)}
            >
              <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
              </View>
              <View>
                <Text style={styles.slotTime}>{slot.time}</Text>
                <Text style={styles.slotTag}>{slot.tag}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Done Button */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.doneBtn} onPress={handleDone}>
          <Text style={styles.doneBtnText}>{t("fasting_req", language) === "ఉపవాసం అవసరం" ? "వివరాలకు వెళ్లండి" : "Proceed to Details"}</Text>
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
  dateSelectorContainer: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dateScroll: {
    paddingHorizontal: 16,
  },
  dateCard: {
    backgroundColor: '#a8a29e', // gray-400
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 10,
    alignItems: 'center',
    position: 'relative',
    minWidth: 80,
  },
  dateCardSelected: {
    backgroundColor: '#0ea5e9', // blue
  },
  dateDay: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  dateFull: {
    color: '#fff',
    fontSize: 11,
  },
  dateTextSelected: {
    color: '#fff',
  },
  dateTriangle: {
    position: 'absolute',
    bottom: -8,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#0ea5e9',
  },
  slotsContainer: {
    padding: 16,
  },
  slotItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  slotItemSelected: {
    borderColor: '#0ea5e9',
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#94a3b8',
    marginRight: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    borderColor: '#0ea5e9',
    backgroundColor: '#0ea5e9',
  },
  slotTime: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  slotTag: {
    fontSize: 12,
    color: '#f97316', // orange
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  doneBtn: {
    backgroundColor: '#0ea5e9',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 16,
  },
  errorText: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  retryBtn: {
    backgroundColor: '#0ea5e9',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});
