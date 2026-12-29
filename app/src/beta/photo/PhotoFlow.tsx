import { useEffect, useState, type ComponentType } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useVeedu } from '@/theme/veedu';

import { MAX_WIDTH } from '../ui/chrome';
import { Button, Icon, Txt } from '../ui/kit';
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

/** The cropper's second button: "Take again" (the camera) or "Choose another" (the library), opening the same source. */
export type CropAgain = { label: string; icon: 'camera' | 'image'; onPress: () => void };
type CropperProps = { file: Blob; who: string; onDone: (p: PreparedPhoto) => void; onCancel: () => void; again?: CropAgain };

/**
 * One key per picked file, so "Take again" or "Choose another" starts a fresh cropper: the old
 * picture, crop and zoom go at once and "Use this photo" waits for the new one (code review S1).
 */
const fileKeys = new WeakMap<Blob, number>();
let nextFileKey = 0;
const fileKey = (file: Blob) => {
  let k = fileKeys.get(file);
  if (k === undefined) fileKeys.set(file, (k = ++nextFileKey));
  return k;
};

/**
 * The step before the phone's camera (photo-badge "After the shutter", option 1): shown the first two
 * times "Take photo" is used on this phone, then remembered (Tony, 28 Dec 2026).
 */
const TIP_KEY = 'veedu.cameraTipShown';
export function cameraTipDue(): boolean {
  try {
    return Number(window.localStorage.getItem(TIP_KEY) ?? 0) < 2;
  } catch {
    return false;
  }
}
export function noteCameraTip() {
  try {
    window.localStorage.setItem(TIP_KEY, String(Number(window.localStorage.getItem(TIP_KEY) ?? 0) + 1));
  } catch {
    /* private mode: the step shows again next time */
  }
}

/**
 * "Joy's photo" before the camera opens: "The phone's camera will open. After the photo, tap ✓ to use
 * it.", a large drawing of where the ✓ is, the black 64 px "Open the camera" and "Cancel" (RULES
 * Exceptions: 64 px on this screen). "Open the camera" opens it straight from the tap.
 */
export function CameraTip({ visible, title, onOpen, onCancel }: { visible: boolean; title: string; onOpen: () => void; onCancel: () => void }) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: t.color.bg, paddingTop: insets.top }} role="dialog" aria-modal aria-label={title}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: t.space.gutter, paddingTop: 20, paddingBottom: Math.max(insets.bottom, 24), width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
          <Txt variant="title" accessibilityRole="header" aria-level={1}>
            {title}
          </Txt>
          <Txt variant="body" weight="medium" style={{ marginTop: 12 }}>
            {"The phone's camera will open. After the photo, tap ✓ to use it."}
          </Txt>
          {/* A phone camera's foot after the shutter: ✗ on the left, the ✓ circled on the right. A drawing: hidden from screen readers. */}
          <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginTop: 20, borderRadius: t.radius.card, overflow: 'hidden', backgroundColor: '#1B1B1B' }}>
            <View style={{ height: 120, backgroundColor: '#3A3A3A', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="image" size={48} color="#9A9A9A" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, height: 104 }}>
              <Icon name="close" size={36} color="#FFFFFF" />
              <View style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#54C5B5', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="check" size={44} strokeWidth={3} color="#FFFFFF" />
              </View>
            </View>
          </View>
          <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 12, textAlign: 'center' }}>
            The ✓ is at the bottom, on the right.
          </Txt>
          <View style={{ gap: 8, marginTop: 24 }}>
            <Button label="Open the camera" icon="camera" onPress={onOpen} style={{ minHeight: 64 }} />
            <Button label="Cancel" kind="text" onPress={onCancel} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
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
export function PhotoCropModal({ file, title, who, onDone, onCancel, again }: { file: Blob | null; title: string; who: string; onDone: (p: PreparedPhoto) => void; onCancel: () => void; again?: CropAgain }) {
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
            <Cropper key={fileKey(file)} file={file} who={who} onDone={onDone} onCancel={onCancel} again={again} />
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
