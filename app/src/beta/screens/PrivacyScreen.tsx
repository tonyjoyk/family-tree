import { createElement, type ReactNode } from 'react';
import { Linking, Platform, Text, View } from 'react-native';

import { useVeedu } from '@/theme/veedu';

import { goBack } from '../nav';
import { Screen, Title, TopBar, useDocumentTitle } from '../ui/chrome';
import { Txt } from '../ui/kit';

/**
 * The privacy note (`/privacy`): design/veedu/PRIVACY-NOTE.md, word for word. One screen, to read,
 * not to agree to: no "Accept" (RULES 1.1; DESIGN.md "Privacy note"). Reached from Start, the Share
 * sheet and the beta notice. If the note changes, change PRIVACY_LINES and e2e suite 38 with it.
 */
export const PRIVACY_TITLE = 'Your family tree is for your family';
export const SUPPORT_EMAIL = 'veedusupport@gmail.com';
const LINES = [
  'Anyone with the link or the family code can see and change your tree. Share it only with family.',
  'What you add is used only for your family tree. We never sell it or share it, and there are no ads.',
  // Added with the usage counting, in the same release (PRIVACY-NOTE.md, notes for the build).
  'We count how Veedu is used, to make it better. The counts never include names or anything you type.',
  'The number of the person who started the tree is locked away and never shown.',
  'A copy is saved every day, so mistakes can be undone.',
];
const LAST = 'To remove someone, open them and tap Edit. To remove a whole tree, write to ';

export function PrivacyScreen() {
  const t = useVeedu();
  useDocumentTitle(PRIVACY_TITLE);
  const line = (key: string, children: ReactNode) => (
    <View key={key} role="listitem" style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      {/* A small dot, level with the first line; decoration only. */}
      <View aria-hidden style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.color.inkMuted, marginTop: Math.round(10 * t.textScale) }} />
      <Txt variant="body" selectable style={[{ flex: 1, minWidth: 0 }, { overflowWrap: 'anywhere' } as object]}>
        {children}
      </Txt>
    </View>
  );
  // The address is a mailto link whose words can also be selected and copied: a mailto link fails in some in-app browsers.
  const linkStyle = { color: t.color.link, textDecorationLine: 'underline' as const, fontWeight: '600' as const };
  const email =
    Platform.OS === 'web'
      ? // When it wraps (200% text) it breaks after "@", never inside "gmail": a <wbr>, no hidden character in the copied text.
        createElement(
          'a',
          { href: `mailto:${SUPPORT_EMAIL}`, style: { ...linkStyle, textDecoration: 'underline', fontFamily: 'inherit', userSelect: 'text', WebkitUserSelect: 'text', WebkitTouchCallout: 'default', overflowWrap: 'break-word' } },
          ...SUPPORT_EMAIL.split('@').flatMap((part, i) => (i === 0 ? [`${part}@`, createElement('wbr', { key: 'wbr' })] : [part])),
        )
      : (
        <Text accessibilityRole="link" style={linkStyle} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>
          {SUPPORT_EMAIL}
        </Text>
      );
  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack({ pathname: '/', params: { new: '1' } })} />}>
      <Title>{PRIVACY_TITLE}</Title>
      <View role="list" style={{ marginTop: 16, gap: 12 }}>
        {LINES.map((text, i) => line(String(i), text))}
        {line(
          'last',
          <>
            {LAST}
            {email}.
          </>,
        )}
      </View>
    </Screen>
  );
}
