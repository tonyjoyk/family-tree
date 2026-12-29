import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { shareBody, shareCaution, spokenCode } from '@/beta/model/manyTrees';
import { shareMessage, shareTitle, shareWarning } from '@/beta/model/share';
import { useVeedu } from '@/theme/veedu';

import { track } from '../metrics';
import { familyHref, goBack, treeHref } from '../nav';
import { Screen, TopBar } from '../ui/chrome';
import { Button, Muted, SaidAs, SvgPicture, TextLink, Txt } from '../ui/kit';
import { Sheet } from '../ui/overlay';
import { ILLO_SUCCESS } from '../ui/svgs';
import { TreeGate, useParam } from './common';

export function treeLink(key: string): string {
  const origin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'https://veeduapp.vercel.app';
  return `${origin}/t/${key}`;
}

const whatsAppUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/**
 * Copy the link. Without the clipboard API (an http address, an old in-app browser), copy from a
 * hidden text box placed inside the open sheet, if there is one: a sheet keeps focus inside it, so a
 * box outside would lose focus and copy nothing. True only when the link itself was selected and copied.
 */
async function copy(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  if (typeof document === 'undefined') return false;
  const before = document.activeElement as HTMLElement | null;
  const host = document.querySelector('[aria-modal="true"]') ?? document.body;
  const el = document.createElement('textarea');
  try {
    el.value = text;
    el.setAttribute('readonly', '');
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { position: 'fixed', top: '0', left: '0', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none' });
    host.appendChild(el);
    el.focus();
    el.select();
    el.setSelectionRange(0, text.length);
    const selected = document.activeElement === el && el.selectionStart === 0 && el.selectionEnd === text.length;
    return document.execCommand('copy') && selected;
  } catch {
    return false;
  } finally {
    el.remove();
    before?.focus?.();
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
  // Usage count (success-metrics.md, flow 12): the share page opened by choice. The page that opens by
  // itself after starting a tree (new=1) is not a share started.
  useEffect(() => {
    if (!isNew) track('share_open');
  }, [isNew]);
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
                  onPress={async () => {
                    track('share_copy');
                    setCopied((await copy(link)) ? 'yes' : 'no');
                  }}
                />
                <Button
                  kind="secondary"
                  label="Share on WhatsApp"
                  onPress={() => {
                    track('share_whatsapp');
                    Linking.openURL(whatsAppUrl(shareMessage(treeName, link, code)));
                  }}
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
              <SaidAs said={`Family code: ${spokenCode(code)}`} style={{ marginTop: 24, alignItems: 'center' }}>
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
              </SaidAs>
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
  // Usage count (success-metrics.md, flow 12): the sheet opened.
  useEffect(() => {
    if (visible) track('share_open');
  }, [visible]);
  const close = () => {
    setCopied(null);
    onClose();
  };
  return (
    <Sheet visible={visible} title={shareTitle(treeName)} onClose={close}>
      {code ? (
        // Heard one number at a time; the code can be selected.
        <SaidAs said={`Family code: ${spokenCode(code)}`} style={{ marginTop: 4 }}>
          <Txt variant="body" selectable>
            {'Family code '}
            <Txt variant="body" weight="bold" style={{ fontVariant: ['tabular-nums'], letterSpacing: 1 }}>
              {code}
            </Txt>
          </Txt>
        </SaidAs>
      ) : null}
      {/* What families are told about privacy today, kept (owner default). */}
      <Muted style={{ marginTop: 4 }}>{shareWarning(code)}</Muted>
      <View style={{ gap: 8, marginTop: 20 }}>
        <Button
          label="Send on WhatsApp"
          onPress={() => {
            track('share_whatsapp');
            Linking.openURL(whatsAppUrl(shareMessage(treeName, link, code)));
          }}
        />
        <Button
          kind="secondary"
          icon={copied === 'yes' ? 'check' : undefined}
          label={copied === 'yes' ? 'Link copied' : 'Copy the link'}
          onPress={async () => {
            track('share_copy');
            setCopied((await copy(link)) ? 'yes' : 'no');
          }}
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
      {/* A quiet line: the privacy note, one tap (PRIVACY-NOTE.md). */}
      <View style={{ marginTop: 8 }}>
        <TextLink
          label="Privacy"
          onPress={() => {
            close();
            router.push('/privacy');
          }}
        />
      </View>
    </Sheet>
  );
}
