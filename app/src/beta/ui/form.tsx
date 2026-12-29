import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';

import type { DateInput } from '@/beta/model/ageBirth';
import { MONTHS } from '@/beta/model/dates';
import { codeDigits } from '@/beta/model/manyTrees';
import { textStyle, useLargeText, useVeedu } from '@/theme/veedu';

import { Button, Icon, Txt, useBreakable } from './kit';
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
  const breakable = useBreakable();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder ?? 'not chosen'}. Change`}
      onPress={onPress}
      style={[
        styles.select,
        // 12 above and below the text, as a Text field: the same height at every text size (UX audit F2).
        { minHeight: t.size.field, paddingVertical: 12, borderRadius: t.radius.field, borderWidth: t.border.control, borderColor: t.color.border, paddingHorizontal: compact ? 12 : 16, backgroundColor: t.color.bg },
      ]}>
      {/* A long family name breaks between syllables at large text, so the chevron never runs off the side (8.3). */}
      <Txt variant="body" color={value ? t.color.ink : t.color.inkPlaceholder} style={{ flex: 1, minWidth: 0, fontSize: Math.round(18 * t.textScale), lineHeight: Math.round(24 * t.textScale) }} numberOfLines={2}>
        {breakable(value ?? placeholder ?? '')}
      </Txt>
      <Icon name="down" size={Math.min(32, Math.round(20 * t.textScale))} />
    </Pressable>
  );
}

export { emptyDate, type DateInput } from '@/beta/model/ageBirth';

/**
 * Day, Month, Year in one row (stacked at large text). `yearLabel` names the year box ("Year (if
 * known)" in the date-of-birth sheet); `stackUnder` stacks the row on screens narrower than that.
 */
export function DateFields({
  value,
  onChange,
  label,
  invalid,
  yearLabel = 'Year',
  stackUnder = 300,
}: {
  value: DateInput;
  onChange: (v: DateInput) => void;
  label: string;
  invalid?: boolean;
  yearLabel?: string;
  stackUnder?: number;
}) {
  const t = useVeedu();
  const { width } = useWindowDimensions();
  const large = useLargeText() || width < stackUnder;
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
      <View style={large ? undefined : { width: yearLabel === 'Year' ? 96 : 120 }}>
        {small(yearLabel)}
        <Input
          label={`${label}: ${yearLabel.toLowerCase()}`}
          value={value.year}
          onChangeText={(y) => onChange({ ...value, year: y.replace(/\D/g, '').slice(0, 4) })}
          keyboardType="number-pad"
          inputMode="numeric"
          invalid={invalid}
          maxLength={4}
          placeholder={yearLabel === 'Year' ? undefined : 'Year'}
        />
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

/**
 * Age or date of birth (option A, design/wireframes/age-dob/; RULES.md 8.7): "Age" | or | "Date of
 * birth", two equal boxes. The age is typed straight in ("Years", then "70 years"); the date box
 * opens the date sheet. They stack (Age, or, Date of birth) at large text and under 370 wide, where
 * "Day, month" would not fit on one line in half the row. No hint line under the pair (Tony, 28 Dec 2026).
 */
export function AgeOrBirth({
  age,
  onAgeChange,
  dateText,
  dateWords,
  onOpenDate,
  invalid,
  onAgeBlur,
  ageLocked,
}: {
  age: string;
  onAgeChange: (raw: string) => void;
  /** Leaving the box: the form decides then whether a different age clears the year (code review M1). */
  onAgeBlur?: () => void;
  /** In memory with a birth year: the age comes from the date and can't be typed (code review M1). */
  ageLocked?: boolean;
  /** The short date in the box ("14 Aug 1956"), or null for none. */
  dateText: string | null;
  /** The same date in full words, for screen readers ("14 August 1956"). */
  dateWords: string;
  onOpenDate: () => void;
  invalid?: boolean;
}) {
  const t = useVeedu();
  const large = useLargeText();
  const { width } = useWindowDimensions();
  const stack = large || width < 370;
  const fontSize = Math.round(18 * t.textScale);
  const lineHeight = Math.round(24 * t.textScale);
  // Side by side, each half is wrapped in a plain View: a padded box's flex basis differs on the web, and the halves must match.
  const half = stack ? { marginTop: 8 } : { flex: 1, flexBasis: 0, minWidth: 0 };
  const label = (s: string) => (
    <Txt variant="label" style={stack ? undefined : { flex: 1, flexBasis: 0, minWidth: 0 }}>
      {s}
    </Txt>
  );
  const or = (
    <Txt variant="body" weight="semibold" color={t.color.inkMuted} style={stack ? { marginTop: 12 } : { width: 20, textAlign: 'center' }} aria-hidden>
      or
    </Txt>
  );
  const ageBox = (
    <View style={[half, { justifyContent: 'center' }]}>
      <Input
        label="Age in years"
        value={age}
        onChangeText={onAgeChange}
        onBlur={onAgeBlur}
        editable={!ageLocked}
        aria-disabled={ageLocked || undefined}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={3}
        invalid={invalid}
        placeholder={ageLocked ? 'From the date' : 'Years'}
        style={{ marginTop: 0, paddingRight: age ? Math.round(64 * t.textScale) : 16 }}
      />
      {age ? (
        // "70 years": the unit sits inside the box, after the number (wireframe a2); the box's name already says it.
        <View pointerEvents="none" aria-hidden style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
          <Txt variant="body" color={t.color.inkMuted} style={{ fontSize, lineHeight }}>
            {age === '1' ? 'year' : 'years'}
          </Txt>
        </View>
      ) : null}
    </View>
  );
  const dateBox = (
    <View style={half}>
      <DateBox label="Date of birth" text={dateText} words={dateWords} placeholder="Day, month" onPress={onOpenDate} />
    </View>
  );
  if (stack) {
    return (
      <View style={{ marginTop: 24 }}>
        {label('Age')}
        {ageBox}
        {or}
        <View style={{ marginTop: 12 }}>{label('Date of birth')}</View>
        {dateBox}
      </View>
    );
  }
  return (
    <View style={{ marginTop: 24 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {label('Age')}
        <View style={{ width: 20 }} />
        {label('Date of birth')}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
        {ageBox}
        {or}
        {dateBox}
      </View>
    </View>
  );
}

/**
 * "Annie's date of birth" (option A, frame a3): Day, Month, "Year (if known)", the line the person
 * page will read ("Birthday 14 August"), then Done, the sheet's one black button (RULES.md 1.1).
 * It works on a copy: Done checks and keeps it, Close (×) leaves the date as it was.
 */
export function BirthSheet({
  visible,
  title,
  value,
  onChange,
  echo,
  error,
  onDone,
  onClose,
  field = 'Date of birth',
}: {
  /** The date's name for screen readers on its boxes ("Ormma day: day"). */
  field?: string;
  visible: boolean;
  title: string;
  value: DateInput;
  onChange: (v: DateInput) => void;
  echo: string | null;
  error: string | null;
  onDone: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <DateFields label={field} value={value} onChange={onChange} invalid={!!error} yearLabel="Year (if known)" stackUnder={360} />
      {error ? <ErrorText text={error} /> : echo ? <Echo text={echo} /> : null}
      <View style={{ marginTop: 24, marginBottom: 8 }}>
        <Button label="Done" onPress={onDone} />
      </View>
    </Sheet>
  );
}

/**
 * A date shown in a box that looks like a Text field but is a button, opening the date sheet
 * (Date of birth, age-dob A; Ormma day, RULES 8.11). Screen readers hear "Ormma day: 1 October 2019.
 * Change" or "…: not added. Add".
 */
export function DateBox({ label, text, words, placeholder, onPress, invalid }: { label: string; text: string | null; words: string; placeholder: string; onPress: () => void; invalid?: boolean }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text ? words : 'not added'}. ${text ? 'Change' : 'Add'}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.select,
        {
          minHeight: t.size.field,
          borderRadius: t.radius.field,
          borderWidth: invalid ? t.border.selected : t.border.control,
          borderColor: invalid ? t.color.danger : t.color.border,
          paddingLeft: 16,
          paddingRight: 12,
          paddingVertical: 8,
          gap: 6,
          backgroundColor: pressed ? t.color.surface : t.color.bg,
        },
      ]}>
      <Txt variant="body" color={text ? t.color.ink : t.color.inkPlaceholder} style={{ flex: 1, fontSize: Math.round(18 * t.textScale), lineHeight: Math.round(24 * t.textScale) }}>
        {text ?? placeholder}
      </Txt>
      {text ? null : <Icon name="cal" size={20} color={t.color.ink} />}
    </Pressable>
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
