import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const useUserStore = create(
  persist(
    (set) => ({
      user: { user_id: null, fullname: null, mobile_number: null, email: null },
      setUser: (user) => set({ user }),
    }),
    {
      name: "user-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const useCartStore = create((set, get) => ({
  cartItems: [],
  collectionType: 'home', // 'home' or 'clinic'
  selectedSlot: null, // { date: 'Today', time: '3 PM - 7 PM' }
  selectedLab: null,
  selectedAddress: null,
  selectedProfile: null,
  prescriptionUrl: null,
  
  addToCart: (item) => set((state) => {
    // Prevent duplicates
    if (state.cartItems.find(i => i.testId === item.testId)) return state;
    return { cartItems: [...state.cartItems, item] };
  }),
  removeFromCart: (testId) => set((state) => ({
    cartItems: state.cartItems.filter(i => i.testId !== testId)
  })),
  setCollectionType: (type) => set({ collectionType: type }),
  setSelectedSlot: (slot) => set({ selectedSlot: slot }),
  setSelectedLab: (lab) => set({ selectedLab: lab }),
  setSelectedAddress: (address) => set({ selectedAddress: address }),
  setSelectedProfile: (profile) => set({ selectedProfile: profile }),
  setPrescriptionUrl: (url) => set({ prescriptionUrl: url }),
  clearCart: () => set({ 
    cartItems: [], 
    collectionType: 'home', 
    selectedSlot: null, 
    selectedLab: null, 
    selectedAddress: null,
    selectedProfile: null,
    prescriptionUrl: null
  }),
}));

export const useLocationStore = create((set) => ({
  locations: [],
  setLocations: (data) =>
    set((state) => ({
      locations: Array.isArray(data) ? data : [...state.locations, data],
    })),
}));

// export const useLocationStore = create((set) => ({
//   locations: [],
//   setLocations: (location) =>
//     set((state) => ({ locations: [...state.locations, location] })),
// }));

// export const useLocationStore = create((set) => ({
//   locations: [],
//   setLocations: (locations) => set([...locations]),
// }));

export const useEditLocationStore = create((set) => ({
  editId: null,
  setEditId: (id) => set({ editId: id }),
}));

export const useDefaultLocPincodeStore = create(
  persist(
    (set) => ({
      defaultPincode: null,
      setDefaultPincode: (pincode) => set({ defaultPincode: pincode }),
      isOnboardingCompleted: false,
      completeOnboarding: () => set({ isOnboardingCompleted: true }),
    }),
    {
      name: "pincode-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const useLabIdStore = create((set)=> ({
  labId:null,
  setLabId: (id)=>set({labId:id})
}));

export const useCurrentLocationStore = create(
  persist(
    (set) => ({
      currentLocation: null,
      setCurrentLocation: (location) => set({ currentLocation: location }),
    }),
    {
      name: "location-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const useLanguageStore = create(
  persist(
    (set) => ({
      language: "en",
      isLanguageSelected: false,
      setLanguage: (language) => set({ language, isLanguageSelected: true }),
      resetLanguageSelection: () => set({ isLanguageSelected: false }),
    }),
    {
      name: "language-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);