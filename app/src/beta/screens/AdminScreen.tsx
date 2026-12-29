import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

import { API_BASE } from '@/remote/api';
import { useVeedu, type VeeduTheme } from '@/theme/veedu';

import { dashboard, EMPTY_TEXT, isEmpty, SETUP_TEXT, weekTitle, type CardView, type Dashboard, type Dir, type FlowView, type Run, type Stats } from '../model/adminView';
import { Screen, Title, TopBar, useDocumentTitle } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Button, Muted, Txt } from '../ui/kit';
import { LineChart } from '../ui/LineChart';

/**
 * `/admin`: the owner's numbers (metrics-dashboard-mock-v2.html; metrics-dashboard-audit.md
 * sections 3 and 4). Not linked from anywhere, and never indexed.
 *
 * The key: asked for once, kept in this tab only (sessionStorage), sent only in the Authorization
 * header of GET /api/stats; never in an address, a log or localStorage. "Sign out" forgets it; a 401
 * forgets it and asks again. The page itself is web only: plain HTML and SVG, laid out by the CSS
 * below (the mock's, with every size scaled by the text size).
 */
const TOKEN = 'veedu/statsKey';
const WEEKS = 12;

function session(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

type Load = { state: 'loading' } | { state: 'ready'; data: Stats } | { state: 'failed'; message: string };

/** Web: <meta name="robots" content="noindex"> while the page is open (unless the site already says so). */
function useNoIndex() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if ([...document.querySelectorAll('meta[name=robots]')].some((m) => /noindex/.test(m.getAttribute('content') ?? ''))) return;
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

export function AdminScreen() {
  useDocumentTitle('Veedu numbers');
  useNoIndex();
  const [key, setKey] = useState<string | null>(() => session()?.getItem(TOKEN) ?? null);
  const [asked, setAsked] = useState<string | null>(null);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);

  const signOut = useCallback((why: string | null = null) => {
    session()?.removeItem(TOKEN);
    setKey(null);
    setAsked(why);
    setLoad({ state: 'loading' });
  }, []);

  useEffect(() => {
    if (!key) return;
    let live = true;
    setLoad({ state: 'loading' });
    fetch(`${API_BASE}/api/stats?weeks=${WEEKS}`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, cache: 'no-store' })
      .then(async (res) => {
        if (!live) return;
        if (res.status === 401) return signOut("That key didn't work.");
        if (res.status === 503) return setLoad({ state: 'failed', message: "Counting isn't set up on this server." });
        // A setup error on the server (500 not-configured): not a connection problem.
        if (res.status === 500) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          if (body?.error === 'not-configured') return setLoad({ state: 'failed', message: SETUP_TEXT });
        }
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Stats;
        if (live) setLoad({ state: 'ready', data });
      })
      .catch(() => live && setLoad({ state: 'failed', message: "Couldn't load the numbers. Check your connection and try again." }));
    return () => {
      live = false;
    };
  }, [key, attempt, signOut]);

  if (Platform.OS !== 'web') {
    return (
      <Screen top={<TopBar />}>
        <Title>Veedu numbers</Title>
        <Muted>Open this page in a web browser.</Muted>
      </Screen>
    );
  }
  if (!key) {
    return (
      <KeyScreen
        error={asked}
        onOpen={(k) => {
          session()?.setItem(TOKEN, k);
          setAsked(null);
          setKey(k);
        }}
      />
    );
  }
  const out = () => signOut();
  if (load.state === 'ready') {
    if (isEmpty(load.data)) {
      return (
        <Shell week={weekTitle(load.data.weeks[load.data.weeks.length - 1])} onSignOut={out}>
          <h1 className="empty">{EMPTY_TEXT}</h1>
        </Shell>
      );
    }
    return <Page v={dashboard(load.data)} onSignOut={out} />;
  }
  return (
    <Shell week="" onSignOut={out}>
      {load.state === 'loading' ? (
        <p className="wait" role="status">
          Loading the numbers…
        </p>
      ) : (
        <div className="failed" role="alert">
          <p>{load.message}</p>
          <button type="button" className="again" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      )}
    </Shell>
  );
}

