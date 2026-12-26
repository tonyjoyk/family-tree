import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lh, useLargeText, useTheme } from '@/theme';

import { Txt } from './Txt';

/**
 * Form parts from the kit, shared by the first run (O2 to O5) and the add form
 * (D2, O8): a field with its label and helper, the stated line ("He is with
 * us. Change"), the two-option toggle, the text link, and the step layout
 * (top bar with Back and "Step 2 of 4", a scrolling body, the button at the foot).
 * Every size comes from the theme and scales with the phone's text size.
 */

/** A text link: bold, underlined, at least 48 tall. */
export function TextLink({
  label,
  onPress,
  center,
  small,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  center?: boolean;
  small?: boolean;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={{ minHeight: t.targetSmall, justifyContent: 'center', alignSelf: center ? 'center' : 'flex-start' }}>
      <Txt variant={small ? 'secondary' : 'large'} bold underline style={center ? { textAlign: 'center' } : undefined}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** "Name the family uses (needed)": bold label, quiet tag, input with a heavy underline, helper, error. */
export function Field({
  label,
  tag,
  value,
  onChangeText,
  helper,
  error,
  autoFocus,
  inputProps,
}: {
  label: string;
  /** "(needed)", "(if you know it)". */
  tag?: string;
  value: string;
  onChangeText: (v: string) => void;
  helper?: string;
  error?: string | null;
  autoFocus?: boolean;
  inputProps?: TextInputProps;
}) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Txt variant="secondary" bold nativeID={`label-${label}`}>
        {label}
        {tag ? <Txt variant="secondary">{` ${tag}`}</Txt> : null}
      </Txt>
      <TextInput
        accessibilityLabel={tag ? `${label} ${tag}` : label}
        accessibilityHint={helper}
        value={value}
        onChangeText={onChangeText}
        autoFocus={autoFocus}
        autoCorrect={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...inputProps}
        style={[
          {
            fontFamily: t.font.family,
            fontSize: t.size.large,
            lineHeight: lh(t, t.size.large),
            color: t.color.text,
            borderBottomWidth: focused || error ? t.border.heavy : t.border.strong,
            borderBottomColor: t.color.border,
            paddingVertical: 8,
            minHeight: t.target,
          },
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
        ]}
      />
      {error ? (
        <View accessibilityLiveRegion="assertive" style={[styles.error, { borderLeftColor: t.color.text }]}>
          <Txt variant="body" bold>
            {error}
          </Txt>
        </View>
      ) : null}
      {helper ? (
        <Txt variant="secondary" style={{ marginTop: 6 }}>
          {helper}
        </Txt>
      ) : null}
    </View>
  );
}

/** Label for a group of controls: "Are you a son or a daughter? (if you want)". */
export function FieldLabel({ label, tag }: { label: string; tag?: string }) {
  return (
    <Txt variant="secondary" bold style={{ marginBottom: 6 }}>
      {label}
      {tag ? <Txt variant="secondary">{` ${tag}`}</Txt> : null}
    </Txt>
  );
}

