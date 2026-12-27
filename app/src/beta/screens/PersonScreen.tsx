import { router, useRoute } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { addSlots, likelySlot, relationsFor, type AddSlot, type SlotGroup } from '@/beta/model/edits';
import { birthFamilyId, cap, displayName, familyLabel, familyRows, headerRelationLine, nameInLabel, NO_FAMILY_YET, otherFamilies, personDetails, roleLine, spouseWord, type RelativeKind } from '@/beta/model/labels';
import type { Person, Relation } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { addRelativeHref, editHref, familyHref, goBack, goFamilies, howHref, parseTrail, treeHref, useTrail, type Crumb } from '../nav';
import { getToday } from '../today';
import { nameWithGender } from '../ui/avatar';
import { Screen, TabBar, TopBar, Trail, type TrailItem } from '../ui/chrome';
import { Avatar, Breakable, Button, Detail, GroupHeader, PersonRow, QuietAddRow, Tag, TextLink, Txt } from '../ui/kit';
import { Confirm, Sheet, SheetRow } from '../ui/overlay';
import type { PreparedPhoto } from '../photo/encode';
import { canAddPhotos, PhotoCropModal, pickPhoto } from '../photo/PhotoFlow';
import { BadLink, TreeGate, tintIndexOf, useParam, type TreeCtx } from './common';

/**
 * S3 Person page (approved 27 Dec 2026, wireframes in design/wireframes/profile-page): a page you
 * read, so no black button (RULES.md 1.1). Reading order (4.5): who (name, how they are related,
 * family, then their own details), the not-linked panel, the relatives, the families.
 * Edit is in the top bar; Remove is at the foot of the Edit form (2.4).
 * Relatives (Concept 1 "slots in place", approved 27 Dec 2026, design/wireframes/relations): each
 * group ends with its own quiet add row for an open place, so where you tap is the relation
 * (RULES.md 5.4, 5.6). People outrank add rows: the rows are quiet (search-first round-2 audit).
 * "Add a relative" sits once, directly under the details, in view on arrival; it offers every
 * relation, a second father, mother, husband or wife included (Tony, answer 8). A page with no
 * relatives shows one likely place and "Add a relative" in one RELATIVES group instead.
 * Every add row opens the find screen (search first), or the form when nobody else is in the tree.
 */
export function PersonScreen() {
  return <TreeGate>{(ctx) => <PersonPage {...ctx} />}</TreeGate>;
}

const REL_LABEL: Record<string, string> = {
  father: 'Father',
  mother: 'Mother',
  wife: 'Wife',
  husband: 'Husband',
  son: 'Son',
  daughter: 'Daughter',
  brother: 'Brother',
  sister: 'Sister',
};

