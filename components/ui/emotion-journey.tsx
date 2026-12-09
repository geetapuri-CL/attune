import { FontAwesome5 } from "@expo/vector-icons";
import { memo, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

export type JourneyNodeStatus =
  | "done" // already played (index < activeIndex)
  | "active" // currently selected / playing
  | "ready" // generated, not played yet (index > activeIndex)
  | "generating" // song is being composed right now
  | "locked"; // not generated yet

export interface EmotionJourneyProps {
  /** Ordered emotions, e.g. ["Moody", "Calm", "Positive"] */
  path: string[];
  /** Index of the song currently selected / playing */
  activeIndex: number;
  /** Index of the song being generated, or null when idle */
  generatingIndex?: number | null;
  /** How many songs are available to play (songQueue.length) */
  readyCount: number;
  /** Called when the user taps a node that is playable */
  onSelect: (index: number) => void;
  style?: StyleProp<ViewStyle>;
}

/* ------------------------------------------------------------------ */
/* Theme                                                              */
/* ------------------------------------------------------------------ */

const COLORS = {
  accent: "#9b5cff",
  accentSoft: "#B07FE0",
  surface: "#171A1F",
  surfaceRaised: "#222730",
  border: "#333",
  text: "#fff",
  textMuted: "#9aa0aa",
  track: "#3a3f4a",
};

const NODE_HEIGHT = 36;
const CONNECTOR_WIDTH = 28;

/* ------------------------------------------------------------------ */
/* Connector (animated fill between two nodes)                        */
/* ------------------------------------------------------------------ */

// const Connector = memo(({ filled }: { filled: boolean }) => {
const Connector = memo(function Connector({ filled }: { filled: boolean }) {
  const fill = useRef(new Animated.Value(filled ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(fill, {
      toValue: filled ? 1 : 0,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // animating width
    }).start();
  }, [filled, fill]);

  return (
    <View style={styles.connector}>
      <Animated.View
        style={[
          styles.connectorFill,
          {
            width: fill.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          },
        ]}
      />
    </View>
  );
});
// Connector.displayName = "Connector";

/* ------------------------------------------------------------------ */
/* Node                                                               */
/* ------------------------------------------------------------------ */

interface NodeProps {
  index: number;
  label: string;
  status: JourneyNodeStatus;
  onPress: (index: number) => void;
  onLayout: (index: number, e: LayoutChangeEvent) => void;
}

// const Node = memo(({ index, label, status, onPress, onLayout }: NodeProps) => {
const Node = memo(function Node({
  index,
  label,
  status,
  onPress,
  onLayout,
}: NodeProps) {
  const pulse = useRef(new Animated.Value(1)).current;
  const scale = useRef(
    new Animated.Value(status === "active" ? 1.06 : 1),
  ).current;

  // Gentle pulse while the song is being composed
  useEffect(() => {
    if (status !== "generating") {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [status, pulse]);

  // Spring when a node becomes the active one
  useEffect(() => {
    Animated.spring(scale, {
      toValue: status === "active" ? 1.06 : 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, [status, scale]);

  const disabled = status === "locked" || status === "generating";

  const statusLabel: Record<JourneyNodeStatus, string> = {
    done: "played",
    active: "now playing",
    ready: "ready to play",
    generating: "being composed",
    locked: "not generated yet",
  };

  return (
    <Pressable
      onPress={() => onPress(index)}
      onLayout={(e) => onLayout(index, e)}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Song ${index + 1}, ${label}, ${statusLabel[status]}`}
      accessibilityState={{ disabled, selected: status === "active" }}
    >
      <Animated.View
        style={[
          styles.node,
          status === "done" && styles.nodeDone,
          status === "active" && styles.nodeActive,
          status === "ready" && styles.nodeReady,
          status === "generating" && styles.nodeGenerating,
          status === "locked" && styles.nodeLocked,
          { opacity: pulse, transform: [{ scale }] },
        ]}
      >
        {status === "generating" && (
          <ActivityIndicator
            size="small"
            color={COLORS.accentSoft}
            style={styles.nodeIcon}
          />
        )}
        {status === "done" && (
          <FontAwesome5
            name="check"
            size={11}
            color={COLORS.accentSoft}
            style={styles.nodeIcon}
          />
        )}
        {status === "active" && (
          <FontAwesome5
            name="music"
            size={11}
            color={COLORS.text}
            style={styles.nodeIcon}
          />
        )}
        {status === "locked" && (
          <FontAwesome5
            name="lock"
            size={10}
            color={COLORS.textMuted}
            style={styles.nodeIcon}
          />
        )}
        <Text
          numberOfLines={1}
          style={[
            styles.nodeText,
            status === "active" && styles.nodeTextActive,
            status === "locked" && styles.nodeTextLocked,
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
});
// Node.displayName = "Node";

/* ------------------------------------------------------------------ */
/* EmotionJourney                                                     */
/* ------------------------------------------------------------------ */

export default function EmotionJourney({
  path,
  activeIndex,
  generatingIndex = null,
  readyCount,
  onSelect,
  style,
}: EmotionJourneyProps) {
  const scrollRef = useRef<ScrollView>(null);
  const nodeX = useRef<Record<number, number>>({});

  const getStatus = (i: number): JourneyNodeStatus => {
    if (i === activeIndex) return "active";
    if (i === generatingIndex) return "generating";
    if (i < activeIndex) return "done";
    if (i < readyCount) return "ready";
    return "locked";
  };

  const handleNodeLayout = (index: number, e: LayoutChangeEvent) => {
    nodeX.current[index] = e.nativeEvent.layout.x;
  };

  // Keep the active node in view for long paths
  useEffect(() => {
    const x = nodeX.current[activeIndex];
    if (x === undefined) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, x - 40), animated: true });
  }, [activeIndex]);

  if (!path?.length) return null;

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>Your emotional journey</Text>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {path.map((emotion, i) => (
          <View key={`${emotion}-${i}`} style={styles.item}>
            <Node
              index={i}
              label={emotion}
              status={getStatus(i)}
              onPress={onSelect}
              onLayout={handleNodeLayout}
            />
            {i < path.length - 1 && <Connector filled={i < activeIndex} />}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                             */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginBottom: 10,
    textAlign: "center",
  },
  row: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
  },

  /* Node */
  node: {
    height: NODE_HEIGHT,
    minWidth: 72,
    maxWidth: 120,
    paddingHorizontal: 12,
    borderRadius: NODE_HEIGHT / 2,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  nodeIcon: {
    marginRight: 6,
  },
  nodeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
    flexShrink: 1,
  },
  nodeTextActive: {
    fontWeight: "700",
  },
  nodeTextLocked: {
    color: COLORS.textMuted,
    fontWeight: "400",
  },

  /* Node states */
  nodeDone: {
    backgroundColor: "rgba(155, 92, 255, 0.15)",
    borderColor: "rgba(155, 92, 255, 0.5)",
  },
  nodeActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
    shadowColor: COLORS.accent,
    shadowOpacity: 0.7,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  nodeReady: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.accentSoft,
  },
  nodeGenerating: {
    backgroundColor: COLORS.surfaceRaised,
    borderColor: COLORS.accentSoft,
    borderStyle: "dashed",
  },
  nodeLocked: {
    backgroundColor: "transparent",
    borderColor: COLORS.track,
    borderStyle: "dashed",
    opacity: 0.6,
  },

  /* Connector */
  connector: {
    width: CONNECTOR_WIDTH,
    height: 3,
    marginHorizontal: 4,
    borderRadius: 2,
    backgroundColor: COLORS.track,
    overflow: "hidden",
  },
  connectorFill: {
    height: "100%",
    backgroundColor: COLORS.accent,
  },
});
