import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { MapPin, RefreshCw } from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Circle, Marker, Region } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

// ---------- CONFIG ----------
const API_URL = "https://incios-ocean-disaster-management.onrender.com/api/posts";
const COLORS = {
  primary: "#0ea5e9",
  white: "#fff",
  text: "#111",
  textMuted: "#666",
  error: "#ef4444",
  surface: "#f8fafc",
};

// ---------- TYPES ----------
interface DisasterPost {
  _id: string;
  content: string;
  location: string;
  severityPrediction: "non_disaster" | "low_risk" | "mild_risk" | "high_risk";
  createdAt: string;
}

// ---------- HELPERS ----------
const mapSeverityPrediction = (prediction: string): string => {
  switch (prediction) {
    case "high_risk":
      return "High";
    case "mild_risk":
      return "Medium";
    case "low_risk":
    case "non_disaster":
      return "Low";
    default:
      return "Low";
  }
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case "High":
      return "#ef4444";
    case "Medium":
      return "#f97316";
    case "Low":
      return "#eab308";
    default:
      return "#6b7280";
  }
};

const getAffectedRadius = (severity: string) => {
  switch (severity) {
    case "High":
      return 2000;
    case "Medium":
      return 1200;
    case "Low":
      return 800;
    default:
      return 500;
  }
};

const parseLocation = (locationString: string): { lat: number; lng: number } | null => {
  if (!locationString) return null;
  try {
    const parts = locationString.split(",").map((p) => p.trim());
    if (parts.length === 2) {
      const [lat, lng] = parts.map(Number);
      if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
    }
    if (parts.length === 3) {
      const [_, lat, lng] = parts;
      if (!isNaN(Number(lat)) && !isNaN(Number(lng)))
        return { lat: Number(lat), lng: Number(lng) };
    }
    return null;
  } catch {
    return null;
  }
};

// ---------- MAIN COMPONENT ----------
export default function MapViewScreen() {
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disasters, setDisasters] = useState<DisasterPost[]>([]);

  const mapRef = useRef<MapView | null>(null);

  // Load user location
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setError("Location permission denied");
          setLoading(false);
          return;
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setLocation(current.coords);
      } catch (err) {
        console.error("Location error:", err);
        setError("Unable to get your location");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Fetch disasters from API
  useEffect(() => {
    const fetchDisasters = async () => {
      try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: DisasterPost[] = await res.json();
        setDisasters(data);
      } catch (err) {
        console.error("Error fetching disasters:", err);
        setError("Failed to load disaster reports.");
      }
    };
    fetchDisasters();
  }, []);

  // Animate to location
  useEffect(() => {
    if (location && mapRef.current) {
      const region: Region = {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      mapRef.current.animateToRegion(region, 1000);
    }
  }, [location]);

  // Retry
  const handleRetry = () => {
    setError(null);
    setLoading(true);
    setDisasters([]);
    setLocation(null);
    // Trigger re-fetch
    setTimeout(() => {
      (async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const current = await Location.getCurrentPositionAsync();
          setLocation(current.coords);
        }
        setLoading(false);
      })();
    }, 1000);
  };

  // ---------- RENDER ----------
  if (loading) {
    return (
      <View style={styles.center}>
        <Image
          source={require("../../assets/images/varuna.png")}
          style={{ width: 100, height: 100, resizeMode: "contain" }}
        />
      </View>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: COLORS.surface }]}>
        <LinearGradient
          colors={[COLORS.surface, COLORS.white]}
          style={StyleSheet.absoluteFillObject}
        />
        <MapPin size={40} color={COLORS.error} />
        <Text style={styles.errorTitle}>Something went wrong</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
          <LinearGradient
            colors={[COLORS.primary, "#0284c7"]}
            style={styles.retryGradient}
          >
            <RefreshCw size={18} color={COLORS.white} />
            <Text style={styles.retryText}>Try Again</Text>
          </LinearGradient>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!location) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation
        showsMyLocationButton
        loadingEnabled
      >
        {/* Disaster markers */}
        {disasters.map((post) => {
          const coords = parseLocation(post.location);
          if (!coords) return null;
          const severity = mapSeverityPrediction(post.severityPrediction);
          const color = getSeverityColor(severity);
          const radius = getAffectedRadius(severity);

          return (
            <React.Fragment key={post._id}>
              <Marker
                coordinate={{
                  latitude: coords.lat,
                  longitude: coords.lng,
                }}
                title={`${severity} Risk`}
                description={post.content}
                pinColor={color}
              />
              <Circle
                center={{
                  latitude: coords.lat,
                  longitude: coords.lng,
                }}
                radius={radius}
                fillColor={`${color}30`}
                strokeColor={color}
                strokeWidth={1}
              />
            </React.Fragment>
          );
        })}
      </MapView>

      {/* Floating legend */}
      
    </View>
  );
}

// ---------- STYLES ----------
const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  errorTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 12,
  },
  errorMessage: {
    fontSize: 15,
    color: COLORS.textMuted,
    marginVertical: 8,
    textAlign: "center",
  },
  retryButton: {
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 10,
  },
  retryGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: {
    color: COLORS.white,
    fontWeight: "600",
    marginLeft: 6,
  },
  floatingCard: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 6,
  },
  floatingCardGradient: {
    padding: 12,
    alignItems: "center",
  },
  legendTitle: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 8,
    width: "100%",
  },
  legendItem: { flexDirection: "row", alignItems: "center" },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  reportCount: { fontSize: 12, color: COLORS.primary, fontWeight: "600" },
});
