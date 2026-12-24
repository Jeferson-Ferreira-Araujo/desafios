import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  children: ReactNode;
  /** fixed content above the scroll area (headers, tabs). */
  header?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** apply top safe-area inset (default true). Set false when a nav header exists. */
  safeTop?: boolean;
  contentStyle?: ViewStyle;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** overlay pinned to the viewport (e.g. a FAB), not scrolled with content. */
  floating?: ReactNode;
}

export function Screen({
  children,
  header,
  scroll = true,
  padded = true,
  safeTop = true,
  contentStyle,
  onRefresh,
  refreshing,
  floating,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const pad: ViewStyle = {
    paddingHorizontal: padded ? spacing(4) : 0,
    paddingTop: header ? spacing(1) : spacing(2),
    paddingBottom: insets.bottom + spacing(12),
  };

  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[pad, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: safeTop ? insets.top : 0 }}>
      {header ? <View style={{ paddingHorizontal: spacing(4) }}>{header}</View> : null}
      {body}
      {floating ? (
        <View style={{ position: 'absolute', right: spacing(4), bottom: insets.bottom + spacing(4) }}>
          {floating}
        </View>
      ) : null}
    </View>
  );
}
