import { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Icon, Text } from '@/components/ui';
import { LIVE_VIDEO_ENABLED } from './liveClient';
import { spacing } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  role: 'host' | 'viewer';
  hostName: string;
  hostAvatarUrl?: string;
  hostAvatarEmoji?: string;
  active: boolean;
}

/**
 * The one place video lives. Host sees their own camera (works in Expo Go).
 * Viewers get a branded placeholder until a streaming provider is wired in a
 * dev build (set EXPO_PUBLIC_LIVE_VIDEO_PROVIDER and implement here).
 */
export function LiveVideoSurface({ role, hostName, hostAvatarUrl, hostAvatarEmoji, active }: Props) {
  const { gradients } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (role === 'viewer') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0, duration: 1400, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
  }, [role, pulse]);

  // ---- HOST: real camera preview ----
  if (role === 'host') {
    if (!permission) {
      return <View style={{ flex: 1, backgroundColor: '#000' }} />;
    }
    if (!permission.granted) {
      return (
        <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', gap: spacing(3) }}>
          <Icon name="videocam-off" size={40} color="#fff" />
          <Text tone="onPrimary" style={{ opacity: 0.8 }}>
            Precisamos da câmera para transmitir
          </Text>
          <Pressable
            onPress={requestPermission}
            style={{ backgroundColor: '#fff', borderRadius: 999, paddingVertical: spacing(2.5), paddingHorizontal: spacing(5) }}
          >
            <Text tone="primary" variant="heading">
              Permitir câmera
            </Text>
          </Pressable>
        </View>
      );
    }
    return active ? (
      <CameraView style={{ flex: 1 }} facing="front" mode="video" />
    ) : (
      <View style={{ flex: 1, backgroundColor: '#000' }} />
    );
  }

  // ---- VIEWER: placeholder (real playback needs a dev build) ----
  return (
    <LinearGradient colors={gradients.celebrate} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing(4) }}>
      <Animated.View
        style={{
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }],
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }),
        }}
      >
        <Avatar url={hostAvatarUrl} emoji={hostAvatarEmoji} name={hostName} size={104} ring />
      </Animated.View>
      <Text variant="heading" tone="onPrimary">
        {hostName} está ao vivo
      </Text>
      {!LIVE_VIDEO_ENABLED && (
        <Text variant="caption" style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', paddingHorizontal: spacing(8) }}>
          O vídeo ao vivo abre no app instalado. Chat, reações e contagem de
          espectadores já funcionam aqui.
        </Text>
      )}
    </LinearGradient>
  );
}
