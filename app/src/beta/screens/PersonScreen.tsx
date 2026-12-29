import { router, useRoute } from 'expo-router';
import { forwardRef, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { addSlots, likelySlot, relationsFor, type AddSlot, type SlotGroup } from '@/beta/model/edits';
import { birthFamilyId, cap, displayName, familyLabel, familyRows, headerRelationLine, NAME_NOT_ADDED, nameInLabel, NO_FAMILY_YET, otherFamilies, personDetails, realName, roleLine, spouseWord, type RelativeKind } from '@/beta/model/labels';
import { unnamedPartners } from '@/beta/model/merge';
import type { Person, Relation } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { addRelativeHref, editFieldHref, editHref, familyHref, goBack, goFamilies, howHref, parseTrail, treeHref, useTrail, whoHref, type Crumb } from '../nav';
import { getToday } from '../today';
import { noteOpened } from '../ui/fold';
import { nameWithGender, withYou } from '../ui/avatar';
import { Screen, TabBar, TopBar, Trail, useDocumentTitle, useStickyName, type TrailItem } from '../ui/chrome';
import { Avatar, Breakable, Button, Detail, GroupHeader, Icon, PersonRow, Phrases, QuietAddRow, Tag, TextLink, Txt, useYou } from '../ui/kit';
import { Confirm, Sheet, SheetRow } from '../ui/overlay';
import type { PreparedPhoto } from '../photo/encode';
import { CameraTip, cameraTipDue, canAddPhotos, noteCameraTip, PhotoCropModal, pickPhoto } from '../photo/PhotoFlow';
import { PhotoViewer } from '../photo/PhotoViewer';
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
  /** Her own page (story E): "You" beside her name and "I'm not Rosa" at its end. */
  const isYou = useYou() === id;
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
  /** The cropper's photo came from the camera ("Take again") or the library ("Choose another"). */
  const [cropCamera, setCropCamera] = useState(false);
  /** "After the photo, tap ✓ to use it." before the camera opens. */
  const [cameraTip, setCameraTip] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [viewing, setViewing] = useState(false);
  const avatarRef = useRef<unknown>(null);
  const page = useRoute().key;
  const today = getToday();
  const p = index.get(id);
  // Opening someone (from Search, a link, a relative) opens their line on their family pages (F1).
  useEffect(() => {
    if (id) noteOpened(key, id);
  }, [key, id]);
  // Landing here after two copies were made one: this page takes the result line with Undo (merge-person).
  const claim = useParam('claim');
  useEffect(() => {
    if (claim) store.claimUndo(claim, page);
  }, [claim, page, store]);

  // The sticky name (RULES.md 8.10) and the tab's title: before any early return (hooks).
  const sticky = useStickyName();
  const docFam = p && !p.isPlaceholder ? index.family(birthFamilyId(index, p)) : undefined;
  useDocumentTitle(p && !p.isPlaceholder ? [displayName(p), docFam ? familyLabel(docFam.name) : null].filter(Boolean).join(' · ') : '');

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
  // Added from a family and not linked to anyone there yet: the grey panel (RULES.md 3.1).
  const other = otherFamilies(index, p);
  const notLinkedFamily = other.notLinked ? index.family(other.notLinked) : undefined;
  const families = familyRows(index, p);
  const relationLine = headerRelationLine(index, p);
  const details = personDetails(p, today);

  // Trail crumbs before this page.
  const crumbLabel = (c: Crumb) => (c.kind === 'f' ? (c.id === 'none' ? 'No family yet' : familyLabel(index.family(c.id)?.name ?? 'Family')) : index.get(c.id)?.calledName ?? '…');
  const items: TrailItem[] = trail.map((c, i) => ({ key: `${c.kind}${c.id}`, label: crumbLabel(c), onPress: () => nav.openCrumb(i) }));

  const named = p.isPlaceholder || !p.calledName.trim() ? undefined : nameWithGender(name, p.gender, false);
  // "in memory" on the heading for everyone, "Name not added" too (code review 3): the tag is hidden from screen readers.
  const headingLabel = p.inMemory ? `${named ?? name}, in memory` : isYou && named ? withYou(named, name) : named;
  const familyText = fam ? familyLabel(fam.name) : NO_FAMILY_YET;
  const ormma = details.find((d) => d.key === 'ormma');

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
      realName={realName(r)}
      // "Father", "Wife", "Elder brother": the line names the relation, so the label adds no "man" or "woman".
      gender={r.gender}
      photo={r.photo}
      lineNamesRelation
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
  // A "Name not added" wife (or husband) who is the mother of children on this page: a row in the
  // wife group that opens "Add the name" (RULES 5.6 exception; merge-person frame 2). Not counted in the header.
  const unnamed = unnamedPartners(index, p);
  const unnamedRow = (u: (typeof unnamed)[number], i: number) => (
    <PersonRow
      key={u.person.id}
      name={NAME_NOT_ADDED}
      line={u.line}
      placeholder
      gender={u.person.gender}
      divider={i > 0}
      rowId={u.person.id}
      accessibilityLabel={`${NAME_NOT_ADDED}. ${u.line}. Add ${u.person.gender === 'm' ? 'his' : 'her'} name.`}
      onPress={() => router.push(editHref(key, u.person.id, page))}
    />
  );
  const group = (key: SlotGroup, title: string, list: Person[], kind: RelativeKind): ReactNode => {
    const adds = slots.filter((x) => x.group === key);
    const extra = key === 'spouse' ? unnamed : [];
    if (!list.length && !adds.length && !extra.length) return null;
    return (
      <View key={key}>
        <GroupHeader title={title} />
        <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>
          {list.map((r, i) => row(r, kind, i))}
          {extra.map((u, i) => unnamedRow(u, list.length + i))}
          {adds.map((a) => slotRow(a))}
        </View>
      </View>
    );
  };
  const likely = none ? likelySlot(index, p, today) : null;

  const overwritten = state.overwritten.includes(p.id) && state.overwrittenAt && Date.now() - state.overwrittenAt < 60000;

  // Photo actions (WhatsApp's pattern, Tony 28 Dec 2026): one link, "Add photo" or "Edit photo", opens
  // the "Joy's photo" sheet: Take photo, Choose photo and, with a photo, the red "Delete photo" last,
  // which asks first (RULES.md 2.3, 2.4). No photo actions where the photo would be dropped: photos
  // off, a read-only month, or "Name not added" (photos UX audit 8). Tapping the photo enlarges it.
  const hasPhoto = !!p.photo;
  const placeholder = p.isPlaceholder || !p.calledName.trim();
  const photosOn = canAddPhotos && !!state.view?.photoBase && state.sync !== 'readonly' && !placeholder;
  // The picker opens straight from the tap (browsers allow it only then); the cropper remembers the source for "Take again".
  const choosePhoto = async (camera = false) => {
    const file = await pickPhoto({ camera });
    if (file) {
      setCropCamera(camera);
      setCropFile(file);
    }
  };
  const fromSheet = (camera: boolean) => {
    setPhotoSheet(false);
    // Before the phone's camera, the first two times on this phone: where its ✓ is (photo-badge "After the shutter").
    if (camera && cameraTipDue()) {
      noteCameraTip();
      setCameraTip(true);
      return;
    }
    choosePhoto(camera);
  };
  const usePhoto = (prepared: PreparedPhoto) => {
    setCropFile(null);
    store.addPhoto(p.id, prepared);
  };
  const removePhoto = () => {
    setRemovingPhoto(false);
    store.removePhoto(p.id);
    store.showFlash(`Deleted ${who}'s photo.`);
  };
  const closeViewer = () => {
    setViewing(false);
    // Focus goes back to the photo that opened it (RULES.md 8.4).
    setTimeout(() => (avatarRef.current as unknown as HTMLElement | null)?.focus?.(), 0);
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
          // Edit v2 (RULES.md 8.12): Edit is after the name; in the bar only beside the sticky name.
          right={sticky.shown ? 'edit' : undefined}
          rightText="Edit"
          rightLabel={`Edit ${who}'s details`}
          onRight={() => router.push(editHref(key, p.id))}
          title={sticky.shown ? name : null}
        />
      }
      status={status}
      onScrollY={sticky.onScrollY}
      tabs={<TabBar treeKey={key} active="families" />}>
      <Trail onFamilies={() => goFamilies(key)} items={items} current={name} onMore={() => setHowOpen(true)} />
      {overwritten ? (
        <View style={{ backgroundColor: t.color.warnTint, borderRadius: t.radius.card, padding: 14, marginTop: 4 }} accessibilityLiveRegion="polite">
          <Txt variant="meta">{`Someone else also changed ${who} while you were editing. Both changes were kept; where you both changed the same detail, yours was saved.`}</Txt>
        </View>
      ) : null}

      {/*
        Who (H1, Tony 28 Dec 2026; design/wireframes/person-header): the name, then "Memma Antony's husband ·
        Kokkad family", 4 apart. The one photo control is the camera badge on the avatar (Tony: "no need to say
        Add photo again"). At 150% text and up the avatar sits above the name (8.3).
      */}
      <View onLayout={sticky.part('row')} style={{ flexDirection: large ? 'column' : 'row', alignItems: 'flex-start', gap: large ? 12 : 16, marginTop: 12, position: 'relative' }}>
        <HeadingAvatar
          ref={avatarRef}
          onPress={hasPhoto && p.photo && (state.view?.photoBase || p.photo.local) ? () => setViewing(true) : photosOn ? () => setPhotoSheet(true) : undefined}
          label={hasPhoto ? `Enlarge ${who}'s photo` : undefined}>
          <Avatar name={name} size={72} gender={p.gender} placeholder={placeholder} photo={p.photo} busy={uploading} />
        </HeadingAvatar>
        <View onLayout={sticky.part('column')} style={large ? { alignSelf: 'stretch' } : { flex: 1, minWidth: 0 }}>
          {/* "Joy, man" once, on the name (DESIGN.md "Avatar"), and "in memory": the chip below is hidden from screen readers. */}
          {/* The name, then "✎ Edit" on its line when it fits, under a long name otherwise (Edit v2, RULES.md 8.12). */}
          <View onLayout={sticky.part('nameRow')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12 }}>
            <Txt
              variant="display"
              onLayout={sticky.part('name', true)}
              // Tapping the name opens the form at Name: a shortcut, so it stays a heading (8.4: the Edit beside it does the same).
              onPress={() => router.push(editFieldHref(key, p.id, 'name'))}
              accessibilityRole="header"
              aria-level={1}
              aria-label={headingLabel}
              style={[{ maxWidth: '100%' }, { overflowWrap: 'anywhere', cursor: 'pointer' } as object]}>
              <Breakable>{name}</Breakable>
            </Txt>
            {/* "You" (5.7): heard in the heading ("Elsa, you, woman"), so the tag itself is hidden from screen readers. */}
            {isYou ? <Tag kind="you" /> : null}
            <InlineEdit label={`Edit ${who}'s details`} hidden={sticky.shown} onPress={() => router.push(editHref(key, p.id))} />
          </View>
          {/* One line through the phrase rule: it breaks after the dot, never inside "Kokkad family" (audit F5). */}
          <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 4, overflowWrap: 'anywhere' } as object}>
            {relationLine ? <Phrases lead={relationLine} line={familyText} /> : <Phrases line={familyText} />}
          </Txt>
        </View>
        {photosOn ? (
          // After the name in reading order, drawn on the avatar's lower right (RULES.md 4.5, 8.6).
          <CameraBadge label={hasPhoto ? `Edit ${who}'s photo` : `Add a photo of ${who}`} onPress={() => setPhotoSheet(true)} />
        ) : null}
      </View>

      {/* Their own details, 16 below, one line each, 4 apart: Full name, Birthday or Age, then "In memory · Ormma 1 October 2001" (audit F5). Not added yet: left out. */}
      {details.length || p.inMemory || !fam ? (
        <View style={{ marginTop: 8 }}>
          {details
            .filter((d) => d.key !== 'ormma')
            .map((d) => (
              // A fact row opens the form at its field (Edit v2, RULES.md 8.12): no pencil, the whole row one target.
              <FactRow key={d.key} label={`${d.label}, ${d.value}. Change`} onPress={() => router.push(editFieldHref(key, p.id, d.key === 'full' ? 'other' : 'birth'))}>
                <Detail icon={d.icon} label={d.label} value={d.value} />
              </FactRow>
            ))}
          {p.inMemory ? (
            <FactRow label={ormma ? `In memory. ${ormma.label}, ${ormma.value}. Change` : 'In memory. Change'} onPress={() => router.push(editFieldHref(key, p.id, 'ormma'))}>
              <View style={{ flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'center', gap: large ? 4 : 12 }}>
                <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Tag kind="memory" />
                </View>
                {ormma ? (
                  <Txt variant="body" style={[{ flexShrink: 1, minWidth: 0 }, { overflowWrap: 'anywhere' } as object]}>
                    <Txt variant="body" color={t.color.inkMuted}>{`${ormma.label} `}</Txt>
                    <Txt variant="body" weight="medium">
                      <Breakable>{ormma.value}</Breakable>
                    </Txt>
                  </Txt>
                ) : null}
              </View>
            </FactRow>
          ) : null}
          {!fam ? (
            <Detail icon="home">
              <TextLink label="Add family" accessibilityLabel={`Add ${who}'s family`} variant="body" onPress={() => router.push(editHref(key, p.id))} />
            </Detail>
          ) : null}
        </View>
      ) : null}

      {/* Once, directly under the details, in view on arrival (round-2 audit, B-req 29). */}
      {/* A thin line above it, with extra space, so it doesn't read as one more detail (Tony, 28 Dec 2026, option A). */}
      {likely ? null : (
        <View style={{ marginTop: 28 }}>
          <View testID="add-relative-rule" style={{ height: 1, backgroundColor: t.color.hairline }} />
          <View style={{ marginHorizontal: -t.space.gutter, marginTop: 4 }}>{addRelative}</View>
        </View>
      )}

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

      {isYou ? (
        // The way back from a wrong choice (5.10): last on her page, under a hairline after FAMILIES.
        <View style={{ marginTop: 24, borderTopWidth: 1, borderTopColor: t.color.hairline, paddingTop: 16, alignItems: 'flex-start' }}>
          <TextLink variant="body" label={`I'm not ${name}`} onPress={() => router.push(whoHref(key))} />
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

      <Sheet
        visible={photoSheet}
        instant
        title={`${cap(who)}'s photo`}
        onClose={() => setPhotoSheet(false)}
        lead={<Avatar name={name} size={48} gender={p.gender} placeholder={placeholder} photo={p.photo} />}>
        {/* "Choose photo" first: most family photos are already on the phone, and the gallery has no shutter and no tick (photo-badge, option 3). */}
        <SheetRow title="Choose photo" icon="image" accessibilityLabel={`Choose a photo of ${who}`} onPress={() => fromSheet(false)} />
        <SheetRow title="Take photo" icon="camera" accessibilityLabel={`Take a photo of ${who}`} onPress={() => fromSheet(true)} />
        {hasPhoto ? (
          <SheetRow
            title="Delete photo"
            icon="trash"
            danger
            accessibilityLabel={`Delete ${who}'s photo`}
            onPress={() => {
              setPhotoSheet(false);
              setRemovingPhoto(true);
            }}
          />
        ) : null}
      </Sheet>
      <PhotoViewer photo={p.photo} who={cap(who)} visible={viewing} onClose={closeViewer} />
      <CameraTip
        visible={cameraTip}
        title={`${cap(who)}'s photo`}
        onOpen={() => {
          setCameraTip(false);
          choosePhoto(true);
        }}
        onCancel={() => setCameraTip(false)}
      />
      <PhotoCropModal
        file={cropFile}
        title={`${cap(who)}'s photo`}
        who={who}
        onDone={usePhoto}
        onCancel={() => setCropFile(null)}
        again={{ label: cropCamera ? 'Take again' : 'Choose another', icon: cropCamera ? 'camera' : 'image', onPress: () => choosePhoto(cropCamera) }}
      />
      <Confirm
        visible={removingPhoto}
        title={`Delete ${who}'s photo?`}
        body="It will be deleted for everyone in the tree. This can't be undone."
        cancelLabel={`Keep ${who}'s photo`}
        confirmLabel={`Delete ${who}'s photo`}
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

/**
 * The 72 px heading avatar. With a photo, a tap enlarges it (a named button, "Enlarge Joy's photo",
 * in the tab order). With no photo, a tap opens the photo sheet, as the camera badge does: then it is
 * hidden from screen readers and out of the tab order, so the badge (CameraBadge) stays the one named
 * photo control (RULES.md 8.6).
 */
const HeadingAvatar = forwardRef<unknown, { onPress?: () => void; label?: string; children: ReactNode }>(function HeadingAvatar({ onPress, label, children }, ref) {
  const t = useVeedu();
  if (!onPress) return <>{children}</>;
  const named = !!label;
  return (
    <Pressable
      ref={ref as never}
      onPress={onPress}
      {...(named ? { accessibilityRole: 'button' as const, accessibilityLabel: label } : { focusable: false, accessible: false, 'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const })}
      testID="heading-avatar"
      style={{ alignSelf: 'flex-start', borderRadius: 36 }}>
      {({ pressed }) => (
        <View>
          {children}
          {pressed ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 36, backgroundColor: t.color.scrim, opacity: 0.5, zIndex: 2 }} /> : null}
        </View>
      )}
    </Pressable>
  );
});

/**
 * The camera badge on the heading avatar (F1 at 32 px, Tony 28 Dec 2026; design/wireframes/photo-badge/):
 * the page's one photo control, "Add a photo of Joy" or "Edit Joy's photo", opening the photo sheet.
 * A 32 px deep-teal circle with a 2 px white ring and a 20 px white camera, its centre on the 72 avatar's
 * lower-right diagonal 6 px outside the edge, so it covers little of a photo. Its own 48 px target,
 * centred on the drawing, never fights the tap that enlarges the photo. Placed in the heading row after
 * the text, so screen readers hear the name first.
 */
const BADGE_TEAL = '#005F59';
const BADGE_TEAL_PRESSED = '#00433F';
function CameraBadge({ label, onPress }: { label: string; onPress: () => void }) {
  const size = 48;
  // Centre: the avatar's centre (36, 36) plus (36 + 6) along the 45° diagonal.
  const centre = 36 + 42 * Math.SQRT1_2;
  const at = centre - size / 2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID="avatar-camera-badge"
      style={{ position: 'absolute', left: at, top: at, width: size, height: size, alignItems: 'center', justifyContent: 'center', borderRadius: size / 2, zIndex: 3 }}>
      {({ pressed }) => (
        <View
          pointerEvents="none"
          testID="avatar-camera-dot"
          style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: pressed ? BADGE_TEAL_PRESSED : BADGE_TEAL, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="camera" size={20} strokeWidth={2} color="#FFFFFF" />
        </View>
      )}
    </Pressable>
  );
}

/** "✎ Edit" after the name (Edit v2, RULES.md 8.12): pencil and word, no border, a 48 target. Hidden while the bar shows its own. */
function InlineEdit({ label, hidden, onPress }: { label: string; hidden: boolean; onPress: () => void }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      aria-hidden={hidden || undefined}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      tabIndex={hidden ? -1 : undefined}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: t.size.target, minWidth: 72, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: t.radius.sm, backgroundColor: pressed ? t.color.surface : 'transparent' })}>
      <Icon name="edit" size={20} />
      <Txt variant="button">Edit</Txt>
    </Pressable>
  );
}

/** A fact under the heading that opens the form at its field: 48 high, the whole row one target, pressed `surface`. */
function FactRow({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: t.size.target, justifyContent: 'center', paddingVertical: 4, marginHorizontal: -t.space.gutter, paddingHorizontal: t.space.gutter, backgroundColor: pressed ? t.color.surface : 'transparent' })}>
      {children}
    </Pressable>
  );
}
