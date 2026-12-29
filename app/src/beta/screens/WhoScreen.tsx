import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, View, type TextInput } from 'react-native';

import { plainText, realName } from '@/beta/model/labels';
import { homeFamily, landingFamily } from '@/beta/model/me';
import { whoList, whoSearch, type WhoRow } from '@/beta/model/who';
import { useVeedu } from '@/theme/veedu';

import { addHref, goBack, landOnFamily, treeHref, whoHref } from '../nav';
import { getToday } from '../today';
import { Screen, TopBar, useDocumentTitle } from '../ui/chrome';
import { Input } from '../ui/form';
import { track } from '../metrics';
import { chooseMe, passMe, readMe } from '../ui/me';
import { Button, GroupHeader, Icon, PersonRow, Txt } from '../ui/kit';
import { TreeGate, useParam, type TreeCtx } from './common';

/**
 * "Which one is you?" (your-families-step1.md, 5.2; frames `e2-who`, `e2-search-v2`, `e2-none`,
 * `s3-who-200`). Asked once per tree on a phone, and from "I'm not Rosa" / "I'm not Elsa". Tapping
 * a person chooses at once; the next page says "Hello Elsa." with "I'm not Elsa", the way back.
 * No black button. "Not here? Add your name" is pinned to the bottom while the field is empty (RULES
 * Exceptions, owner 29 Dec 2026).
 */
export function WhoScreen() {
  return <TreeGate>{(ctx) => <Who {...ctx} />}</TreeGate>;
}

const TITLE_ID = 'who-title';

function Who({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const navigation = useNavigation();
  const entry = useParam('entry') === '1';
  const treeName = state.view!.tree.name;
  const [q, setQ] = useState('');
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  /** She chose, passed or went to add herself: leaving is not "passing" then. */
  const done = useRef(false);
  useDocumentTitle('Which one is you?');
  const groups = whoList(index, treeName, getToday());
  const typed = q.trim();
  const results = whoSearch(groups, typed);
  // Announced once the list settles, not on each letter.
  const [said, setSaid] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setSaid(!typed ? '' : results.length ? `${results.length === 1 ? '1 person' : `${results.length} people`} found` : `No one called "${typed}" in this tree yet.`), 500);
    return () => clearTimeout(id);
  }, [typed, results.length]);

  // Focus lands on the title, not the field, so the keyboard does not cover the names (7).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.getElementById(TITLE_ID);
    el?.setAttribute('tabindex', '-1');
    el?.focus({ preventScroll: true });
  }, []);
  // Usage count (success-metrics.md, flow 11): shown; answered and "Not now" below; closed is the rest.
  useEffect(() => {
    track('who_shown');
  }, []);
  // Asked on opening the tree and left by the phone's Back: the same as "Not now" (section 4).
  useEffect(
    () => () => {
      if (entry && !done.current && !readMe(key)?.asked) passMe(key);
    },
    [entry, key],
  );

  const pick = (row: WhoRow) => {
    done.current = true;
    track('who_answered');
    const name = row.person.calledName;
    const me = chooseMe(key, row.person.id);
    const claim = `claim-${Date.now()}`;
    // The live status line, with "I'm not Elsa" where Undo sits; no timer (5.3).
    store.showUndo({ text: `Hello ${name}.`, label: `I'm not ${name}`, action: `I'm not ${name}`, page: claim }, () => router.push(whoHref(key)));
    landOnFamily(navigation, key, landingFamily(index, treeName, me), claim);
  };
  const notNow = () => {
    done.current = true;
    track('who_notnow');
    passMe(key);
    store.clearUndo();
    landOnFamily(navigation, key, homeFamily(index, treeName)?.id ?? null);
  };
  const back = () => (entry ? notNow() : goBack(treeHref(key)));
  const addYourself = () => router.push(addHref(key, { self: true, ...(typed ? { name: typed } : {}) }));

  const row = (r: WhoRow, i: number) => (
    <PersonRow
      key={r.person.id}
      name={r.person.calledName}
      line={r.line}
      realName={realName(r.person)}
      gender={r.person.gender}
      photo={r.person.photo}
      lineNamesRelation={r.relation}
      inMemory={r.person.inMemory}
      divider={i > 0}
      rowId={r.person.id}
      onPress={() => pick(r)}
    />
  );
  const addButton = (label: string) => <Button kind="thin" label={label} onPress={addYourself} />;

  return (
    <Screen
      top={<TopBar left="back" onLeft={back} onRight={notNow} rightText="Not now" rightWords rightLabel="Not now" />}
      status={status}
      // A hairline, not the shared `border` edge: it would sit as a second grey line 12 above the button's own (UX audit 5).
      dockEdge="hairline"
      // Pinned, always in view while the field is empty; hidden while there is text, so the keyboard
      // and the button never squeeze the results (5.2).
      dock={typed ? undefined : addButton('Not here? Add your name')}
      onUserScroll={() => field.current?.isFocused() && field.current.blur()}>
      <View style={{ marginTop: 8 }}>
        {/* Focused on arrival for screen readers; not a control, so no ring. */}
        <Txt nativeID={TITLE_ID} variant="title" accessibilityRole="header" aria-level={1} style={{ overflowWrap: 'anywhere', outlineStyle: 'none' } as object}>
          Which one is you?
        </Txt>
      </View>
      <View style={{ marginTop: 16 }}>
        <View style={{ position: 'absolute', left: 16, top: 8, bottom: 0, justifyContent: 'center', zIndex: 1 }} pointerEvents="none">
          <Icon name="search" size={22} />
        </View>
        <Input
          ref={field}
          label="Type your name"
          value={q}
          onChangeText={(v) => setQ(plainText(v))}
          autoCapitalize="words"
          autoCorrect={false}
          placeholder="Type your name"
          style={{ paddingLeft: 50 }}
          returnKeyType="search"
        />
      </View>
      {/* One short line is announced as she types, never the rows (code review 2; as on Search). */}
      <View accessibilityLiveRegion="polite" aria-live="polite" style={visuallyHidden}>
        <Txt variant="meta">{said}</Txt>
      </View>
      <View>
        {typed ? (
          results.length ? (
            <>
              <View style={{ marginHorizontal: -t.space.gutter, marginTop: 8 }}>{results.map(row)}</View>
              <View style={{ marginTop: 12 }}>{addButton('Not here? Add your name')}</View>
            </>
          ) : (
            <>
              <Txt variant="body" style={[{ marginTop: 16 }, { overflowWrap: 'anywhere' } as object]}>{`No one called "${typed}" in this tree yet.`}</Txt>
              <View style={{ marginTop: 16 }}>{addButton(`Add yourself as ${typed}`)}</View>
            </>
          )
        ) : (
          groups.map((g, gi) => (
            <View key={g.family?.id ?? 'none'}>
              <GroupHeader title={g.title} first={gi === 0} />
              <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>{g.rows.map(row)}</View>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
}

const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 } as const;
