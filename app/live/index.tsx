import { useCallback, useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Pressable, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Button, Icon, Text } from '@/components/ui';
import { LiveViewer } from '@/features/live/LiveViewer';
import { liveClient } from '@/features/live/liveClient';
import type { LiveSession } from '@/features/live/types';
import { spacing } from '@/theme';

const { height: SCREEN_H } = Dimensions.get('window');

export default function LivePager() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { start } = useLocalSearchParams<{ start?: string }>();

  const [lives, setLives] = useState<LiveSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      liveClient.listLives().then((l) => {
        if (!alive) return;
        setLives(l);
        setLoaded(true);
        if (start) {
          const i = l.findIndex((x) => x.id === start);
          if (i >= 0) setActiveIdx(i);
        }
      });
      return () => {
        alive = false;
      };
    }, [start]),
  );

  const initialIndex = useMemo(() => {
    if (!start) return 0;
    const i = lives.findIndex((x) => x.id === start);
    return i >= 0 ? i : 0;
  }, [start, lives]);

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current;
  const onViewable = useRef(({ viewableItems }: { viewableItems: { index: number | null }[] }) => {
    const idx = viewableItems[0]?.index;
    if (idx != null) setActiveIdx(idx);
  }).current;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/community'));

  if (loaded && lives.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', padding: spacing(6), gap: spacing(4) }}>
        <StatusBar style="light" />
        <Text style={{ fontSize: 44 }}>📡</Text>
        <Text variant="title" tone="onPrimary" style={{ textAlign: 'center' }}>
          Ninguém ao vivo agora
        </Text>
        <Text variant="body" style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center' }}>
          Que tal ser a primeira pessoa a transmitir um desafio?
        </Text>
        <Button label="Fazer um live" icon="videocam" onPress={() => router.replace('/live/start')} />
        <Pressable onPress={close} hitSlop={10}>
          <Text tone="onPrimary" style={{ opacity: 0.6 }}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <FlatList
        data={lives}
        keyExtractor={(l) => l.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={SCREEN_H}
        decelerationRate="fast"
        initialScrollIndex={initialIndex}
        getItemLayout={(_, index) => ({ length: SCREEN_H, offset: SCREEN_H * index, index })}
        viewabilityConfig={viewabilityConfig}
        onViewableItemsChanged={onViewable}
        renderItem={({ item, index }) => (
          <View style={{ height: SCREEN_H }}>
            <LiveViewer session={item} isActive={index === activeIdx} onClose={close} />
          </View>
        )}
      />
      {lives.length > 1 && (
        <View style={{ position: 'absolute', top: insets.top + spacing(2), alignSelf: 'center', flexDirection: 'row', gap: 4 }}>
          {lives.map((l, i) => (
            <View
              key={l.id}
              style={{ width: i === activeIdx ? 16 : 6, height: 3, borderRadius: 2, backgroundColor: i === activeIdx ? '#fff' : 'rgba(255,255,255,0.4)' }}
            />
          ))}
        </View>
      )}
      <View style={{ position: 'absolute', bottom: insets.bottom + spacing(2), alignSelf: 'center' }}>
        <Icon name="chevron-up" size={16} color="rgba(255,255,255,0.4)" />
      </View>
    </View>
  );
}
