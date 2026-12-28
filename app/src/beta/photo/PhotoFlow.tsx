import { useEffect, useState, type ComponentType } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useVeedu } from '@/theme/veedu';

import { MAX_WIDTH } from '../ui/chrome';
import { Button, Txt } from '../ui/kit';
import type { PreparedPhoto } from './encode';

/** Photos are added on the web for now (the native app would use expo-image-manipulator). */
export const canAddPhotos = Platform.OS === 'web' && typeof document !== 'undefined';

/**
 * Opens the phone's photo picker, or with `camera` its camera ("Take photo": `capture`, the back
 * camera; a computer ignores it and shows the file picker). Resolves with the chosen file, or null
 * when the person closes it. The input is put in the page so test drivers and older Safari see it.
 */
export function pickPhoto(opts: { camera?: boolean } = {}): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (opts.camera) input.setAttribute('capture', 'environment');
    input.style.display = 'none';
    input.setAttribute('data-testid', 'photo-input');
    let done = false;
    const finish = (f: File | null) => {
      if (done) return;
      done = true;
      input.remove();
      resolve(f);
    };
    input.addEventListener('change', () => finish(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => finish(null));
    document.body.appendChild(input);
    input.click();
  });
}

type CropperProps = { file: Blob; who: string; onDone: (p: PreparedPhoto) => void; onCancel: () => void };
let cropperModule: Promise<ComponentType<CropperProps>> | null = null;
/** The cropper, react-easy-crop, pica and the encoder load here, on first use, not with the app. */
const loadCropper = () => {
  cropperModule ??= import('./PhotoCropper').then((m) => m.default);
  cropperModule.catch(() => {
    cropperModule = null;
  });
  return cropperModule;
};

/**
 * A screen of its own over the person page: "Joy's photo", the circle crop and "Use this photo"
 * (its one black button: the job this screen does). Close and Cancel lose nothing.
 */
export function PhotoCropModal({ file, title, who, onDone, onCancel }: { file: Blob | null; title: string; who: string; onDone: (p: PreparedPhoto) => void; onCancel: () => void }) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  const [Cropper, setCropper] = useState<ComponentType<CropperProps> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!file || Cropper) return;
    let live = true;
    loadCropper().then(
      (C) => live && setCropper(() => C),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [file, Cropper]);
  return (
    <Modal visible={!!file} animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: t.color.bg, paddingTop: insets.top }} role="dialog" aria-modal aria-label={title}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: t.space.gutter, paddingTop: 20, paddingBottom: Math.max(insets.bottom, 24), width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
          <Txt variant="title" accessibilityRole="header" aria-level={1}>
            {title}
          </Txt>
          {failed ? (
            <View style={{ gap: 20, marginTop: 16 }}>
              <Txt variant="body" accessibilityRole="alert">
                {"The photo couldn't be opened. Check your connection and try again."}
              </Txt>
              <Button label="Close" kind="secondary" onPress={onCancel} />
            </View>
          ) : Cropper && file ? (
            <Cropper file={file} who={who} onDone={onDone} onCancel={onCancel} />
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 48, gap: 16 }} aria-live="polite">
              <ActivityIndicator color={t.color.ink} />
              <Txt variant="meta" color={t.color.inkMuted}>
                Opening the photo…
              </Txt>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
