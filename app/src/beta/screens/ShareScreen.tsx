import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { shareBody, shareCaution, spokenCode } from '@/beta/model/manyTrees';
import { shareMessage, shareTitle } from '@/beta/model/share';
import { useVeedu } from '@/theme/veedu';

import { familyHref, goBack, treeHref } from '../nav';
import { Screen, TopBar } from '../ui/chrome';
import { Button, Muted, SvgPicture, Txt } from '../ui/kit';
import { Sheet } from '../ui/overlay';
import { ILLO_SUCCESS } from '../ui/svgs';
import { TreeGate, useParam } from './common';

export function treeLink(key: string): string {
  const origin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'https://veeduapp.vercel.app';
  return `${origin}/t/${key}`;
}

const whatsAppUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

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

/**
 * S0c "Your family tree is ready" (`?new=1`, unchanged until sharing v3 story 6), also the page at
 * `/t/<key>/share`, kept as it is. In the app, Share opens the Share sheet below (story 1).
 */
export function ShareScreen() {
  const isNew = useParam('new') === '1';
  const t = useVeedu();
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  return (
    <TreeGate>
      {({ treeKey: key, state }) => {
        const link = treeLink(key);
        const first = state.view!.families[0];
        const code = state.view!.code;
        const treeName = state.view!.tree.name;
        const close = () => (isNew ? router.replace(treeHref(key)) : goBack(treeHref(key)));
        return (
          <Screen
            top={<TopBar right="close" onRight={close} rightLabel="Close" />}
            dock={
              <View style={{ gap: 8 }}>
                {/* In the dock so it is never cut off by the fold (QA walkthrough issue 5). */}
                <Muted center style={{ marginBottom: 4 }}>
                  {shareCaution(code)}
                </Muted>
                <Button
                  icon={copied === 'yes' ? 'check' : 'copy'}
                  label={copied === 'yes' ? 'Link copied' : 'Copy link'}
                  onPress={async () => setCopied((await copy(link)) ? 'yes' : 'no')}
                />
                <Button
                  kind="secondary"
                  label="Share on WhatsApp"
                  onPress={() => Linking.openURL(whatsAppUrl(shareMessage(treeName, link, code)))}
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
              {shareBody(treeName, code)}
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
            {code ? (
              // Plain numerals, not boxes (nothing to type here); screen readers hear one number at a time.
              // Centred like the rest of the screen; paddingLeft balances the letter spacing after the last number.
              <View style={{ marginTop: 24, alignItems: 'center' }} accessible accessibilityLabel={`Family code: ${spokenCode(code)}`}>
                <Txt variant="label" style={{ textAlign: 'center' }}>
                  Family code
                </Txt>
                <Txt
                  selectable
                  variant="title"
                  weight="bold"
                  style={{ marginTop: 4, paddingLeft: 8, textAlign: 'center', fontSize: Math.round(36 * t.textScale), lineHeight: Math.round(44 * t.textScale), letterSpacing: 8, fontVariant: ['tabular-nums'] }}>
                  {code}
                </Txt>
              </View>
            ) : null}
          </Screen>
        );
      }}
    </TreeGate>
  );
}

/**
 * The Share sheet (sharing v3 spec 3.1; DESIGN.md "Share sheet"): from Share beside the name on
 * every family page and from Home's top bar. It shares the whole tree. One black button, "Send on
 * WhatsApp"; "Copy the link" outlined.
 */
export function ShareSheet({ visible, onClose, treeKey, treeName, code }: { visible: boolean; onClose: () => void; treeKey: string; treeName: string; code?: string }) {
  const t = useVeedu();
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  const link = treeLink(treeKey);
  const close = () => {
    setCopied(null);
    onClose();
  };
  return (
    <Sheet visible={visible} title={shareTitle(treeName)} onClose={close}>
      {code ? (
        // Heard one number at a time.
        <View accessible accessibilityLabel={`Family code: ${spokenCode(code)}`} style={{ marginTop: 4 }}>
          <Txt variant="body">
            {'Family code '}
            <Txt variant="body" weight="bold" style={{ fontVariant: ['tabular-nums'], letterSpacing: 1 }}>
              {code}
            </Txt>
          </Txt>
        </View>
      ) : null}
      <View style={{ gap: 8, marginTop: code ? 20 : 4 }}>
        <Button label="Send on WhatsApp" onPress={() => Linking.openURL(whatsAppUrl(shareMessage(treeName, link, code)))} />
        <Button
          kind="secondary"
          icon={copied === 'yes' ? 'check' : undefined}
          label={copied === 'yes' ? 'Link copied' : 'Copy the link'}
          onPress={async () => setCopied((await copy(link)) ? 'yes' : 'no')}
        />
      </View>
      {copied === 'no' ? (
        <View style={{ marginTop: 12, gap: 4 }}>
          <Txt variant="meta" weight="semibold" color={t.color.danger}>
            {"Couldn't copy. Press and hold the link to copy it."}
          </Txt>
          <Txt variant="meta" weight="medium" selectable style={{ overflowWrap: 'anywhere' } as object} accessibilityLabel={`The link: ${link}`}>
            {link.replace(/^https?:\/\//, '')}
          </Txt>
        </View>
      ) : null}
    </Sheet>
  );
}
