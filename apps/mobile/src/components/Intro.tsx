import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { colors } from '@kv/theme';
import { ArrowGlyph, GradientBox, Text, WhistleGlyph } from '@kv/ui';

let shown = false; // once per cold start
const WORD = 'Whistle-Up'.split('');
const SIZE = 132;

const skipByEnv = () => process.env.EXPO_PUBLIC_SKIP_INTRO === '1' && !(Platform.OS === 'web' && typeof window !== 'undefined' && window.location.search.includes('intro=1'));
export const shouldShowIntro = () => !shown && !skipByEnv();

function Letter({ ch, i, reduce }: { ch: string; i: number; reduce: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(reduce ? 0 : 620 + i * 45, withTiming(1, { duration: reduce ? 250 : 260, easing: Easing.out(Easing.cubic) })); }, [i, p, reduce]);
  const st = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 12 }] }));
  return <Animated.Text style={[{ fontSize: 34, fontWeight: '800', color: '#fff', letterSpacing: -0.5 }, st]}>{ch}</Animated.Text>;
}

function Ring({ delay }: { delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) })); }, [delay, p]);
  const st = useAnimatedStyle(() => ({ opacity: 0.45 * (1 - p.value), transform: [{ scale: 0.6 + p.value * 1.9 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 2, borderColor: '#fff' }, st]} />;
}

/** Animated opening (~1.6 s): whistle springs in, arrow shoots up with a trail, sound rings ripple, wordmark types in, then crossfades away. Tap to skip; reduce-motion gets a short static fade. */
export function Intro({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion(); const [gone, setGone] = useState(false); const done = useRef(false);
  const whistle = useSharedValue(reduce ? 1 : 0); const arrow = useSharedValue(reduce ? 1 : 0); const trail = useSharedValue(0); const tag = useSharedValue(0); const out = useSharedValue(1);
  const finish = (fast = false) => {
    if (done.current) return; done.current = true; shown = true;
    out.value = withTiming(0, { duration: fast ? 150 : 260 });
    setTimeout(() => { setGone(true); onDone(); }, fast ? 160 : 270);
  };
  useEffect(() => {
    if (reduce) { tag.value = withDelay(150, withTiming(1, { duration: 250 })); const t = setTimeout(() => finish(), 800); return () => clearTimeout(t); }
    whistle.value = withSpring(1, { damping: 9, stiffness: 160, mass: 0.7 });
    arrow.value = withDelay(260, withTiming(1, { duration: 320, easing: Easing.out(Easing.back(1.6)) }));
    trail.value = withDelay(260, withSequence(withTiming(1, { duration: 140 }), withTiming(0, { duration: 420 })));
    tag.value = withDelay(1000, withTiming(1, { duration: 300 }));
    const t = setTimeout(() => finish(), 1600);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const wst = useAnimatedStyle(() => ({ opacity: whistle.value, transform: [{ scale: 0.4 + whistle.value * 0.6 }] }));
  const ast = useAnimatedStyle(() => ({ opacity: arrow.value, transform: [{ translateX: (1 - arrow.value) * -14 }, { translateY: (1 - arrow.value) * 34 }] }));
  const tst = useAnimatedStyle(() => ({ opacity: trail.value * 0.8, transform: [{ translateX: (1 - arrow.value) * -14 }, { translateY: (1 - arrow.value) * 34 + 8 }] }));
  const tag_ = useAnimatedStyle(() => ({ opacity: tag.value, transform: [{ translateY: (1 - tag.value) * 6 }] }));
  const fade = useAnimatedStyle(() => ({ opacity: out.value }));
  if (gone) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 100 }, fade]} testID="intro">
      <Pressable style={{ flex: 1 }} onPress={() => finish(true)} accessibilityRole="button" accessibilityLabel="Whistle-Up. Tap to skip.">
        <GradientBox radius={0} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
          <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
            {reduce ? null : <><Ring delay={300} /><Ring delay={520} /></>}
            <Animated.View style={wst}><WhistleGlyph size={SIZE} /></Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, tst]} pointerEvents="none">
              <View style={{ position: 'absolute', left: SIZE * 0.5, top: SIZE * 0.4, width: 26, height: 4, borderRadius: 2, backgroundColor: '#FFB070', transform: [{ rotate: '-45deg' }] }} />
              <View style={{ position: 'absolute', left: SIZE * 0.4, top: SIZE * 0.33, width: 16, height: 3, borderRadius: 2, backgroundColor: '#FFB070', opacity: 0.7, transform: [{ rotate: '-45deg' }] }} />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, ast]}><ArrowGlyph size={SIZE} /></Animated.View>
          </View>
          <View style={{ flexDirection: 'row' }} accessibilityElementsHidden>{WORD.map((ch, i) => <Letter key={i} ch={ch} i={i} reduce={reduce} />)}</View>
          <Animated.View style={tag_}><Text variant="sm" weight={600} color="#DCE6F8">Train. Improve. Rise.</Text></Animated.View>
        </GradientBox>
      </Pressable>
    </Animated.View>
  );
}
