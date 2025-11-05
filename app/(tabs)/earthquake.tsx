import { LinearGradient } from "expo-linear-gradient";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  Globe,
  MapPin,
  Zap,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ColorValue,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  COLORS,
  COMMON_STYLES,
  LAYOUT,
  SHADOWS,
  SPACING,
} from "../../constants/Theme";

interface AlertData {
  id: string;
  magnitude: number;
  location: string;
  time: string;
  depth: number;
  coordinates: [number, number];
  intensity: "Low" | "Medium" | "High" | "Severe";
  advice: string;
  updates: string;
  bulletinNumber?: string;
  bulletinIssueTime?: string;
}

interface AlertStats {
  total: number;
  averageMagnitude: number;
  highestMagnitude: number;
  affectedAreas: number;
}

export default function Alerts() {
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [stats, setStats] = useState<AlertStats>({
    total: 0,
    averageMagnitude: 0,
    highestMagnitude: 0,
    affectedAreas: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        "https://web-scraping-server-rdgi.onrender.com/past90daysalerts"
      );
      const json = await res.json();

      const mapped: AlertData[] = json.map((item: any) => {
        const mag = item.MAGNITUDE;
        let intensity: AlertData["intensity"] = "Low";
        if (mag >= 8) intensity = "Severe";
        else if (mag >= 7) intensity = "High";
        else if (mag >= 5) intensity = "Medium";

        // Extract nested event_info safely
        const eventInfo = item.detail_data?.[0]?.event_info?.[0] ?? {};

        return {
          id: item._id,
          magnitude: mag,
          location: item.REGIONNAME,
          time: item.ORIGINTIME,
          depth: item.DEPTH,
          coordinates: [item.LONGITUDE, item.LATITUDE],
          advice:
            eventInfo.advice ||
            "No advice available for this event.",
          updates:
            eventInfo.updates ||
            "No updates available for this event.",
          bulletinNumber: eventInfo.bulletinNumber,
          bulletinIssueTime: eventInfo.bulletinIssueTime,
          intensity,
        };
      });

      setAlerts(mapped);

      const total = mapped.length;
      const avgMag =
        total > 0
          ? mapped.reduce((sum, eq) => sum + eq.magnitude, 0) / total
          : 0;
      const highestMag =
        total > 0 ? Math.max(...mapped.map((eq) => eq.magnitude)) : 0;
      const areas = new Set(mapped.map((eq) => eq.location)).size;

      setStats({
        total,
        averageMagnitude: parseFloat(avgMag.toFixed(1)),
        highestMagnitude: highestMag,
        affectedAreas: areas,
      });
    } catch (err) {
      console.error("Error fetching alerts:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  const getIntensityColor = (intensity: string) => {
    switch (intensity) {
      case "Severe":
        return COLORS.error;
      case "High":
        return COLORS.warning;
      case "Medium":
        return COLORS.info;
      case "Low":
        return COLORS.success;
      default:
        return COLORS.textMuted;
    }
  };

  const getMagnitudeIcon = (magnitude: number) => {
    if (magnitude >= 7) return { icon: Zap, color: COLORS.error };
    if (magnitude >= 5) return { icon: AlertTriangle, color: COLORS.warning };
    return { icon: Activity, color: COLORS.info };
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    );

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return date.toLocaleDateString();
  };

  const renderAlertCard = ({ item }: { item: AlertData }) => {
    const { icon: MagnitudeIcon, color: magnitudeColor } =
      getMagnitudeIcon(item.magnitude);

    return (
      <TouchableOpacity style={styles.alertCard} activeOpacity={0}>
        <LinearGradient
          colors={[COLORS.white, COLORS.surface] as [ColorValue, ColorValue]}
          style={styles.cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <View style={styles.cardContent}>
            {/* Header */}
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.magnitudeContainer,
                  { backgroundColor: magnitudeColor },
                ]}
              >
                <MagnitudeIcon size={24} color={COLORS.white} strokeWidth={2.5} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.magnitudeText}>M {item.magnitude}</Text>
                <View style={styles.intensityBadge}>
                  <View
                    style={[
                      styles.intensityDot,
                      { backgroundColor: getIntensityColor(item.intensity) },
                    ]}
                  />
                  <Text style={styles.intensityText}>
                    {item.intensity} Intensity
                  </Text>
                </View>
              </View>
              <View style={styles.timeContainer}>
                <Clock size={16} color={COLORS.textMuted} strokeWidth={2} />
                <Text style={styles.timeText}>{formatTime(item.time)}</Text>
              </View>
            </View>

            {/* Location */}
            <View style={styles.locationContainer}>
              <MapPin size={16} color={COLORS.textSecondary} strokeWidth={2} />
              <Text style={styles.locationText}>{item.location}</Text>
            </View>

            {/* Depth & Coordinates */}
            <View style={styles.detailsContainer}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Depth</Text>
                <Text style={styles.detailValue}>{item.depth} km</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Coordinates</Text>
                <Text style={styles.detailValue}>
                  {item.coordinates[1].toFixed(2)}°,{" "}
                  {item.coordinates[0].toFixed(2)}°
                </Text>
              </View>
            </View>

            {/* Advice */}
            <View style={styles.additionalInfoContainer}>
              <View style={styles.infoSection}>
                <View style={styles.infoHeader}>
                  <AlertTriangle size={16} color={COLORS.primary} strokeWidth={2} />
                  <Text style={styles.infoHeaderText}>Advice</Text>
                </View>
                <Text style={styles.infoText}>{item.advice}</Text>
              </View>

              {/* Updates */}
              <View style={styles.infoSection}>
                <View style={styles.infoHeader}>
                  <Clock size={16} color={COLORS.primary} strokeWidth={2} />
                  <Text style={styles.infoHeaderText}>Updates</Text>
                </View>
                <Text style={styles.infoText}>{item.updates}</Text>
              </View>

              {/* Bulletin */}
              {(item.bulletinNumber || item.bulletinIssueTime) && (
                <View style={styles.eventIdContainer}>
                  {item.bulletinNumber && (
                    <Text style={styles.eventIdLabel}>
                      Bulletin #{item.bulletinNumber}
                    </Text>
                  )}
                  {item.bulletinIssueTime && (
                    <Text style={styles.bulletinText}>
                      {item.bulletinIssueTime}
                    </Text>
                  )}
                </View>
              )}
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const renderStatsCard = () => (
    <View style={styles.statsContainer}>
      <LinearGradient
        colors={COLORS.gradient.primary as [ColorValue, ColorValue]}
        style={styles.statsGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.statsTitle}>Last 90 Days Summary</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Events</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.averageMagnitude}</Text>
            <Text style={styles.statLabel}>Avg. Magnitude</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.highestMagnitude}</Text>
            <Text style={styles.statLabel}>Highest Mag.</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.affectedAreas}</Text>
            <Text style={styles.statLabel}>Affected Areas</Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );

  if (loading) {
    return (
      <View
        style={[COMMON_STYLES.container, { backgroundColor: COLORS.surface }]}
      >
        <LinearGradient
          colors={[COLORS.surface, COLORS.white] as [ColorValue, ColorValue]}
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.header}>
          <LinearGradient
            colors={COLORS.gradient.primary as [ColorValue, ColorValue]}
            style={styles.headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={styles.headerContent}>
              <Activity size={28} color={COLORS.white} strokeWidth={2.5} />
              <Text style={styles.headerTitle}>Seismic Alerts</Text>
            </View>
          </LinearGradient>
        </View>

        <View style={[COMMON_STYLES.flex1, COMMON_STYLES.center]}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[COMMON_STYLES.container, { backgroundColor: COLORS.surface }]}
    >
      <View style={styles.header}>
        <LinearGradient
          colors={COLORS.gradient.primary as [ColorValue, ColorValue]}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.headerContent}>
            <Activity size={28} color={COLORS.white} strokeWidth={2.5} />
            <Text style={styles.headerTitle}>Seismic Alerts</Text>
            <TouchableOpacity style={styles.headerAction} activeOpacity={0}>
              <BarChart3 size={24} color={COLORS.white} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        renderItem={renderAlertCard}
        ListHeaderComponent={renderStatsCard}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Globe size={48} color={COLORS.textMuted} strokeWidth={1.5} />
            <Text style={styles.emptyText}>No alerts available</Text>
            <Text style={styles.emptySubtext}>
              Pull to refresh and check again
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 0,
  },
  headerGradient: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: "center",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "bold",
    marginLeft: SPACING.sm,
  },
  headerAction: {
    marginLeft: "auto",
  },

  // cards
  alertCard: {
    marginBottom: SPACING.md,
    borderRadius: LAYOUT.borderRadius.xl,
    overflow: "hidden",
    ...SHADOWS.medium,
  },
  cardGradient: {
    padding: SPACING.md,
  },
  cardContent: {
    flexDirection: "column",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  magnitudeContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    marginLeft: SPACING.md,
  },
  magnitudeText: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.text,
  },
  intensityBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  intensityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  intensityText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  timeContainer: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
  },
  timeText: {
    marginLeft: 4,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
  },
  locationText: {
    marginLeft: 4,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  detailsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.text,
  },

  // stats
  statsContainer: {
    marginBottom: SPACING.lg,
    borderRadius: LAYOUT.borderRadius.xl,
    overflow: "hidden",
  },
  statsGradient: {
    padding: SPACING.lg,
    borderRadius: LAYOUT.borderRadius.xl,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statItem: {
    width: "48%",
    marginBottom: SPACING.md,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.white,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.white,
  },

  // list
  listContainer: {
    padding: SPACING.md,
  },

  // empty state
  emptyContainer: {
    alignItems: "center",
    marginTop: 60,
  },
  emptyText: {
    marginTop: SPACING.md,
    fontSize: 16,
    fontWeight: "500",
    color: COLORS.text,
  },
  emptySubtext: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },

  // Additional info styles
  additionalInfoContainer: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  infoSection: {
    marginBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    padding: SPACING.sm,
    borderRadius: LAYOUT.borderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  infoHeaderText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
    marginLeft: SPACING.xs,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textMuted,
    paddingLeft: 24, // align with icon
  },
  eventIdContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  eventIdLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    textTransform: "uppercase",
    fontWeight: "500",
  },
  bulletinText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginLeft: SPACING.sm,
  },
});
