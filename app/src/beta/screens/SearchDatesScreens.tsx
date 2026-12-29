import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View, type TextInput } from 'react-native';

import { findDuplicates } from '@/beta/model/duplicates';
import { plainText, realName, searchInfo } from '@/beta/model/labels';
import { searchPeople } from '@/beta/model/search';
import { groupDates, upcomingDates } from '@/beta/model/upcoming';
import { useVeedu } from '@/theme/veedu';

import { addHref, personHref } from '../nav';
import { getToday } from '../today';
import { dateRowLabel } from '../ui/avatar';
import { Screen, TabBar, Title, TopBar } from '../ui/chrome';
import { Input } from '../ui/form';
import { onSearchTabAgain, takeKeyboard } from '../ui/keyboard';
import { GroupHeader, Icon, Muted, NobodyYet, PersonRow, Phrases, QuietAddRow, Txt } from '../ui/kit';
import { TreeGate, type TreeCtx } from './common';

/** Search tab: called names, full names and family names. The trail starts fresh. */
export function SearchScreen() {
  return <TreeGate>{(ctx) => <Search {...ctx} />}</TreeGate>;
}

function Search({ treeKey: key, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const [q, setQ] = useState('');
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  // The cursor in the field and the keyboard open on arrival, from the tab or a link (Tony, 27 Dec 2026).
  useEffect(() => {
    const typed = takeKeyboard(field.current);
    if (typed) setQ(plainText(typed));
  }, []);
  useEffect(() => onSearchTabAgain(() => field.current?.focus()), []);
  const results = searchPeople(index, q);
  // No match: offer names one letter away ("Lisy" finds Lissy), as the duplicate check does.
  const near = q.trim() && results.length === 0 ? findDuplicates(index, { calledName: q.trim() }).slice(0, 5) : [];
  return (
    <Screen
      top={<TopBar />}
      status={status}
      tabs={<TabBar treeKey={key} active="search" />}
      // As on the find screen: scrolling by hand closes the keyboard; a scroll the page makes itself never does.
      onUserScroll={() => field.current?.isFocused() && field.current.blur()}>
      <Title>Search</Title>
      <View style={{ marginTop: 8 }}>
        <View style={{ position: 'absolute', left: 16, top: 8, bottom: 0, justifyContent: 'center', zIndex: 1 }} pointerEvents="none">
          <Icon name="search" size={22} />
        </View>
        <Input
          ref={field}
          label="Search for a person"
          value={q}
          onChangeText={(v) => setQ(plainText(v))}
          autoFocus
          // A capital at the start of each word, by the keyboard's own Shift: nothing typed is rewritten (Tony, 28 Dec 2026).
          autoCapitalize="words"
          placeholder="Search for a person"
          style={{ paddingLeft: 50 }}
          returnKeyType="search"
        />
      </View>
      <View style={{ marginHorizontal: -t.space.gutter, marginTop: 8 }} accessibilityLiveRegion="polite">
        {results.map((p, i) => {
          const info = searchInfo(index, p);
          return (
            <PersonRow
              personId={p.id}
              key={p.id}
              name={p.calledName}
              line={info.text}
              realName={realName(p)}
              gender={p.gender}
              photo={p.photo}
              lineNamesRelation={info.relation}
              inMemory={p.inMemory}
              divider={i > 0}
              onPress={() => router.push(personHref(key, p.id))}
            />
          );
        })}
      </View>
      {/* RULES 5.8: one way to add a new person after a search, as on the find screen. Nothing before typing. */}
      {q.trim() && results.length === 0 && !near.length ? <NobodyYet name={q.trim()} onPress={() => router.push(addHref(key, { name: q.trim() }))} /> : null}
      {q.trim() && results.length === 0 && near.length ? <Txt variant="body" style={{ marginTop: 16 }}>{`No one called "${q.trim()}". Did you mean:`}</Txt> : null}
      {near.length ? (
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 8 }}>
          {near.map((p, i) => {
            const info = searchInfo(index, p);
            return (
              <PersonRow
                personId={p.id}
                key={p.id}
                name={p.calledName}
                line={info.text}
                realName={realName(p)}
                gender={p.gender}
                photo={p.photo}
                lineNamesRelation={info.relation}
                inMemory={p.inMemory}
                divider={i > 0}
                onPress={() => router.push(personHref(key, p.id))}
              />
            );
          })}
        </View>
      ) : null}
      {/* The search found people: the list ends with the quiet add row (5.4, 5.8). */}
      {q.trim() && (results.length || near.length) ? (
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 8 }}>
          <QuietAddRow label="Add a new person" onPress={() => router.push(addHref(key, { name: q.trim() }))} />
        </View>
      ) : null}
      {!q.trim() ? <Muted style={{ marginTop: 16 }}>Type a name or a family name.</Muted> : null}
    </Screen>
  );
}

/** S6 Dates: the whole tree, next 12 months, soonest first. */
export function DatesScreen() {
  return <TreeGate>{(ctx) => <Dates {...ctx} />}</TreeGate>;
}

function Dates({ treeKey: key, index, status }: TreeCtx) {
  const t = useVeedu();
  const groups = groupDates(upcomingDates(index, getToday()));
  return (
    <Screen top={<TopBar />} status={status} tabs={<TabBar treeKey={key} active="dates" />}>
      <Title sub={<Muted>Birthdays and ormmas in the next 12 months.</Muted>}>Dates</Title>
      {groups.length === 0 ? <Txt variant="body" style={{ marginTop: 24 }}>{"No dates yet. Add a birthday on a person's page."}</Txt> : null}
      {groups.map((g) => (
        <View key={g.key}>
          <GroupHeader title={g.title} highlight={g.key === 'today'} first={g === groups[0]} />
          <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
            {g.rows.map((r, i) => {
              const [, kind, ...rest] = r.text.split(' · ');
              return (
                <PersonRow
                  personId={r.person.id}
                  key={`${r.person.id}-${r.kind}`}
                  name={r.person.calledName}
                  accessibilityLabel={dateRowLabel({ name: r.person.calledName, gender: r.person.gender, text: r.text })}
                  inMemory={r.kind === 'ormma'}
                  line={
                    <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 1 }}>
                      <Phrases lead={kind} line={rest.join(' · ')} />
                    </Txt>
                  }
                  gender={r.person.gender}
                  photo={r.person.photo}
                  divider={i > 0}
                  onPress={() => router.push(personHref(key, r.person.id))}
                />
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}
