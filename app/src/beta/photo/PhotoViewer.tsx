import { useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PersonPhoto } from '@/beta/model/types';
import { useVeedu } from '@/theme/veedu';

import { Icon } from '../ui/kit';
import { blurUri, PhotoBaseContext, photoUri } from './url';

/** Backdrop of the enlarged photo: near black, so the picture is all you see (DESIGN.md "Photo viewer"). */
const BACKDROP = 'rgba(0, 0, 0, 0.92)';
/** The profile file is 512 px; it is never drawn larger. */
const MAX_SIDE = 512;

/**
 * The enlarged photo (WhatsApp's pattern: tap the picture to see it big). The 512 file, centred on a
 * dark backdrop, as large as fits up to 512. Close: the × (48 px target), a tap on the backdrop, or
 * Escape (onRequestClose). The caller puts focus back on the avatar when it closes.
 */
export function PhotoViewer({ photo, who, visible, onClose }: { photo: PersonPhoto | null | undefined; who: string; visible: boolean; onClose: () => void }) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  const base = useContext(PhotoBaseContext);
  const { width, height } = useWindowDimensions();
  const [loaded, setLoaded] = useState<string | null>(null);
  const closeRef = useRef<unknown>(null);
  // Focus starts on the × so Enter or Escape closes it at once (RULES.md 8.4).
  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(() => (closeRef.current as HTMLElement | null)?.focus?.(), 50);
    return () => clearTimeout(id);
  }, [visible]);
  const uri = photoUri(base, photo, 'profile');
  const side = Math.max(120, Math.min(MAX_SIDE, width - 32, height - insets.top - insets.bottom - 2 * (t.size.target + 16)));
  const blur = uri && loaded !== uri ? blurUri(photo?.hash) : null;
  return (
    <Modal visible={visible && !!uri} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: BACKDROP, alignItems: 'center', justifyContent: 'center' }]} role="dialog" aria-modal aria-label={`${who}'s photo, enlarged`} testID="photo-viewer">
        {/* The backdrop closes it; it is not a screen-reader target (the × is). */}
        <Pressable onPress={onClose} accessible={false} focusable={false} style={StyleSheet.absoluteFill} testID="photo-viewer-backdrop" />
        <View style={{ width: side, height: side, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
          {blur ? <Image source={{ uri: blur }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
          {uri && loaded !== uri ? <ActivityIndicator color="#ffffff" /> : null}
          {uri ? (
            <Image
              testID="photo-viewer-image"
              source={{ uri }}
              accessibilityLabel={`${who}'s photo, enlarged`}
              style={[StyleSheet.absoluteFill, { opacity: loaded === uri ? 1 : 0 }]}
              resizeMode="cover"
              onLoad={() => setLoaded(uri)}
            />
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          ref={closeRef as never}
          style={({ pressed }) => ({
            position: 'absolute',
            top: insets.top + 8,
            right: 8,
            width: t.size.target,
            height: t.size.target,
            borderRadius: t.size.target / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? 'rgba(255, 255, 255, 0.2)' : 'transparent',
          })}>
          <Icon name="close" color="#ffffff" size={28} strokeWidth={2.5} />
        </Pressable>
      </View>
    </Modal>
  );
}