/** "Admin key" and one black button. */
function KeyScreen({ error, onOpen }: { error: string | null; onOpen: (key: string) => void }) {
  const [typed, setTyped] = useState('');
  const [empty, setEmpty] = useState(false);
  const open = () => {
    const k = typed.trim();
    if (!k) return setEmpty(true);
    setTyped('');
    setEmpty(false);
    onOpen(k);
  };
  const shown = empty ? 'Type the admin key.' : error;
  return (
    <Screen top={<TopBar />}>
      <Title>Veedu numbers</Title>
      <View style={{ gap: 16 }}>
        <FieldBlock label="Admin key" hint="Kept in this tab only." error={shown} first>
          <Input label="Admin key" value={typed} onChangeText={setTyped} secureTextEntry autoCapitalize="none" autoComplete="off" onSubmitEditing={open} invalid={!!shown} />
        </FieldBlock>
        <Button label="Open dashboard" onPress={open} />
      </View>
    </Screen>
  );
}

/** The page frame: the mock's top line (Veedu, the week, Sign out), scrolling on its own. */
function Shell({ week, onSignOut, children }: { week: string; onSignOut: () => void; children: ReactNode }) {
  const t = useVeedu();
  return (
    <View style={{ flex: 1, backgroundColor: t.color.bg }}>
      <style>{css(t)}</style>
      <div className="vadm">
        <main>
          <div className="top">
            <b>Veedu</b>
            <span>{week}</span>
            <button type="button" className="out" onClick={onSignOut}>
              Sign out
            </button>
          </div>
          {children}
        </main>
      </div>
    </View>
  );
}

function Runs({ runs }: { runs: Run[] }) {
  return <>{runs.map((r, i) => (r.bold ? <b key={i}>{r.text}</b> : <Fragment key={i}>{r.text}</Fragment>))}</>;
}

const ARROW: Record<Dir, ReactNode> = {
  up: <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="#111" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />,
  down: <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="#111" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />,
  same: <path d="M3 8h10" fill="none" stroke="#111" strokeWidth={2} strokeLinecap="round" />,
};
const OK = (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#E2F6F3" />
    <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#085C55" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const BAD = (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#FDECEA" />
    <path d="M12 6.5v7" stroke="#931C17" strokeWidth={2.4} strokeLinecap="round" />
    <circle cx="12" cy="17" r="1.4" fill="#931C17" />
  </svg>
);
const FLAG = (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
    <path d="M12 5v9" stroke="#931C17" strokeWidth={3} strokeLinecap="round" />
    <circle cx="12" cy="19" r="2" fill="#931C17" />
  </svg>
);

function Card({ c, k }: { c: CardView; k: number }) {
  return (
    <div className="card" data-card={c.id}>
      <h3>{c.question}</h3>
      <p className="big">
        <strong>{c.big}</strong>
        <span>{c.unit}</span>
      </p>
      {c.trend ? (
        <p className="trend">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            {ARROW[c.trend.dir]}
          </svg>
          <span>{c.trend.text}</span>
        </p>
      ) : null}
      {c.note ? <p className="note">{c.note}</p> : null}
      {c.chart ? <LineChart chart={c.chart} textScale={k} /> : null}
    </div>
  );
}

function Flow({ f }: { f: FlowView }) {
  return (
    <div className="flow" data-flow={f.id}>
      <h3>
        {f.name}
        {f.flagged ? <span className="chip">{FLAG}Fix this</span> : null}
      </h3>
      <div>
        <p className="res">
          <b>{f.count}</b> {f.rest}
        </p>
        <div className="meter" role="img" aria-label={f.count === 'No one' ? 'No one started' : f.count}>
          <i style={{ width: `${Math.round(f.share * 100)}%` }} />
        </div>
        <p className="last">{f.last}</p>
      </div>
      <p className="where">
        <Runs runs={f.where} />
      </p>
    </div>
  );
}

