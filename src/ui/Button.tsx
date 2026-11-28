import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useColors } from '../theme/useColors';

type Props = {
  title: string;
  subtitle?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

export function Button({ title, subtitle, onPress, variant = 'secondary', disabled, style, accessibilityLabel }: Props) {
  const c = useColors();
  const bg = variant === 'primary' ? c.accent : variant === 'secondary' ? c.surface : 'transparent';
  const ink = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.danger : c.ink;
  const border = variant === 'secondary' ? c.border : variant === 'danger' ? c.danger : 'transparent';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        variant === 'primary' && styles.primary,
        style,
      ]}
    >
      <View style={styles.inner}>
        <Text style={[styles.title, { color: ink }, variant === 'primary' && styles.titlePrimary]}>{title}</Text>
        {subtitle ? <Text style={[styles.sub, { color: ink }]}>{subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 18, justifyContent: 'center' },
  primary: { minHeight: 64, borderWidth: 0 },
  inner: { alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  titlePrimary: { fontSize: 19, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2, opacity: 0.85 },
});