function PersonPage({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const large = t.textScale >= 1.5;
  const id = useParam('id') ?? '';
  const trail = parseTrail(useParam('trail'));
  const nav = useTrail(key, trail, { kind: 'p', id });
  /** The add-relative sheet: every relation ("Add a relative"), or a choice such as husband or wife. */
  const [relChoice, setRelChoice] = useState<Relation[] | null>(null);
  // Set when a sheet row opens another page: the sheet then closes with no fade.
  const [leaving, setLeaving] = useState(false);
  const openChoice = (rels: Relation[]) => {
    setLeaving(false);
    setRelChoice(rels);
  };
  const [howOpen, setHowOpen] = useState(false);
  /** The photo chosen and being cropped; the Remove photo confirmation. */
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const page = useRoute().key;
  const today = getToday();
  const p = index.get(id);

  if (!p) {
    return (
      <Screen top={<TopBar left="back" onLeft={() => goBack(treeHref(key))} />} tabs={<TabBar treeKey={key} active="families" />}>
        <View style={{ paddingTop: 48, gap: 20 }}>
          <Txt variant="heading" accessibilityRole="header">
            This person is no longer in the tree.
          </Txt>
          <Button label="Go to Families" onPress={() => goFamilies(key)} />
        </View>
      </Screen>
    );
  }
  if (p.isPlaceholder) return <BadLink text="This person is no longer in the tree." />;

  const name = displayName(p);
  /** In action labels and sentences: "Edit Joy's details"; "Edit this person's details" when no name was added. */
  const who = nameInLabel(p);
  const famId = birthFamilyId(index, p);
  const fam = index.family(famId);
  const tint = tintIndexOf(index, famId);
  // Added from a family and not linked to anyone there yet: the grey panel (RULES.md 3.1).
  const other = otherFamilies(index, p);
  const notLinkedFamily = other.notLinked ? index.family(other.notLinked) : undefined;
  const families = familyRows(index, p);
  const relationLine = headerRelationLine(index, p);
  const details = personDetails(p, today);

  // Trail crumbs before this page.
  const crumbLabel = (c: Crumb) => (c.kind === 'f' ? (c.id === 'none' ? 'No family yet' : familyLabel(index.family(c.id)?.name ?? 'Family')) : index.get(c.id)?.calledName ?? '…');
  const items: TrailItem[] = trail.map((c, i) => ({ key: `${c.kind}${c.id}`, label: crumbLabel(c), onPress: () => nav.openCrumb(i) }));

  const headingLabel = p.isPlaceholder || !p.calledName.trim() ? undefined : nameWithGender(name, p.gender, false);

  // Relatives, in the spec's order.
  const parents = index.parents(p);
  const spouses = index.spouses(p).filter((s) => !s.isPlaceholder);
  const children = index.children(p).filter((c) => !c.isPlaceholder);
  const siblings = index.siblings(p).filter((s) => !s.isPlaceholder);
  const none = parents.length + spouses.length + children.length + siblings.length === 0;

  const row = (r: Person, kind: RelativeKind, i: number) => (
    <PersonRow
      key={r.id}
      name={displayName(r)}
      line={roleLine(index, p, r, kind, today)}
      // "Father", "Wife", "Elder brother": the line names the relation, so the label adds no "man" or "woman".
      gender={r.gender}
      photo={r.photo}
      lineNamesRelation
      tintIndex={tintIndexOf(index, r.familyId)}
      inMemory={r.inMemory}
      divider={i > 0}
      rowId={r.id}
      onPress={() => nav.openPerson(r.id)}
    />
  );
  const find = (relation: Relation | 'parent' | 'child' | 'sibling') => router.push(addRelativeHref(key, index, p.id, relation, page));
  const openSlot = (slot: AddSlot) => {
    if (Array.isArray(slot.target)) return openChoice(slot.target);
    find(slot.target);
  };
  const slotRow = (slot: AddSlot) => <QuietAddRow key={`add-${slot.group}-${slot.title}`} label={slot.title} accessibilityLabel={slot.label} onPress={() => openSlot(slot)} />;
  const slots = addSlots(index, p);
  // A "Name not added" parent is drawn as the open place it is ("Add Joy's father"), not as a person.
  const realParents = parents.filter((r) => !r.isPlaceholder);
  const spouseTitle =
    spouses.length === 1
      ? cap(spouseWord(spouses[0]))
      : spouses.length && spouses.every((x) => x.gender === 'f')
        ? 'Wives'
        : spouses.length && spouses.every((x) => x.gender === 'm')
          ? 'Husbands'
          : spouses.length
            ? 'Husbands and wives'
            : p.gender === 'm'
              ? 'Wife'
              : p.gender === 'f'
                ? 'Husband'
                : 'Husband or wife';
  const group = (key: SlotGroup, title: string, list: Person[], kind: RelativeKind): ReactNode => {
    const adds = slots.filter((x) => x.group === key);
    if (!list.length && !adds.length) return null;
    return (
      <View key={key}>
        <GroupHeader title={title} />
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
          {list.map((r, i) => row(r, kind, i))}
          {adds.map((a) => slotRow(a))}
        </View>
      </View>
    );
  };
  const likely = none ? likelySlot(index, p, today) : null;

  const overwritten = state.overwritten.includes(p.id) && state.overwrittenAt && Date.now() - state.overwrittenAt < 60000;

  // Photo actions: links, never the black button (RULES.md 1.1, 2.3); Remove is red, last, and asks first (2.4).
  const hasPhoto = !!p.photo;
  const choosePhoto = async () => {
    const file = await pickPhoto();
    if (file) setCropFile(file);
  };
  const usePhoto = (prepared: PreparedPhoto) => {
    setCropFile(null);
    store.addPhoto(p.id, prepared);
  };
  const removePhoto = () => {
    setRemovingPhoto(false);
    store.removePhoto(p.id);
    store.showFlash('Photo removed.');
  };
  const uploading = store.photoWaiting(p.id) && state.online && state.sync !== 'offline';

  const relations = relationsFor(index, p);
  /** "Add a relative": every relation, a second father, mother, husband or wife included; one line (6.7). */
  const addRelative = <QuietAddRow label="Add a relative" accessibilityLabel={`Add a relative of ${who}`} onPress={() => openChoice(relations)} />;

  return (
    <Screen
      top={
        <TopBar
          left="back"
          onLeft={() => goBack(trail.length ? familyHref(key, famId) : treeHref(key))}
          right="edit"
          rightText="Edit"
          rightLabel={`Edit ${who}'s details`}
          onRight={() => router.push(editHref(key, p.id))}
        />
      }
      status={status}
      tabs={<TabBar treeKey={key} active="families" />}>
      <Trail onFamilies={() => goFamilies(key)} items={items} current={name} onMore={() => setHowOpen(true)} />
      {overwritten ? (
        <View style={{ backgroundColor: t.color.warnTint, borderRadius: t.radius.card, padding: 14, marginTop: 4 }} accessibilityLiveRegion="polite">
          <Txt variant="meta">{`Someone else also changed ${who} while you were editing. Both changes were kept; where you both changed the same detail, yours was saved.`}</Txt>
        </View>
      ) : null}

      {/* Who: plain text, no links (DESIGN.md, Person heading). At 150% text and up the avatar sits above the name (8.3). */}
      <View style={{ flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'center', gap: large ? 12 : 16, marginTop: 12 }}>
        <Avatar name={name} tintIndex={tint} size={72} gender={p.isPlaceholder ? null : p.gender} placeholder={p.isPlaceholder || !p.calledName.trim()} photo={p.photo} busy={uploading} />
        <View style={large ? { alignSelf: 'stretch' } : { flex: 1, minWidth: 0 }}>
          {/* "Joy, man" once, on the name (DESIGN.md "Avatar"); the avatar itself is hidden. */}
          <Txt variant="display" accessibilityRole="header" aria-level={1} aria-label={headingLabel} style={{ overflowWrap: 'anywhere' } as object}>
            <Breakable>{name}</Breakable>
          </Txt>
          {p.inMemory ? (
            <View style={{ flexDirection: 'row', marginTop: 4 }}>
              <Tag kind="memory" />
            </View>
          ) : null}
          {relationLine ? (
            <Txt variant="body" weight="medium" style={{ marginTop: 2, overflowWrap: 'anywhere' } as object}>
              <Breakable>{relationLine}</Breakable>
            </Txt>
          ) : null}
          <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 2, overflowWrap: 'anywhere' } as object}>
            <Breakable>{fam ? familyLabel(fam.name) : NO_FAMILY_YET}</Breakable>
          </Txt>
        </View>
      </View>

      {canAddPhotos ? (
        // Under the heading, at the gutter: the photo belongs to who they are (RULES.md 4.5).
        // One row, Remove last; at large text the two wrap onto their own lines, 48 px targets each.
        <View style={{ marginTop: 4, flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
          {hasPhoto ? (
            <>
              <TextLink label="Change photo" accessibilityLabel={`Change ${who}'s photo`} variant="body" onPress={choosePhoto} />
              <TextLink label="Remove photo" accessibilityLabel={`Remove ${who}'s photo`} variant="body" danger onPress={() => setRemovingPhoto(true)} />
            </>
          ) : (
            <TextLink label="Add photo" accessibilityLabel={`Add a photo of ${who}`} variant="body" onPress={choosePhoto} />
          )}
        </View>
      ) : null}

      {/* Their own details, part of the heading: one line each, 16 below, 4 apart. Not added yet: left out. */}
      {details.length || !fam ? (
        <View style={{ marginTop: 16, gap: 4 }}>
          {details.map((d) => (
            <Detail key={d.key} icon={d.icon} label={d.label} value={d.value} />
          ))}
          {!fam ? (
            <Detail icon="home">
              <TextLink label="Add family" accessibilityLabel={`Add ${who}'s family`} variant="body" onPress={() => router.push(editHref(key, p.id))} />
            </Detail>
          ) : null}
        </View>
      ) : null}

      {/* Once, directly under the details, in view on arrival (round-2 audit, B-req 29). */}
      {likely ? null : <View style={{ marginHorizontal: -t.space.gutter, marginTop: 12 }}>{addRelative}</View>}

      {notLinkedFamily ? (
        // A status they may act on later: grey panel; its outlined button is the only button on the page (RULES.md 1.2, 3.1, 3.3).
        <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.card, padding: 16, marginTop: 24 }}>
          <Txt variant="body">{`${cap(who)} is not linked to anyone in the ${familyLabel(notLinkedFamily.name)} yet.`}</Txt>
          <View style={{ marginTop: 12 }}>
            <Button kind="secondary" icon="link" label={`Link ${who} to the ${familyLabel(notLinkedFamily.name)}`} onPress={() => router.push(howHref(key, p.id, notLinkedFamily.id, 'person'))} />
          </View>
        </View>
      ) : null}

      {likely ? (
        // No relatives yet: one likely place and "Add a relative", not four empty groups (RULES.md 5.6).
        <View>
          <GroupHeader title="Relatives" />
          <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
            {slotRow(likely)}
            {addRelative}
          </View>
        </View>
      ) : (
        <>
          {group('parent', 'Parents', realParents, 'parent')}
          {group('spouse', spouseTitle, spouses, 'spouse')}
          {group('child', 'Children', children, 'child')}
          {group('sibling', 'Brothers and sisters', siblings, 'sibling')}
        </>
      )}

      {families.length ? (
        <View>
          <GroupHeader title="Families" />
          <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
            {families.map((f, i) => {
              const label = familyLabel(index.family(f.id)?.name ?? '');
              return <PersonRow key={f.id} square name={label} line={f.line} tintIndex={tintIndexOf(index, f.id)} divider={i > 0} onPress={() => nav.openFamily(f.id)} />;
            })}
          </View>
        </View>
      ) : null}

      <Sheet visible={!!relChoice} instant={leaving} title={`Add to ${who}'s family`} onClose={() => setRelChoice(null)}>
        {(relChoice ?? []).map((rel) => (
          <SheetRow
            key={rel}
            title={REL_LABEL[rel]}
            // One line each: the title already names whose family (UX audit m7). Screen readers keep "Father. Tony's father".
            accessibilityLabel={`${REL_LABEL[rel]}. ${cap(who)}'s ${rel}`}
            onPress={() => {
              setLeaving(true);
              setRelChoice(null);
              find(rel);
            }}
          />
        ))}
      </Sheet>

      <PhotoCropModal file={cropFile} title={`${cap(who)}'s photo`} who={who} onDone={usePhoto} onCancel={() => setCropFile(null)} />
      <Confirm
        visible={removingPhoto}
        title={`Remove ${who}'s photo?`}
        body="The photo will be removed for everyone in this family tree."
        cancelLabel={`Keep ${who}'s photo`}
        confirmLabel={`Remove ${who}'s photo`}
        onCancel={() => setRemovingPhoto(false)}
        onConfirm={removePhoto}
      />

      <Sheet visible={howOpen} title="How you got here" onClose={() => setHowOpen(false)}>
        <SheetRow
          title="Families"
          onPress={() => {
            setHowOpen(false);
            goFamilies(key);
          }}
        />
        {items.map((it) => (
          <SheetRow
            key={it.key}
            title={it.label}
            onPress={() => {
              setHowOpen(false);
              it.onPress();
            }}
          />
        ))}
        <SheetRow title={name} current onPress={() => setHowOpen(false)} />
      </Sheet>
    </Screen>
  );
}
