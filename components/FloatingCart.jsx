import React, { useRef, useEffect } from 'react';
import { StyleSheet, Text, View, PanResponder, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useCartStore } from '../scripts/store';

// Persist position in module-level scope so unmounts/screen transitions don't reset coordinate values
let accumulatedOffset = { x: 0, y: 0 };

export default function FloatingCart() {
  const cartItems = useCartStore((state) => state.cartItems);
  const pathname = usePathname();

  // Define hidden pages where the cart should not float
  const isHiddenPage =
    !pathname ||
    pathname.includes('/Cart') ||
    pathname.includes('/Payment') ||
    pathname.includes('/login') ||
    pathname.includes('/signup') ||
    pathname.includes('/SlotSelection') ||
    pathname.includes('/Checkout');

  // Initialize with last known offset
  const pan = useRef(new Animated.ValueXY({ x: accumulatedOffset.x, y: accumulatedOffset.y })).current;

  useEffect(() => {
    const idX = pan.x.addListener((v) => {
      accumulatedOffset.x = v.value;
    });
    const idY = pan.y.addListener((v) => {
      accumulatedOffset.y = v.value;
    });
    return () => {
      pan.x.removeListener(idX);
      pan.y.removeListener(idY);
    };
  }, [pan]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        pan.setOffset({
          x: accumulatedOffset.x,
          y: accumulatedOffset.y,
        });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (e, gestureState) => {
        pan.flattenOffset();
        // If displacement is very tiny (less than 8 pixels), trigger standard navigation
        if (Math.abs(gestureState.dx) < 8 && Math.abs(gestureState.dy) < 8) {
          router.push({
            pathname: '/Cart',
            params: { from: pathname },
          });
        }
      },
    })
  ).current;

  // Move early returns below all hook declarations to respect React rule of hooks
  if (cartItems.length === 0 || isHiddenPage) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.floatingContainer,
        {
          transform: [{ translateX: pan.x }, { translateY: pan.y }],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={styles.cartButton}>
        <Ionicons name="cart" size={28} color="#fff" />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{cartItems.length}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 160, // Moved up to prevent blocking Bottom Tabs (Notifications/My Tests)
    right: 20,
    zIndex: 9999,
  },
  cartButton: {
    backgroundColor: '#0ea5e9',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#fff',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
