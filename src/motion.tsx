// Animations d apparition : fondu avec glissement, en cascade grace au delai.
import { ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleProp, ViewStyle } from 'react-native';

export const NATIVE = Platform.OS !== 'web';
export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1); // sortie douce, facon interfaces modernes

type Props = {
  children: ReactNode;
  delay?: number; // ms, pour echelonner les elements d une page
  from?: number; // decalage vertical de depart en px
  fromX?: number; // decalage horizontal de depart en px
  duration?: number;
  style?: StyleProp<ViewStyle>;
};

export function FadeIn({ children, delay = 0, from = 14, fromX = 0, duration = 460, style }: Props) {
  const p = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.timing(p, { toValue: 1, duration, delay, easing: EASE_OUT, useNativeDriver: NATIVE });
    anim.start();
    return () => anim.stop();
  }, [p, delay, duration]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: p,
          transform: [
            { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) },
            { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [fromX, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Delai d un element selon sa position dans la page.
export const stagger = (index: number, step = 70) => 60 + index * step;
