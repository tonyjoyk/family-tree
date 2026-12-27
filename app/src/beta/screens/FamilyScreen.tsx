import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ageView, childrenFamilies, countText, familyCount, memberLine, seniorityView, type ChildrenRow as ChildrenRowData } from '@/beta/model/familyPage';
import { birthFamilyId, childWord, cleanFamilyName, familyLabel } from '@/beta/model/labels';
import { useVeedu } from '@/theme/veedu';

import { addHref, goBack, NO_FAMILY, parseTrail, treeHref, useTrail } from '../nav';
import { getToday } from '../today';
import { Screen, TabBar, Title, TopBar } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Button, ChildrenRow, GroupHeader, Muted, PersonRow, Segmented, SvgPicture, TextLink, Txt } from '../ui/kit';
import { Sheet } from '../ui/overlay';
import { ILLO_EMPTY } from '../ui/svgs';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

type Sort = 'seniority' | 'age';
const SORT_KEY = 'veedu/sort';

/** The phone remembers By seniority or By age. */
function useSort(): [Sort, (s: Sort) => void] {
  const [sort, setSort] = useState<Sort>('seniority');
  useEffect(() => {
    AsyncStorage.getItem(SORT_KEY)
      .then((v) => (v === 'age' || v === 'seniority' ? setSort(v) : undefined))
      .catch(() => undefined);
  }, []);
  return [
    sort,
    (s) => {
      setSort(s);
      AsyncStorage.setItem(SORT_KEY, s).catch(() => undefined);
    },
  ];
}

/** S2 Family page. */
export function FamilyScreen() {
  return <TreeGate>{(ctx) => <Family {...ctx} />}</TreeGate>;
}