/** Two options, one selected or neither (O2 Son / Daughter). Stacks at large text. */
export function Toggle<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T | null) => void;
  label: string;
}) {
  const t = useTheme();
  const stack = useLargeText();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.toggle, { flexDirection: stack ? 'column' : 'row', borderColor: t.color.border, borderRadius: t.radius, borderWidth: t.border.strong }]}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.label}
            // Tapping the selected option again clears it: neither is allowed.
            onPress={() => onChange(on ? null : o.value)}
            style={[
              styles.toggleItem,
              { minHeight: t.target, backgroundColor: on ? t.color.text : t.color.background },
              i > 0 && (stack ? { borderTopWidth: t.border.strong, borderTopColor: t.color.border } : { borderLeftWidth: t.border.strong, borderLeftColor: t.color.border }),
            ]}>
            <Txt variant="large" bold={on} color={on ? t.color.background : t.color.text} style={{ textAlign: 'center' }}>
              {on ? `✓ ${o.label}` : o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The stated line (kit `.stated`): "He is with us.  Change". */
export function StatedLine({ text, action = 'Change', onPress }: { text: string; action?: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${text} ${action}`}
      onPress={onPress}
      style={{ minHeight: t.target, justifyContent: 'center', marginTop: 8 }}>
      <Txt variant="large">
        {`${text}  `}
        <Txt variant="large" bold underline>
          {action}
        </Txt>
      </Txt>
    </Pressable>
  );
}

/** Top bar of a step: "‹ Back" on the left, "Step 2 of 4" on the right. No progress bar. */
export function StepBar({ step, onBack }: { step?: string | null; onBack?: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.stepbar, { borderBottomColor: t.color.border, paddingHorizontal: t.space.pad, minHeight: 56 }]}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ minHeight: t.targetSmall, justifyContent: 'center', marginLeft: -4 }}>
          <Txt variant="large" bold underline>
            ‹ Back
          </Txt>
        </Pressable>
      ) : (
        <View />
      )}
      {step ? <Txt variant="large">{step}</Txt> : null}
    </View>
  );
}

/**
 * A full step: optional top bar, a scrolling body, and the foot with one
 * filled button and an optional text link. The foot stays in view at any text
 * size; the body scrolls above it, so no field is ever hidden.
 */
export function StepLayout({
  top,
  children,
  foot,
  centerBody,
}: {
  top?: ReactNode;
  children: ReactNode;
  /** The filled button and text link. Null for a screen with no foot. */
  foot: ReactNode | null;
  /** The welcome screen: content sits in the middle when it fits. */
  centerBody?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: t.color.background, paddingTop: insets.top }}>
      {top}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[{ paddingHorizontal: t.space.pad, paddingBottom: 24 }, centerBody && { flexGrow: 1, justifyContent: 'center' }]}>
        {children}
      </ScrollView>
      {foot ? (
      <View
        style={{
          paddingHorizontal: t.space.pad,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 12),
          borderTopWidth: centerBody ? 0 : 1,
          borderTopColor: t.color.border,
          gap: 4,
        }}>
        {foot}
      </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** Title and helper at the top of a step (kit `.ob-title`, `.ob-help`). */
export function StepTitle({ title, helper }: { title: string; helper?: string | string[] }) {
  const lines = helper ? (Array.isArray(helper) ? helper : [helper]) : [];
  return (
    <View style={{ marginTop: 16, marginBottom: 8 }}>
      <Txt variant="display" accessibilityRole="header">
        {title}
      </Txt>
      {lines.map((l) => (
        <Txt key={l} variant="body" style={{ marginTop: 8 }}>
          {l}
        </Txt>
      ))}
    </View>
  );
}

/** Quiet line under a divider (kit `.ob-quiet`). */
export function QuietLine({ text, divider }: { text: string; divider?: boolean }) {
  const t = useTheme();
  return (
    <View style={divider ? { borderTopWidth: 1, borderTopColor: t.color.divider, marginTop: 20, paddingTop: 16 } : { marginTop: 16 }}>
      <Txt variant="secondary">{text}</Txt>
    </View>
  );
}

/** Group header in capitals: "DAD'S SIDE · <HOUSE> FAMILY" (kit `.group-head`). */
export function GroupHead({ title }: { title: string }) {
  const t = useTheme();
  return (
    <View style={{ borderBottomWidth: 1.5, borderBottomColor: t.color.border, paddingHorizontal: 8, paddingTop: 20, paddingBottom: 6, marginBottom: 8 }}>
      <Txt variant="secondary" bold accessibilityRole="header" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
        {title}
      </Txt>
    </View>
  );
}

/**
 * The D7 date input: Day, Month (1 to 12), Year, all optional. One per row at
 * large text.
 */
export interface DateParts {
  day: string;
  month: string;
  year: string;
}

export function DateFields({ label, tag, value, onChange, error }: { label: string; tag?: string; value: DateParts; onChange: (v: DateParts) => void; error?: string | null }) {
  const t = useTheme();
  const stack = useLargeText();
  const box = (key: keyof DateParts, title: string, grow: number, maxLength: number) => (
    <View key={key} style={stack ? undefined : { flexGrow: grow, flexBasis: 0, justifyContent: 'flex-end' }}>
      <Txt variant="secondary" bold>
        {title}
      </Txt>
      <TextInput
        accessibilityLabel={`${label}, ${title}`}
        value={value[key]}
        onChangeText={(v) => onChange({ ...value, [key]: v.replace(/[^0-9]/g, '') })}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={maxLength}
        style={[
          {
            fontFamily: t.font.family,
            fontSize: t.size.large,
            lineHeight: lh(t, t.size.large),
            color: t.color.text,
            borderBottomWidth: t.border.strong,
            borderBottomColor: t.color.border,
            paddingVertical: 8,
            minHeight: t.target,
          },
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
        ]}
      />
    </View>
  );
  return (
    <View style={styles.field}>
      <FieldLabel label={label} tag={tag} />
      <View style={{ flexDirection: stack ? 'column' : 'row', gap: 16 }}>
        {box('day', 'Day', 1, 2)}
        {box('month', 'Month (1 to 12)', 2, 2)}
        {box('year', 'Year', 1.4, 4)}
      </View>
      {error ? (
        <View accessibilityLiveRegion="assertive" style={[styles.error, { borderLeftColor: t.color.text }]}>
          <Txt variant="body" bold>
            {error}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** Back that works after a restart too: pop if there is a screen below, else open the step before. */
export function goBackTo(href: string) {
  if (router.canGoBack()) router.back();
  else router.replace(href as never);
}

const styles = StyleSheet.create({
  field: { marginTop: 16 },
  error: { borderLeftWidth: 4, paddingLeft: 8, marginTop: 8 },
  toggle: { overflow: 'hidden' },
  toggleItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  stepbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, gap: 12, flexWrap: 'wrap' },
});
