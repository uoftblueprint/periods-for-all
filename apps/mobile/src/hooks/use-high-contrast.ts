import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export function useHighContrast() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(prefers-contrast: more), (forced-colors: active)');
      const update = () => setEnabled(query.matches);
      query.addEventListener('change', update);
      update();
      return () => query.removeEventListener('change', update);
    }
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') return;
    let awaitingInitialValue = true;
    const android = Platform.OS === 'android';
    const subscription = AccessibilityInfo.addEventListener(
      android ? 'highTextContrastChanged' : 'darkerSystemColorsChanged',
      value => {
        awaitingInitialValue = false;
        setEnabled(value);
      },
    );
    const initial = android ? AccessibilityInfo.isHighTextContrastEnabled() : AccessibilityInfo.isDarkerSystemColorsEnabled();
    initial.then(value => { if (awaitingInitialValue) setEnabled(value); }, () => {});
    return () => {
      awaitingInitialValue = false;
      subscription.remove();
    };
  }, []);
  return enabled;
}