function Page({ v, onSignOut }: { v: Dashboard; onSignOut: () => void }) {
  const k = useVeedu().textScale;
  // The table is only built when asked for: shut, it takes no room and nothing in it can be reached.
  const [table, setTable] = useState(false);
  return (
    <Shell week={v.week} onSignOut={onSignOut}>
      <section className="answer">
        <div>
          <h1>{v.lead}</h1>
          <p className="facts">
            <Runs runs={v.facts} />
          </p>
          {v.soFar ? <p className="sofar">{v.soFar}</p> : null}
        </div>
        <div className="fix">
          <h2>Fix this</h2>
          {v.fix.length ? (
            <ol>
              {v.fix.map((x) => (
                <li key={x.t}>
                  <b>{x.t}</b>
                  <span>{x.d}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="none">
              {OK}
              Nothing to fix.
            </p>
          )}
        </div>
      </section>

      <h2 className="sec">Is Veedu growing?</h2>
      <div className="cards">
        {v.growth.map((c) => (
          <Card key={c.id} c={c} k={k} />
        ))}
      </div>

      <h2 className="sec">Are families using it?</h2>
      <div className="cards">
        {v.use.map((c) => (
          <Card key={c.id} c={c} k={k} />
        ))}
      </div>

      <h2 className="sec">Can people finish what they start?</h2>
      <div className="flows">
        {v.flows.map((f) => (
          <Flow key={f.id} f={f} />
        ))}
      </div>

      <h2 className="sec">Is anything broken?</h2>
      <ul className="checks">
        {v.checks.map((c) => (
          <li key={c.text}>
            {c.ok ? OK : BAD}
            <div>
              {c.ok ? c.text : <b>{c.text}</b>}
              {c.small ? <small>{c.small}</small> : null}
            </div>
          </li>
        ))}
      </ul>

      <details onToggle={(e) => setTable(e.currentTarget.open)}>
        <summary>See every week&apos;s numbers</summary>
        {table ? (
          <div className="scroll" tabIndex={0} role="region" aria-label="Every week's numbers">
            <table>
              <tbody>
                <tr>
                  <th scope="col">Week of</th>
                  {v.table.head.map((x) => (
                    <th scope="col" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
                {v.table.rows.map((r) => (
                  <tr key={r.name}>
                    <th scope="row">{r.name}</th>
                    {r.cells.map((x, i) => (
                      <td key={i}>{x}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </details>

      <footer>
        <p>{v.updated}</p>
        <p>Counts only. No names and nothing anyone typed. Weeks run Monday to Sunday. Each chart shows the last 12 weeks.</p>
      </footer>
    </Shell>
  );
}

/**
 * The mock's CSS (metrics-dashboard-mock-v2.html), scoped to `.vadm`. Every text size, and every
 * width break, grows with the text size: at 200% the cards stay one to a row until there is room.
 */
function css(t: VeeduTheme): string {
  const k = t.textScale;
  const px = (n: number) => `${Math.round(n * k)}px`;
  const w = (n: number) => `${Math.round(n * k)}px`;
  const f = t.font.faces;
  const c = t.color;
  const face = (x: string) => `"${x}", "Hanken Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  return `
.vadm { flex: 1 1 0; min-height: 0; overflow-y: auto; background: ${c.bg}; color: ${c.ink}; font: 400 ${px(17)}/${px(26)} ${face(f.regular)}; -webkit-text-size-adjust: 100%; }
.vadm * { box-sizing: border-box; }
.vadm b, .vadm strong, .vadm h1, .vadm .fix li::before, .vadm .flow .res b { font-family: ${face(f.bold)}; font-weight: 700; }
.vadm h2, .vadm h3, .vadm .fix li b, .vadm .flow .where b, .vadm .chip, .vadm summary, .vadm th, .vadm button, .vadm .checks b { font-family: ${face(f.semibold)}; font-weight: 600; }
.vadm main { max-width: 1160px; margin: 0 auto; padding: 12px 20px 56px; }
.vadm p { margin: 0; }
.vadm .top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; color: ${c.inkMuted}; font-size: ${px(16)}; line-height: ${px(22)}; }
.vadm .top b { color: ${c.ink}; }
.vadm .top .out { margin-left: auto; }
.vadm button { min-height: 48px; min-width: 48px; padding: 0 16px; border-radius: 12px; border: 2px solid ${c.ink}; background: ${c.bg}; color: ${c.ink}; font-size: ${px(16)}; line-height: ${px(22)}; cursor: pointer; }
.vadm button:hover { background: ${c.surface}; }
.vadm button:focus-visible, .vadm summary:focus-visible, .vadm .scroll:focus-visible { outline: 3px solid #1F5AE0; outline-offset: 2px; }
.vadm .wait, .vadm .failed, .vadm .empty { margin-top: 28px; }
.vadm .failed { display: grid; gap: 16px; justify-items: start; }
.vadm h1.empty { font-size: ${px(24)}; line-height: ${px(32)}; }

.vadm .answer { display: grid; gap: 20px; margin-top: 20px; }
.vadm h1 { font-size: ${px(32)}; line-height: ${px(38)}; letter-spacing: -.6px; margin: 0; overflow-wrap: anywhere; }
.vadm .answer .facts { margin-top: 10px; color: ${c.inkMuted}; }
.vadm .answer .sofar { margin-top: 6px; color: ${c.inkMuted}; font-size: ${px(15)}; line-height: ${px(21)}; }
.vadm .answer .facts b { color: ${c.ink}; font-family: ${face(f.semibold)}; font-weight: 600; }
.vadm .fix { border: 1px solid ${c.hairline}; border-radius: 12px; background: ${c.surface}; padding: 16px 18px; }
.vadm .fix h2 { font-size: ${px(20)}; line-height: ${px(26)}; letter-spacing: -.2px; margin: 0 0 4px; }
.vadm .fix ol { margin: 0; padding: 0; list-style: none; counter-reset: n; }
.vadm .fix li { counter-increment: n; position: relative; padding: 10px 0 10px ${px(34)}; border-top: 1px solid ${c.hairline}; }
.vadm .fix li:first-child { border-top: 0; }
.vadm .fix li::before { content: counter(n); position: absolute; left: 0; top: 11px; width: ${px(24)}; height: ${px(24)}; border-radius: 50%; background: ${c.ink}; color: #fff; font-size: ${px(14)}; line-height: ${px(24)}; text-align: center; }
.vadm .fix li b { display: block; }
.vadm .fix li span { display: block; color: ${c.inkMuted}; font-size: ${px(16)}; line-height: ${px(22)}; }
.vadm .fix .none { display: flex; gap: 8px; align-items: center; }

.vadm h2.sec { font-size: ${px(20)}; line-height: ${px(26)}; letter-spacing: -.2px; margin: 40px 0 12px; }
.vadm .cards { display: grid; gap: 14px; }
.vadm .card { position: relative; display: flex; flex-direction: column; min-width: 0; border: 1px solid ${c.hairline}; border-radius: 12px; padding: 16px 16px 10px; }
.vadm .card h3 { font-size: ${px(16)}; line-height: ${px(22)}; margin: 0; color: ${c.inkMuted}; }
.vadm .big { margin-top: 6px; display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 8px; }
.vadm .big strong { font-size: ${px(44)}; line-height: ${px(48)}; letter-spacing: -1px; }
.vadm .big span { font-size: ${px(17)}; line-height: ${px(24)}; }
.vadm .trend { margin-top: 2px; display: flex; gap: 6px; align-items: center; font-size: ${px(16)}; line-height: ${px(22)}; }
.vadm .trend svg { flex: none; }
.vadm .note { color: ${c.inkMuted}; font-size: ${px(16)}; line-height: ${px(22)}; }
.vadm .chart { position: relative; margin-top: auto; padding-top: 10px; touch-action: pan-y; }
.vadm .chart svg { display: block; width: 100%; height: auto; overflow: visible; }
.vadm .chart text { font-family: ${face(f.regular)}; fill: ${c.inkMuted}; }
.vadm .tip { position: absolute; top: 4px; background: ${c.ink}; color: #fff; border-radius: 8px; padding: 4px 10px; font-size: ${px(14)}; line-height: ${px(20)}; white-space: nowrap; pointer-events: none; }
.vadm .tip b { font-size: ${px(16)}; }

.vadm .flows { border: 1px solid ${c.hairline}; border-radius: 12px; padding: 0 16px; }
.vadm .flow { display: grid; gap: 4px 24px; padding: 16px 0; border-top: 1px solid ${c.hairline}; }
.vadm .flow:first-child { border-top: 0; }
.vadm .flow h3 { font-size: ${px(19)}; line-height: ${px(24)}; letter-spacing: -.1px; margin: 0; display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; }
.vadm .chip { display: inline-flex; align-items: center; gap: 4px; background: #FDECEA; color: ${c.danger}; border-radius: 4px; padding: 1px 8px 1px 6px; font-size: ${px(14)}; line-height: ${px(20)}; font-family: ${face(f.bold)}; font-weight: 700; }
.vadm .flow .res { font-size: ${px(17)}; line-height: ${px(24)}; }
.vadm .flow .res b { font-size: ${px(22)}; line-height: ${px(28)}; }
.vadm .meter { height: 8px; border-radius: 4px; background: #E2F6F3; margin: 6px 0 4px; overflow: hidden; }
.vadm .meter i { display: block; height: 100%; border-radius: 4px; background: #008D80; }
.vadm .flow .last, .vadm .flow .where { color: ${c.inkMuted}; font-size: ${px(16)}; line-height: ${px(22)}; }
.vadm .flow .where b { color: ${c.ink}; }

.vadm .checks { border: 1px solid ${c.hairline}; border-radius: 12px; padding: 4px 16px; margin: 0; list-style: none; }
.vadm .checks li { display: flex; gap: 10px; align-items: flex-start; padding: 12px 0; border-top: 1px solid ${c.hairline}; }
.vadm .checks li:first-child { border-top: 0; }
.vadm .checks svg { flex: none; margin-top: 1px; }
.vadm .checks small { display: block; color: ${c.inkMuted}; font-size: ${px(16)}; line-height: ${px(22)}; }

.vadm details { margin-top: 32px; }
.vadm summary { cursor: pointer; padding: 12px 0; min-height: 48px; }
.vadm .scroll { overflow-x: auto; border: 1px solid ${c.hairline}; border-radius: 12px; }
.vadm table { border-collapse: collapse; font-size: ${px(15)}; line-height: ${px(20)}; font-variant-numeric: tabular-nums; width: 100%; }
.vadm th, .vadm td { padding: 8px 10px; text-align: right; border-top: 1px solid ${c.hairline}; white-space: nowrap; }
.vadm tr:first-child th { border-top: 0; color: ${c.inkMuted}; }
.vadm th:first-child { text-align: left; position: sticky; left: 0; background: ${c.bg}; }
.vadm footer { margin-top: 24px; color: ${c.inkMuted}; font-size: ${px(15)}; line-height: ${px(21)}; display: grid; gap: 4px; }

@media (min-width: ${w(700)}) {
  .vadm .cards { grid-template-columns: 1fr 1fr; }
}
@media (min-width: ${w(1000)}) {
  .vadm main { padding: 20px 32px 64px; }
  .vadm .answer { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: start; margin-top: 28px; }
  .vadm h1 { font-size: ${px(40)}; line-height: ${px(46)}; letter-spacing: -1px; }
  .vadm .cards { grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
  .vadm .flow { grid-template-columns: 250px 270px minmax(0, 1fr); align-items: start; }
  .vadm .flows { padding: 0 20px; }
}
`;
}
