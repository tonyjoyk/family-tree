import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import type { TreeIndex } from '@/beta/model/graph';
import { mergeCopy, refusedCopy, type MergeProblem } from '@/beta/model/merge';
import { nameInLabel } from '@/beta/model/labels';
import type { Person } from '@/beta/model/types';
import { useLargeText, useVeedu } from '@/theme/veedu';

import { Avatar, Button, Txt } from '../ui/kit';
import { Sheet } from '../ui/overlay';

/**
 * "Make Rosa chechi and Rosa one person?" (merge-person frame 4; DESIGN.md "Same person, confirm
 * sheet"; audit M2, M3): title, the two people (name and one line, no tags, no chevron), one body
 * line, a gap of 24, black "Keep both", red "Make one person" last. At 150% text and over the rows
 * lose their avatars and run the full width (frame 7). Close means "Keep both" (RULES 8.4).
 */
export function MergeConfirm({ index, keep, copy, onKeep, onMerge }: { index: TreeIndex; keep: Person | null; copy: Person | null; onKeep: () => void; onMerge: () => void }) {
  const t = useVeedu();
  const large = useLargeText();
  const c = keep && copy ? mergeCopy(index, keep, copy) : null;
  // "Make one person" works once per opening: a double tap never merges or navigates twice (code review 12).
  const done = useRef(false);
  useEffect(() => {
    done.current = false;
  }, [keep?.id, copy?.id]);
  const once = () => {
    if (done.current) return;
    done.current = true;
    onMerge();
  };
  return (
    <Sheet visible={!!c} title={c?.title ?? ''} onClose={onKeep}>
      {c ? (
        <View testID="merge-confirm">
          {c.rows.map((r, i) => (
            <View
              key={r.person.id}
              accessible
              accessibilityLabel={`${nameInLabel(r.person)}. ${r.line}.`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 8, minHeight: large ? undefined : 64 }}>
              {large ? null : <Avatar name={r.person.calledName} gender={r.person.gender} photo={r.person.photo} />}
              <View style={{ flex: 1, minWidth: 0, paddingBottom: i === 0 ? 8 : 0, borderBottomWidth: i === 0 ? 1 : 0, borderBottomColor: t.color.hairline }}>
                <Txt variant="body" weight="semibold">
                  {r.person.calledName}
                </Txt>
                <Txt variant="meta" color={t.color.inkMuted}>
                  {r.line}
                </Txt>
              </View>
            </View>
          ))}
          <Txt variant="body" style={{ marginTop: 12, marginBottom: 24 }}>
            {c.body}
          </Txt>
          <View style={{ gap: 8 }}>
            <Button label={c.keep} accessibilityLabel={c.keepLabel} onPress={onKeep} />
            <Button kind="danger" label={c.merge} accessibilityLabel={c.mergeLabel} onPress={once} />
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

/**
 * "Lucy Paul and Rosa chechi can't be one person" (frames 12 and 13; audit M4): the reason only,
 * then two outlined buttons, "Choose someone else" and "Open Lucy Paul's page" (a loop) or "Edit
 * Lucy Paul's details" (different fathers or mothers, a man and a woman). No black button.
 */
export function MergeRefused({
  picked,
  other,
  problem,
  instant,
  onClose,
  onOpen,
}: {
  picked: Person | null;
  other: Person | null;
  problem: MergeProblem | null;
  instant?: boolean;
  onClose: () => void;
  onOpen: (how: 'page' | 'edit') => void;
}) {
  const c = picked && other && problem ? refusedCopy(picked, other, problem) : null;
  return (
    <Sheet visible={!!c} instant={instant} title={c?.title ?? ''} onClose={onClose}>
      {c ? (
        <View style={{ gap: 8, paddingBottom: 8 }}>
          <Txt variant="body" style={{ marginBottom: 12 }}>
            {c.body}
          </Txt>
          <Button kind="secondary" label="Choose someone else" onPress={onClose} />
          {c.opens ? <Button kind="secondary" label={c.second} onPress={() => onOpen(c.opens!)} /> : null}
        </View>
      ) : null}
    </Sheet>
  );
}
