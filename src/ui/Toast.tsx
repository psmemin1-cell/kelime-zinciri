import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useColors } from '../theme/useColors';

export function Toast({ text, id }: { text: string; id: number }) {
  const c = useColors();
  return (
    <View pointerEvents="none" style={styles.layer}>
      <Animated.View
        key={id}
        entering={FadeIn.duration(120)}
        exiting={FadeOut.duration(200)}
        style={[styles.toast, { backgroundColor: c.toastBg }]}
        accessibilityLiveRegion="assertive"
        accessibilityRole="alert"
      >
        <Text style={[styles.text, { color: c.toastInk }]}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 8, left: 0, right: 0, alignItems: 'center', zIndex: 10 },
  toast: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  text: { fontSize: 15, fontWeight: '700' },
});