function Family({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const idParam = useParam('id') ?? NO_FAMILY;
  const trail = parseTrail(useParam('trail'));
  const familyId = idParam === NO_FAMILY ? null : idParam;
  const family = index.family(familyId);
  const nav = useTrail(key, trail, { kind: 'f', id: idParam });
  const [sort, setSort] = useSort();
  const [renaming, setRenaming] = useState(false);
  const [kids, setKids] = useState<ChildrenRowData | null>(null);
  const today = getToday();

  if (familyId && !family) return <BadLink text="This family is no longer in the tree." />;

  const title = family ? familyLabel(family.name) : 'No family yet';
  const count = familyCount(index, familyId);
  const sections = sort === 'seniority' ? seniorityView(index, familyId) : ageView(index, familyId);
  const pageTint = tintIndexOf(index, familyId);

  const back = () => goBack(treeHref(key));
  const removeFamily = () => {
    if (!family) return;
    store.apply([{ op: 'deleteFamily', id: family.id }]);
    store.showFlash(`Removed the ${title}.`);
    router.dismissTo(treeHref(key));
  };

  return (
    <Screen top={<TopBar left="back" onLeft={back} />} status={status} tabs={<TabBar treeKey={key} active="families" />}>
      <Title
        sub={
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 6, marginVertical: family ? -Math.max(0, (t.size.target - t.font.scale.meta.lineHeight) / 2) : 0 }}>
            <Muted>{countText(count)}</Muted>
            {family ? (
              <>
                <Muted>·</Muted>
                <TextLink label="Rename" accessibilityLabel={`Rename the ${title}`} onPress={() => setRenaming(true)} />
              </>
            ) : null}
          </View>
        }>
        {title}
      </Title>

      {count === 0 ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 16 }}>
          <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
          <Txt variant="body" style={{ textAlign: 'center' }}>
            {family ? `No one has been added to the ${title} yet.` : 'Everyone has a family.'}
          </Txt>
          {family ? (
            <View style={{ alignSelf: 'stretch', gap: 8 }}>
              <Button label="Add the first person" onPress={() => router.push(addHref(key, { family: family.id }))} />
              {index.families.length > 1 ? <Button kind="danger" label={`Remove the ${title}`} onPress={removeFamily} /> : null}
            </View>
          ) : null}
        </View>
      ) : (
        <>
          <View style={{ marginTop: 16 }}>
            <Segmented
              label="Sort the family"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'seniority', label: 'By seniority' },
                { value: 'age', label: 'By age' },
              ]}
            />
          </View>
          {sections.map((sec, si) => {
            const [head, ...rest] = sec.title.split(' · ');
            return (
              <View key={sec.key}>
                {sec.title ? <GroupHeader title={head} sub={rest.join(' · ') || undefined} /> : <View style={{ height: 12 }} />}
                {sec.hint ? (
                  <Muted style={{ marginTop: 4 }}>{sec.hint}</Muted>
                ) : null}
                <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
                  {sec.rows.map((row, i) => {
                    if (row.kind === 'children') {
                      const names = row.children.map((c) => c.calledName).join(', ');
                      const fams = childrenFamilies(index, row);
                      return (
                        <ChildrenRow
                          key={`${si}-kids-${row.parent.id}`}
                          names={names}
                          family={fams}
                          accessibilityLabel={`Children: ${names}. ${fams}. Opens ${row.parent.calledName}'s children.`}
                          onPress={() => setKids(row)}
                        />
                      );
                    }
                    const p = row.person;
                    return (
                      <PersonRow
                        key={`${si}-${p.id}`}
                        name={p.calledName}
                        line={memberLine(index, row, familyId, today, sort === 'age')}
                        tintIndex={tintIndexOf(index, p.familyId) >= 0 ? tintIndexOf(index, p.familyId) : pageTint}
                        isNew={state.newIds.has(p.id)}
                        inMemory={p.inMemory}
                        thread={!!row.under && sort === 'seniority'}
                        divider={i > 0}
                        onPress={() => nav.openPerson(p.id)}
                      />
                    );
                  })}
                </View>
              </View>
            );
          })}
          <View style={{ marginTop: 20 }}>
            <Button icon="plus" label="Add someone to this family" onPress={() => router.push(addHref(key, family ? { family: family.id } : {}))} />
          </View>
        </>
      )}

      <Sheet visible={!!kids} title={kids ? `${kids.parent.calledName}'s children` : ''} onClose={() => setKids(null)}>
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
          {(kids?.children ?? []).map((c, i) => {
            const fam = index.family(birthFamilyId(index, c));
            return (
              <PersonRow
                key={c.id}
                name={c.calledName}
                line={[`${kids!.parent.calledName}'s ${childWord(c)}`, fam ? familyLabel(fam.name) : null].filter(Boolean).join(' · ')}
                tintIndex={tintIndexOf(index, c.familyId)}
                inMemory={c.inMemory}
                divider={i > 0}
                onPress={() => {
                  setKids(null);
                  nav.openPerson(c.id);
                }}
              />
            );
          })}
        </View>
      </Sheet>

      {family ? (
        <RenameSheet
          visible={renaming}
          current={family.name}
          onClose={() => setRenaming(false)}
          onSave={(name) => {
            store.apply([{ op: 'putFamily', family: { ...family, name } }]);
            store.showFlash(`Renamed to ${familyLabel(name)}.`);
            setRenaming(false);
          }}
        />
      ) : null}
    </Screen>
  );
}

function RenameSheet({ visible, current, onClose, onSave }: { visible: boolean; current: string; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState(current);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (visible) setName(current);
  }, [visible, current]);
  const save = () => {
    const clean = cleanFamilyName(name);
    if (!clean) return setError('Please type the family name.');
    setError(null);
    onSave(clean);
  };
  return (
    <Sheet visible={visible} title="Rename the family" onClose={onClose}>
      <FieldBlock label="What is this family called?" error={error} first>
        <Input label="What is this family called?" value={name} onChangeText={setName} autoFocus autoCapitalize="words" onSubmitEditing={save} invalid={!!error} />
      </FieldBlock>
      <View style={{ marginTop: 20 }}>
        <Button label="Save" onPress={save} />
      </View>
    </Sheet>
  );
}
