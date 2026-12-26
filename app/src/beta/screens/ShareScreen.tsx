import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { familyLabel } from '@/beta/model/labels';
import { useVeedu } from '@/theme/veedu';

import { familyHref, goBack, treeHref } from '../nav';
import { Screen, TopBar } from '../ui/chrome';
import { Button, Muted, SvgPicture, Txt } from '../ui/kit';
import { ILLO_SUCCESS } from '../ui/svgs';
import { TreeGate, useParam } from './common';

export function treeLink(key: string): string {
  const origin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'https://veedu-family.vercel.app';
  return `${origin}/t/${key}`;
}

export function shareMessage(treeName: string, link: string): string {
  return `Join our family tree on Veedu. Open this link to see the ${familyLabel(treeName)} and add the people you know: ${link}\nPlease keep the link within the family. Anyone who has it can change the tree.`;
}

async function copy(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'absolute';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/** S0c "Your family tree is ready", also Share on S1. */
export function ShareScreen() {
  const isNew = useParam('new') === '1';
  const t = useVeedu();
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  return (
    <TreeGate>
      {({ treeKey: key, state }) => {
        const link = treeLink(key);
        const first = state.view!.families[0];
        const close = () => (isNew ? router.replace(treeHref(key)) : goBack(treeHref(key)));
        return (
          <Screen
            top={<TopBar right="close" onRight={close} rightLabel="Close" />}
            dock={
              <View style={{ gap: 8 }}>
                {/* In the dock so it is never cut off by the fold (QA walkthrough issue 5). */}
                <Muted center style={{ marginBottom: 4 }}>
                  Anyone with this link can see and change this tree.
                </Muted>
                <Button
                  icon={copied === 'yes' ? 'check' : 'copy'}
                  label={copied === 'yes' ? 'Link copied' : 'Copy link'}
                  onPress={async () => setCopied((await copy(link)) ? 'yes' : 'no')}
                />
                <Button
                  kind="secondary"
                  label="Share on WhatsApp"
                  onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(shareMessage(state.view!.tree.name, link))}`)}
                />
                <Button
                  kind="text"
                  label="Open the tree"
                  onPress={() => {
                    if (isNew && first) router.replace(familyHref(key, first.id));
                    else close();
                  }}
                />
              </View>
            }>
            <View style={{ alignItems: 'center', paddingTop: 20, paddingBottom: 12 }}>
              <SvgPicture svg={ILLO_SUCCESS} width={190} height={121} />
            </View>
            <Txt variant="title" style={{ textAlign: 'center' }} accessibilityRole="header" aria-level={1}>
              {isNew ? 'Your family tree is ready' : 'Share the family tree'}
            </Txt>
            <Muted center style={{ marginTop: 8, fontSize: t.font.scale.body.fontSize, lineHeight: t.font.scale.body.lineHeight }}>
              Send this link to your family so they can add the people they know.
            </Muted>
            <View
              style={{
                marginTop: 24,
                minHeight: t.size.field,
                paddingHorizontal: 16,
                paddingVertical: 12,
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: t.color.hairline,
                backgroundColor: t.color.surface,
                borderRadius: t.radius.field,
              }}>
              <Txt variant="meta" weight="medium" selectable numberOfLines={copied === 'no' ? undefined : 1} style={{ color: t.color.ink, overflowWrap: 'anywhere' } as object} accessibilityLabel={`The link: ${link}`}>
                {link.replace(/^https?:\/\//, '')}
              </Txt>
            </View>
            {copied === 'no' ? (
              <Txt variant="meta" weight="semibold" color={t.color.danger} style={{ marginTop: 8, textAlign: 'center' }}>
                {"Couldn't copy. Press and hold the link to copy it."}
              </Txt>
            ) : null}
          </Screen>
        );
      }}
    </TreeGate>
  );
}
