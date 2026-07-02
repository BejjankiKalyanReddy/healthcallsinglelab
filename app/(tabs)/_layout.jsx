import { Tabs } from "expo-router";
import { Colors } from "../../constants/Colors";
import { Image } from "react-native";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";
import AuthHeader from "../../components/AuthHeader";

export default function TabsLayout() {
  return (
    <>
      <AuthHeader />
      <Tabs
        screenOptions={{
          tabBarShowLabel: true,
          headerShown: false,
          tabBarActiveTintColor: Colors.light.tabIconSelected,
          tabBarInactiveTintColor: Colors.light.tabIconDefault,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            tabBarIcon: ({ size, color }) => (
              <Ionicons name="home" size={size} color={color} />
            ),
            tabBarLabel: "Home",
          }}
        />
        <Tabs.Screen
          name="browsebyhealth"
          options={{
            tabBarIcon: ({ size, color }) => (
              <MaterialIcons name="category" size={size} color={color} />
            ),
            tabBarLabel: "Categories",
          }}
        />
        <Tabs.Screen
          name="Labs"
          options={{
            href: null,
          }}
        />
        <Tabs.Screen
          name="mytests"
          options={{
            tabBarIcon: ({ size, color }) => (
              <Ionicons name="cart" size={30} color={color} />
            ),
            tabBarLabel: "My Tests",
          }}
        />
        <Tabs.Screen
          name="notification"
          options={{
            tabBarIcon: ({ size, color }) => (
              <MaterialIcons name="notifications" size={30} color={color} />
            ),
            tabBarLabel: "Notifications",
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            href: null,
          }}
        />
        <Tabs.Screen
          name="Tests"
          options={{
            href: null,
          }}
        />
        <Tabs.Screen
          name="TestsByLab"
          options={{
            href: null,
          }}
        />
      </Tabs>
    </>
  );
}
