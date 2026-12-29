import { createElement, useEffect, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useLargeText, useVeedu } from '@/theme/veedu';

import { Button, Icon, Txt, webOnly } from '../ui/kit';
import { loadEncoder, openImage, preparePhoto, type PreparedPhoto } from './encode';
import type { CropAgain } from './PhotoFlow';

/** Zoom steps of the minus and plus buttons; the slider goes from 1 to 4. */
const ZOOM_MIN = 1;
const ZOOM_MAX = 4;
const ZOOM_STEP = 0.5;

/**
 * The slider's thumb is 28 px on a 6 px track (photos UX audit 5): `accentColor` alone does not size it.
 * Plain CSS, as the thumb has no style prop.
 */
const SLIDER_CSS = (ink: string, track: string) => `
.veedu-zoom{-webkit-appearance:none;appearance:none;background:transparent;width:100%;height:48px;margin:0;cursor:pointer}
.veedu-zoom::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:${track}}
.veedu-zoom::-moz-range-track{height:6px;border-radius:3px;background:${track}}
.veedu-zoom::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:${ink};border:3px solid #fff;box-shadow:0 0 0 1px ${ink};margin-top:-11px}
.veedu-zoom::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:${ink};border:3px solid #fff;box-shadow:0 0 0 1px ${ink}}
.veedu-zoom:focus-visible{outline:2px solid ${ink};outline-offset:2px}
`;

/** HEIC (iPhone's own format) opens in Safari but not in most other browsers. */
const isHeic = (file: Blob) => /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test((file as File).name ?? '');

/**
 * The circle crop (photos-plan.md, screens): drag to place the face, pinch or the slider (or its
 * minus and plus buttons) to zoom, then "Use this photo". Loaded only when someone picks a photo
 * (with react-easy-crop, pica and the encoder), so lists never pay for it. Web only for now.
 */
export default function PhotoCropper({ file, who, onDone, onCancel, again }: { file: Blob; who: string; onDone: (p: PreparedPhoto) => void; onCancel: () => void; again?: CropAgain }) {
  const large = useLargeText();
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
            // For the screen only: a JPEG of the opened picture is far smaller than a PNG (the crop uses the canvas).
            canvas.toBlob(
              (b) => {
                if (!b || !live) return b ? resolve() : reject(new Error('no blob'));
                url = URL.createObjectURL(b);
                setSrc({ canvas, url });
                resolve();
              },
              'image/jpeg',
              0.92,
            ),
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
          {isHeic(file) ? "This photo couldn't be opened. Try a JPEG photo instead." : "This photo couldn't be opened. Try another one."}
        </Txt>
        <Button label="Close" kind="secondary" onPress={onCancel} />
      </View>
    );
  }

  const setZoomTo = (z: number) => setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100)));
  return (
    <View>
      {createElement('style', { dangerouslySetInnerHTML: { __html: SLIDER_CSS(t.color.ink, t.color.hairline) } })}
      <Txt variant="body" style={{ marginTop: 4 }}>
        {`Move the photo until ${who}'s face is in the circle.`}
      </Txt>
      {/* At most half the screen high, so there is always room to scroll beside it (photos UX audit 3). */}
      <View
        style={[
          { width: '100%', maxWidth: 400, aspectRatio: 1, alignSelf: 'center', marginTop: 16, backgroundColor: t.color.surface, borderRadius: t.radius.card, overflow: 'hidden' },
          // At 150% and over the crop area shrinks so the buttons stay in reach (photo-badge cam3-crop-200).
          webOnly({ width: large ? 'min(100%, 240px, 32vh)' : 'min(100%, 400px, 50vh)' }) as object,
        ]}
        testID="photo-crop-area">
        {src ? (
          <Cropper
            image={src.url}
            crop={crop}
            zoom={zoom}
            aspect={1}
            minZoom={ZOOM_MIN}
            maxZoom={ZOOM_MAX}
            cropShape="round"
            showGrid={false}
            objectFit="cover"
            onCropChange={setCrop}
            onZoomChange={setZoomTo}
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
          Make it bigger or smaller
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <ZoomButton icon="minus" label="Make the photo smaller" disabled={zoom <= ZOOM_MIN} onPress={() => setZoomTo(zoom - ZOOM_STEP)} />
          <View style={{ flex: 1, minWidth: 0 }}>
            {createElement('input', {
              type: 'range',
              className: 'veedu-zoom',
              min: ZOOM_MIN,
              max: ZOOM_MAX,
              step: 0.01,
              value: zoom,
              'aria-labelledby': 'photo-zoom-label',
              'aria-valuetext': `${Math.round(zoom * 100)}%`,
              onChange: (e: { target: { value: string } }) => setZoomTo(Number(e.target.value)),
            })}
          </View>
          <ZoomButton icon="plus" label="Make the photo bigger" disabled={zoom >= ZOOM_MAX} onPress={() => setZoomTo(zoom + ZOOM_STEP)} />
        </View>
      </View>
      <View style={{ gap: 8, marginTop: 24 }}>
        {/* 64 high here (RULES Exceptions): she holds the phone at arm's length right after the shutter. */}
        <Button label={busy ? 'Preparing the photo…' : 'Use this photo'} icon={busy ? undefined : 'check'} disabled={!src || !area || busy} onPress={use} style={{ minHeight: 64 }} />
        {again ? <Button label={again.label} icon={again.icon} kind="secondary" disabled={busy} onPress={again.onPress} style={{ minHeight: 64 }} /> : null}
        <Button label="Cancel" kind="text" onPress={onCancel} />
      </View>
    </View>
  );
}

/** A 48 px outlined icon button at each end of the slider (photos UX audit 5). */
function ZoomButton({ icon, label, disabled, onPress }: { icon: 'minus' | 'plus'; label: string; disabled: boolean; onPress: () => void }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: t.size.target,
        height: t.size.target,
        borderRadius: t.size.target / 2,
        borderWidth: t.border.control,
        borderColor: disabled ? t.color.hairline : t.color.ink,
        backgroundColor: pressed ? t.color.surface : t.color.bg,
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Icon name={icon} size={20} color={disabled ? t.color.border : t.color.ink} />
    </Pressable>
  );
}
