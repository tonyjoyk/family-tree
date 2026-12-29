import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { API_BASE } from '@/remote/api';
import { useVeedu } from '@/theme/veedu';

import { Screen, Title, TopBar, useDocumentTitle } from '../ui/chrome';
import { ErrorText, FieldBlock, Input } from '../ui/form';
import { Button, Muted, Txt } from '../ui/kit';
import { goBack } from '../nav';

/**
 * `/admin`: the owner's numbers (placeholder; the visual page comes later, metrics-dashboard-mock-v2).
 * Asks for the stats key once and keeps it in this tab only (sessionStorage), sends it only in the
 * Authorization header of GET /api/stats, never in an address. Shows the answer as a plain list.
 */
const TOKEN = 'veedu/statsKey';

function session(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

/** `{ a: { b: 1 } }` -> ["a.b: 1"]; short number lists stay on one line. */
export function flatten(v: unknown, path = ''): string[] {
  if (Array.isArray(v) && v.every((x) => x === null || typeof x !== 'object')) return [`${path}: ${v.map((x) => (x === null ? '–' : String(x))).join(', ')}`];
  if (v && typeof v === 'object') {
    const out: string[] = [];
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) out.push(...flatten(x, path ? `${path}.${k}` : k));
    return out;
  }
  return [`${path}: ${v === null ? '–' : String(v)}`];
}

export function AdminScreen() {
  const t = useVeedu();
  useDocumentTitle('Veedu numbers');
  const [key, setKey] = useState<string | null>(() => session()?.getItem(TOKEN) ?? null);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!key) return;
    let live = true;
    setBusy(true);
    fetch(`${API_BASE}/api/stats?weeks=12`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, cache: 'no-store' })
      .then(async (res) => {
        if (!live) return;
        if (res.status === 401) {
          session()?.removeItem(TOKEN);
          setKey(null);
          setError('That key is not right.');
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        setData(await res.json());
        setError(null);
      })
      .catch(() => live && setError("Couldn't load the numbers. Try again."))
      .finally(() => live && setBusy(false));
    return () => {
      live = false;
    };
  }, [key]);

  const use = () => {
    const k = typed.trim();
    if (!k) return setError('Type the key.');
    session()?.setItem(TOKEN, k);
    setTyped('');
    setKey(k);
  };
  const forget = () => {
    session()?.removeItem(TOKEN);
    setKey(null);
    setData(null);
  };

  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack('/')} />}>
      <Title>Veedu numbers</Title>
      {!key ? (
        <View style={{ marginTop: 16, gap: 12 }}>
          <FieldBlock label="Stats key" hint="Kept in this tab only." error={error}>
            <Input label="Stats key" value={typed} onChangeText={setTyped} secureTextEntry autoCapitalize="none" onSubmitEditing={use} invalid={!!error} />
          </FieldBlock>
          <Button label="Show the numbers" onPress={use} />
        </View>
      ) : (
        <View style={{ marginTop: 16, gap: 4 }}>
          {busy ? <Muted>Loading…</Muted> : null}
          {error ? <ErrorText text={error} /> : null}
          <View role="list" style={{ gap: 2 }}>
            {data
              ? flatten(data).map((line) => (
                  <Txt key={line.slice(0, line.indexOf(':'))} role="listitem" variant="meta" selectable style={{ color: t.color.ink, fontVariant: ['tabular-nums'] }}>
                    {line}
                  </Txt>
                ))
              : null}
          </View>
          <View style={{ marginTop: 16 }}>
            <Button kind="secondary" label="Forget the key" onPress={forget} />
          </View>
        </View>
      )}
    </Screen>
  );
}
