import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Colors, ControlSize } from '../constants/theme';
import type { AppButtonProps } from '../foundation/contracts';

/**
 * The shared button. Without `selected` it is an action button; with `selected` it is a
 * choice chip (selected chips get a thicker border and a ✓). Sizes come from ControlSize (S4-08).
 * Labels wrap instead of being cut off at large text sizes. Keyboard focus shows an outline,
 * separate from the selected border, so the two states never look alike.
 */
export function AppButton({ label, onPress, disabled = false, busy = false, selected, appearance }: AppButtonProps) {
    const colors = appearance?.colors ?? Colors.light;
    const fontScale = appearance?.fontScale ?? 1;
    const isChoice = selected !== undefined;
    const [focused, setFocused] = useState(false);
    const labelStyle = { color: colors.text, fontSize: ControlSize.labelSize * fontScale, textAlign: 'center' as const };
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || busy}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: disabled || busy, busy, selected }}
            aria-busy={busy}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={({ pressed }) => ({
                minHeight: isChoice ? ControlSize.chipMinHeight : ControlSize.buttonMinHeight,
                minWidth: ControlSize.minTouchTarget,
                maxWidth: '100%',
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: isChoice ? ControlSize.chipPaddingHorizontal : ControlSize.paddingHorizontal,
                paddingVertical: ControlSize.paddingVertical,
                borderRadius: ControlSize.radius,
                borderWidth: selected ? ControlSize.selectedBorderWidth : ControlSize.borderWidth,
                borderColor: selected ? colors.text : colors.textSecondary,
                backgroundColor: selected ? colors.backgroundSelected : colors.backgroundElement,
                opacity: disabled || busy ? 0.5 : pressed ? 0.75 : 1,
                outlineWidth: focused ? ControlSize.focusOutlineWidth : 0,
                outlineColor: colors.text,
                outlineOffset: ControlSize.focusOutlineOffset,
                outlineStyle: 'solid',
            })}
        >
            <View style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%' }}>
                {/* The ✓ is visual only; screen readers already announce "selected". */}
                {selected && <Text accessible={false} importantForAccessibility="no" style={labelStyle}>✓ </Text>}
                <Text style={[labelStyle, { flexShrink: 1 }]}>{label}</Text>
            </View>
        </Pressable>
    );
}

export default AppButton;
