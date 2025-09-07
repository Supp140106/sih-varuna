import { router, Tabs } from "expo-router";
import {
  Activity,
  Camera,
  Clipboard,
  Grid,
  User
} from "lucide-react-native";
import React from "react";
import {
  Platform,
  TouchableOpacity,
  useColorScheme,
  View,
} from "react-native";

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "black",
        tabBarInactiveTintColor: "grey",
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          left: 20,
          right: 20,
          bottom: 0,
          backgroundColor: "white",
          borderTopWidth: 1,
          borderTopColor: "white",
          borderTopLeftRadius: 50,
          borderTopRightRadius: 50,
          height: 100,
          paddingBottom: Platform.OS === "ios" ? 10 : 8,
          paddingTop: 8,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 10,
          elevation: 5, // Android shadow
        },

        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "500",
          marginBottom: Platform.OS === "ios" ? 0 : 4,
        },
        tabBarIconStyle: {
          marginBottom: Platform.OS === "ios" ? -4 : 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <User size={35} color={color} strokeWidth={focused ? 2.5 : 2} />
          ),
        }}
      />

      <Tabs.Screen
        name="report"
        options={{
          title: "Report",
          tabBarIcon: ({ color, focused }) => (
            <Clipboard size={35} color={color} strokeWidth={focused ? 2.5 : 2} />
          ),
        }}
      />

      {/* Custom Floating Camera Button */}
      <Tabs.Screen
        name="camera"
        options={{
          title: "",
          tabBarButton: (props) => (
            <TouchableOpacity
              onPress={() => router.push("/camera")}
              onLongPress={props.onLongPress ?? undefined}
              accessibilityRole={props.accessibilityRole}
              accessibilityLabel={props.accessibilityLabel}
              testID={props.testID}
              accessibilityState={props.accessibilityState}
              activeOpacity={0.8}
              style={{
                justifyContent: "center",
                alignItems: "center",

                marginTop: -60, 
                flex: 1,
              }}
            >
              {props.children}
            </TouchableOpacity>
          ),
          tabBarIcon: ({ focused }) => (
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                borderColor: 'black',
                borderWidth: 2,
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: "white",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.25,
                shadowRadius: 20,
                elevation: 6,
              }}
            >
              <Camera
                size={28}
                strokeWidth={2.5}
                color={focused ? "black" : "#aaa"}
              />
            </View>
          ),
        }}
      />


      <Tabs.Screen
        name="earthquake"
        options={{
          title: "Earthquake",
          tabBarIcon: ({ color, focused }) => (
            <Activity size={35} color={color} strokeWidth={focused ? 2.5 : 2} />
          ),
        }}
      />

      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ color, focused }) => (
            <Grid size={35} color={color} strokeWidth={focused ? 2.5 : 2} />
          ),
        }}
      />
    </Tabs>
  );
}
