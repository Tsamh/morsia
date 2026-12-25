// Pressable anime : le bouton se contracte a l appui et revient avec un leger
// rebond (ressort). Utilise pour tous les boutons de l app.
import { forwardRef, useRef, useState } from 'react';
import { Animated, GestureResponderEvent, Platform, Pressable, PressableProps, StyleProp, View, ViewStyle } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const NATIVE = Platform.OS !== 'web';

type State = { pressed: boolean; hovered: boolean };
type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((s: State) => StyleProp<ViewStyle>);
  scaleTo?: number; // echelle a l appui, 1 pour desactiver
};

export const PressableScale = forwardRef<View, Props>(function PressableScale(
  { style, scaleTo = 0.95, onPressIn, onPressOut, onHoverIn, onHoverOut, disabled, ...rest },
  ref,
) {
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const animate = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: NATIVE,
      // Contraction rapide et seche, retour souple avec un petit rebond
      speed: to === 1 ? 18 : 50,
      bounciness: to === 1 ? 10 : 0,
    }).start();

  const resolved = typeof style === 'function' ? style({ pressed, hovered }) : style;

  return (
    <AnimatedPressable
      ref={ref}
      {...rest}
      disabled={disabled}
      onPressIn={(e: GestureResponderEvent) => {
        setPressed(true);
        if (scaleTo !== 1) animate(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setPressed(false);
        if (scaleTo !== 1) animate(1);
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        setHovered(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setHovered(false);
        onHoverOut?.(e);
      }}
      style={[resolved, { transform: [{ scale }] }]}
    />
  );
});
