import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';

const spendShape = require('@/assets/images/spoons/spend-shape.png');
const rechargeShape = require('@/assets/images/spoons/recharge-filled.png');
const emptyShape = require('@/assets/images/spoons/empty-shape.png');

export function SpoonArtwork({ state }: { state: 'spend' | 'recharge' | 'empty' }) {
  const { width } = useWindowDimensions();
  const size = Math.min(64, Math.max(40, Math.floor((width - 56) / 5)));
  const scale = size / 64;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.frame, { width: size, height: size }]}>
      <Image source={state === 'spend' ? spendShape : state === 'recharge' ? rechargeShape : emptyShape} style={[styles.shape, { width: size, height: size }, state !== 'recharge' && styles.rotate]} />
      {state === 'spend' && (
        <>
          <View style={[styles.eye, { left: 40 * scale, top: 25 * scale }]} />
          <View style={[styles.eye, { left: 52 * scale, top: 17 * scale }]} />
          <View style={[styles.smile, { left: 47 * scale, top: 22 * scale }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'relative' },
  shape: { resizeMode: 'contain' },
  rotate: { transform: [{ rotate: '-90deg' }] },
  eye: { position: 'absolute', width: 3, height: 3, borderRadius: 2, backgroundColor: '#251F1F' },
  smile: { position: 'absolute', width: 7, height: 5, borderBottomWidth: 1, borderColor: '#251F1F', borderRadius: 4, transform: [{ rotate: '-20deg' }] },
});
