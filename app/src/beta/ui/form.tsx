import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';

import { MONTHS } from '@/beta/model/dates';
import { codeDigits } from '@/beta/model/manyTrees';
import { textStyle, useLargeText, useVeedu } from '@/theme/veedu';

import { Icon, Txt } from './kit';
import { Sheet, SheetRow } from './overlay';

/** Label, optional hint, then the control, then an error. */
export function FieldBlock({ label, hint, error, children, first }: { label: string; hint?: string; error?: string | null; children: ReactNode; first?: boolean }) {
  const t = useVeedu();
  return (
    <View style={{ marginTop: first ? 16 : 24 }}>
      <Txt variant="label">{label}</Txt>
      {hint ? (
        <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 2 }}>
          {hint}
        </Txt>
      ) : null}
      {children}
      {error ? <ErrorText text={error} /> : null}
    </View>
  );
}

export function ErrorText({ text }: { text: string }) {
  const t = useVeedu();
  return (
    // The message starts with the alert icon, so the error never rests on colour alone (DESIGN.md Text field, RULES 7.2).
    <View accessibilityLiveRegion="assertive" aria-live="assertive" style={[styles.error, { flexDirection: 'row', alignItems: 'flex-start', gap: 8 }]}>
      <Icon name="alert" size={20} color={t.color.danger} style={{ marginTop: 1 }} />
      <Txt variant="meta" weight="semibold" color={t.color.danger} style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

/** A text input: white, 1.5px border, radius 8; 2px ink border and a blue ring on focus. */
export function Input({ invalid, label, style, ...rest }: TextInputProps & { invalid?: boolean; label: string; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const t = useVeedu();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      accessibilityLabel={label}
      aria-invalid={invalid}
      placeholderTextColor={t.color.inkPlaceholder}
      autoCorrect={false}
      {...rest}
      onFocus={(e) => {
        setFocused(true);
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        rest.onBlur?.(e);
      }}
      style={[
        textStyle(t, 'body'),
        {
          fontSize: Math.round(18 * t.textScale),
          lineHeight: Math.round(24 * t.textScale),
          color: t.color.ink,
          backgroundColor: t.color.bg,
          minHeight: t.size.field,
          marginTop: 8,
          paddingHorizontal: focused ? 15.5 : 16,
          paddingVertical: 12,
          borderRadius: t.radius.field,
          borderWidth: focused || invalid ? t.border.selected : t.border.control,
          borderColor: invalid ? t.color.danger : focused ? t.color.borderStrong : t.color.border,
        },
        Platform.OS === 'web' ? ({ outlineStyle: 'none', boxShadow: focused ? `0 0 0 2px ${t.color.bg}, 0 0 0 5px ${t.color.focus}` : 'none' } as object) : null,
        style,
      ]}
    />
  );
}

/**
 * The family code: the standard Text field with the number keypad, large spaced numerals, numbers
 * only and 5 at most (pasted spaces and dashes are dropped), focused on arrival, never filled in.
 */
export function CodeInput({ label, value, onChange, onSubmit, invalid }: { label: string; value: string; onChange: (v: string) => void; onSubmit: () => void; invalid?: boolean }) {
  const t = useVeedu();
  return (
    <Input
      label={label}
      value={value}
      onChangeText={(v) => onChange(codeDigits(v))}
      autoFocus
      keyboardType="number-pad"
      inputMode="numeric"
      autoComplete="off"
      returnKeyType="go"
      onSubmitEditing={onSubmit}
      invalid={invalid}
      style={{ fontSize: Math.round(24 * t.textScale), lineHeight: Math.round(32 * t.textScale), letterSpacing: 6, fontVariant: ['tabular-nums'] }}
    />
  );
}

/** Rows of fields stack at large text, and on very narrow screens such as a phone at 200% browser zoom (QA BUG-4). */
function useStacked(): boolean {
  const large = useLargeText();
  const { width } = useWindowDimensions();
  return large || width < 300;
}

/** Two choices side by side (Man / Woman, With us / In memory). Stacks at large text. */
export function ChoicePair<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void; label: string }) {
  const t = useVeedu();
  const stack = useStacked();
  return (
    <View accessibilityRole="radiogroup" aria-label={label} style={[styles.pair, { flexDirection: stack ? 'column' : 'row' }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.value)}
            style={[
              styles.choice,
              {
                minHeight: t.size.button,
                borderRadius: t.radius.field,
                borderWidth: on ? t.border.selected : t.border.control,
                borderColor: on ? t.color.ink : t.color.border,
                paddingHorizontal: on ? 13.5 : 14,
              },
            ]}>
            <View style={[styles.radio, { borderColor: on ? t.color.ink : t.color.border, borderWidth: on ? 7 : t.border.control }]} />
            <Txt variant="body" weight={on ? 'bold' : 'medium'} style={{ flexShrink: 1 }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A field that opens a sheet of choices (Month, Family). */
export function SelectButton({ label, value, placeholder, onPress, compact }: { label: string; value: string | null; placeholder?: string; onPress: () => void; compact?: boolean }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder ?? 'not chosen'}. Change`}
      onPress={onPress}
      style={[
        styles.select,
        { minHeight: t.size.field, borderRadius: t.radius.field, borderWidth: t.border.control, borderColor: t.color.border, paddingHorizontal: compact ? 12 : 16, backgroundColor: t.color.bg },
      ]}>
      <Txt variant="body" color={value ? t.color.ink : t.color.inkPlaceholder} style={{ flex: 1, fontSize: Math.round(18 * t.textScale), lineHeight: Math.round(24 * t.textScale) }} numberOfLines={2}>
        {value ?? placeholder ?? ''}
      </Txt>
      <Icon name="down" size={20} />
    </Pressable>
  );
}

export interface DateInput {
  day: string;
  month: number | null;
  year: string;
}

export const emptyDate: DateInput = { day: '', month: null, year: '' };

/** Day, Month, Year in one row (stacked at large text). */
export function DateFields({ value, onChange, label, invalid }: { value: DateInput; onChange: (v: DateInput) => void; label: string; invalid?: boolean }) {
  const t = useVeedu();
  const large = useStacked();
  const [monthOpen, setMonthOpen] = useState(false);
  const small = (s: string) => (
    <Txt variant="meta" weight="semibold" color={t.color.inkMuted} style={{ fontSize: Math.round(15 * t.textScale), marginTop: 8 }}>
      {s}
    </Txt>
  );
  return (
    <View style={[styles.row3, { flexDirection: large ? 'column' : 'row' }]}>
      <View style={large ? undefined : { width: 76 }}>
        {small('Day')}
        <Input label={`${label}: day`} value={value.day} onChangeText={(d) => onChange({ ...value, day: d.replace(/\D/g, '').slice(0, 2) })} keyboardType="number-pad" inputMode="numeric" invalid={invalid} maxLength={2} />
      </View>
      <View style={large ? undefined : { flex: 1 }}>
        {small('Month')}
        <View style={{ marginTop: 8 }}>
          <SelectButton label={`${label}: month`} value={value.month ? MONTHS[value.month - 1] : null} placeholder="Month" onPress={() => setMonthOpen(true)} compact />
        </View>
      </View>
      <View style={large ? undefined : { width: 96 }}>
        {small('Year')}
        <Input label={`${label}: year`} value={value.year} onChangeText={(y) => onChange({ ...value, year: y.replace(/\D/g, '').slice(0, 4) })} keyboardType="number-pad" inputMode="numeric" invalid={invalid} maxLength={4} />
      </View>
      <Sheet visible={monthOpen} title="Choose the month" onClose={() => setMonthOpen(false)}>
        {value.month ? (
          <SheetRow
            title="No month"
            onPress={() => {
              onChange({ ...value, month: null });
              setMonthOpen(false);
            }}
          />
        ) : null}
        {/* A grid, so all twelve months show at once (QA walkthrough issue 9). */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 8, paddingBottom: 8 }}>
          {MONTHS.map((m, i) => {
            const on = value.month === i + 1;
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityLabel={m}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  onChange({ ...value, month: i + 1 });
                  setMonthOpen(false);
                }}
                style={({ pressed }) => ({
                  width: large ? '48%' : '31.5%',
                  minHeight: t.size.target,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: t.radius.sm,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? t.color.ink : t.color.hairline,
                  backgroundColor: pressed ? t.color.surface : t.color.bg,
                  paddingVertical: 8,
                })}>
                <Txt variant="body" weight={on ? 'bold' : 'medium'}>
                  {m}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

/** The echo line under a date: "✓ 9 March 1993". */
export function Echo({ text }: { text: string }) {
  const t = useVeedu();
  return (
    <View style={styles.echo}>
      <Icon name="check" color={t.color.accentInk} size={18} strokeWidth={2.5} />
      <Txt variant="meta" weight="semibold" color={t.color.accentInk}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { marginTop: 8 },
  pair: { gap: 8, marginTop: 8 },
  choice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  radio: { width: 22, height: 22, borderRadius: 11 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row3: { gap: 8 },
  echo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
});
