import { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';

interface Floater {
  id: string;
  emoji: string;
  x: number;
  anim: Animated.Value;
}

/**
 * Imperative-ish: parent calls `ref.current.push(emoji)`. Each emoji rises,
 * drifts and fades, then removes itself.
 */
export interface FloatingReactionsHandle {
  push: (emoji: string) => void;
}

export function FloatingReactions({ innerRef }: { innerRef: React.MutableRefObject<FloatingReactionsHandle | null> }) {
  const [items, setItems] = useState<Floater[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    innerRef.current = {
      push: (emoji: string) => {
        const id = `f${counter.current++}`;
        const anim = new Animated.Value(0);
        const floater: Floater = { id, emoji, x: 10 + Math.random() * 40, anim };
        setItems((prev) => [...prev.slice(-14), floater]);
        Animated.timing(anim, { toValue: 1, duration: 2600, useNativeDriver: true }).start(() => {
          setItems((prev) => prev.filter((f) => f.id !== id));
        });
      },
    };
  }, [innerRef]);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: 0, width: 90, height: 320 }}>
      {items.map((f) => (
        <Animated.Text
          key={f.id}
          style={{
            position: 'absolute',
            bottom: 0,
            right: f.x,
            fontSize: 26,
            opacity: f.anim.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: f.anim.interpolate({ inputRange: [0, 1], outputRange: [0, -280] }) },
              { translateX: f.anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -18, 8] }) },
              { scale: f.anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.2, 0.9] }) },
            ],
          }}
        >
          {f.emoji}
        </Animated.Text>
      ))}
    </View>
  );
}
