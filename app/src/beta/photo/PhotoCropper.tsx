import { createElement, useEffect, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { ActivityIndicator, View } from 'react-native';

import { useVeedu } from '@/theme/veedu';

import { Button, Txt } from '../ui/kit';
import { loadEncoder, openImage, preparePhoto, type PreparedPhoto } from './encode';

/**
 * The circle crop (photos-plan.md, screens): drag to place the face, pinch or the Zoom slider to
 * zoom, then "Use this photo". Loaded only when someone picks a photo (with react-easy-crop, pica
 * and the encoder), so lists never pay for it. Web only for now.
 */
export default function PhotoCropper({ file, who, onDone, onCancel }: { file: Blob; who: string; onDone: (p: PreparedPhoto) => void; onCancel: () => void }) {
  const t = useVeedu();
  const [src, setSrc] = useState<{ canvas: HTMLCanvasElement; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let url = '';
    let live = true;
    loadEncoder().catch(() => undefined);
    openImage(file)
      .then(
        (canvas) =>
          new Promise<void>((resolve, reject) =>
            canvas.toBlob((b) => {
              if (!b || !live) return b ? resolve() : reject(new Error('no blob'));
              url = URL.createObjectURL(b);
              setSrc({ canvas, url });
              resolve();
            }, 'image/png'),
          ),
      )
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  const use = async () => {
    if (!src || !area || busy) return;
    setBusy(true);
    try {
      onDone(await preparePhoto(src.canvas, area));
    } catch {
      setBusy(false);
      setFailed(true);
    }
  };

  if (failed) {
    return (
      <View style={{ gap: 20, marginTop: 16 }}>
        <Txt variant="body" accessibilityRole="alert">
          {"This photo couldn't be opened. Try another one."}
        </Txt>
        <Button label="Close" kind="secondary" onPress={onCancel} />
      </View>
    );
  }

  return (
    <View>
      <Txt variant="meta" color={t.color.inkMuted} style={{ marginTop: 4 }}>
        {`Drag to place ${who}'s face in the circle. Pinch or use the slider to zoom.`}
      </Txt>
      <View style={{ width: '100%', maxWidth: 400, aspectRatio: 1, alignSelf: 'center', marginTop: 16, backgroundColor: t.color.surface, borderRadius: t.radius.card, overflow: 'hidden' }}>
        {src ? (
          <Cropper
            image={src.url}
            crop={crop}
            zoom={zoom}
            aspect={1}
            minZoom={1}
            maxZoom={4}
            cropShape="round"
            showGrid={false}
            objectFit="cover"
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_a, px) => setArea(px)}
            mediaProps={{ alt: '' }}
            cropperProps={{ 'aria-label': `Photo of ${who}. Use the arrow keys to move it.` } as object}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={t.color.ink} />
          </View>
        )}
      </View>
      <View style={{ marginTop: 16, gap: 4 }}>
        <Txt variant="body" weight="semibold" nativeID="photo-zoom-label">
          Zoom
        </Txt>
        {createElement('input', {
          type: 'range',
          min: 1,
          max: 4,
          step: 0.01,
          value: zoom,
          'aria-labelledby': 'photo-zoom-label',
          onChange: (e: { target: { value: string } }) => setZoom(Number(e.target.value)),
          style: { width: '100%', height: t.size.target, margin: 0, accentColor: t.color.ink, cursor: 'pointer' },
        })}
      </View>
      <View style={{ gap: 8, marginTop: 24 }}>
        <Button label={busy ? 'Preparing the photo…' : 'Use this photo'} disabled={!src || !area || busy} onPress={use} />
        <Button label="Cancel" kind="text" onPress={onCancel} />
      </View>
    </View>
  );
}
