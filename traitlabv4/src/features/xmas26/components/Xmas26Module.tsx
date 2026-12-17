/**
 * $ZERO X-MAS 26 — /xmas26 (Home Alone edition, art by HalfxTiger).
 *
 * Landing + mint of the X-MAS 26 floppy: 3 free per wallet, then 1,000 $ZERO
 * each, Dec 24 18:00 → Dec 31 18:00 (Spain). Minters enter the raffle of the
 * Home Alone 1:1 ZEROs: 1 ticket per paid floppy + 1 if the wallet used its
 * free ones. The purchase is the shop's PurchaseSheet (approve $ZERO +
 * purchaseItems, already used on mobile in /shop and /zombie), untouched.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import {
  HALFXTIGER_URL,
  ONE_OF_ONES,
  MYSTERY_CAPTIONS,
  XMAS26_END,
  XMAS26_FLOPPY_ID,
  XMAS26_FREE_PER_WALLET,
  XMAS26_PRICE_ZERO,
  XMAS26_START,
  XMAS26_TRAITS,
  XMAS26_TRAITS_SHOWN,
  traitImage,
} from '@/config/xmas26';
import { useShopItem } from '@/features/shop/hooks/useShopItems';
import { PurchaseSheet } from '@/features/shop/components/PurchaseSheet';
import { isPriceConfigured } from '@/features/shop/lib/format';
import { PixelSnow } from './PixelSnow';
import './xmas26.css';

const OG_IMAGE = 'https://adrianzero.com/xmas26/og.png';

type Phase = 'soon' | 'live' | 'closed';

function useNow(): number {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function usePageMeta() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = '$ZERO X-MAS 26 — Home Alone floppy';
    const set: Array<[string, string]> = [
      ['meta[name="description"]', 'ZERO got left home alone. Mint the X-MAS 26 floppy (3 free) and win a Home Alone 1:1 by HalfxTiger.'],
      ['meta[property="og:title"]', '$ZERO X-MAS 26 — Home Alone floppy'],
      ['meta[property="og:description"]', '3 free per wallet. Dec 24 → Dec 31. 1:1 ZEROs raffled among minters. Art by @HalfxTiger.'],
      ['meta[property="og:url"]', 'https://adrianzero.com/xmas26'],
      ['meta[property="og:image"]', OG_IMAGE],
      ['meta[name="twitter:image"]', OG_IMAGE],
    ];
    const prev = set.map(([sel]) => document.querySelector(sel)?.getAttribute('content') ?? null);
    set.forEach(([sel, val]) => document.querySelector(sel)?.setAttribute('content', val));
    return () => {
      document.title = prevTitle;
      set.forEach(([sel], i) => {
        const p = prev[i];
        if (p !== null) document.querySelector(sel)?.setAttribute('content', p);
      });
    };
  }, []);
}

function split(secs: number) {
  const s = Math.max(0, secs);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

function Clock({ secs }: { secs: number }) {
  const t = split(secs);
  const cells: Array<[string, string]> = [
    [String(t.d), 'DAYS'],
    [pad(t.h), 'HRS'],
    [pad(t.m), 'MIN'],
    [pad(t.s), 'SEC'],
  ];
  return (
    <div className="x26-clock" role="timer" aria-live="off">
      {cells.map(([v, l]) => (
        <div key={l} className="x26-clock-cell">
          <span className="x26-clock-num">{v}</span>
          <span className="x26-clock-lbl">{l}</span>
        </div>
      ))}
    </div>
  );
}

const fmtDate = (ts: number) =>
  new Date(ts * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

const MINT_LENGTH_DAYS = 7;

export function Xmas26Module() {
  usePageMeta();
  const now = useNow();
  const { isConnected } = useAccount();
  const { openConnectModal } = useConnectModal();
  const { item, refetch } = useShopItem(XMAS26_FLOPPY_ID);
  const [open, setOpen] = useState(false);

  // on-chain window wins once the item exists
  const start = item && item.startTime > 0 ? item.startTime : XMAS26_START;
  const end = item && item.endTime > 0 ? item.endTime : XMAS26_END;
  const phase: Phase = now < start ? 'soon' : now < end ? 'live' : 'closed';
  const saleReady = !!item && item.active && !item.isSoldOut && isPriceConfigured(item.priceZero);

  const mine = useMemo(() => {
    if (!item) return { minted: 0, freeUsed: 0, freeLeft: XMAS26_FREE_PER_WALLET, tickets: 0 };
    const freeUsed = item.freeUsedByUser;
    const paid = Math.max(0, item.userPurchases - freeUsed);
    return { minted: item.userPurchases, freeUsed, freeLeft: item.freeRemaining, tickets: paid + (freeUsed > 0 ? 1 : 0) };
  }, [item]);

  const mintPct = phase === 'live' ? Math.min(100, ((now - start) / (end - start)) * 100) : phase === 'closed' ? 100 : 0;

  let cta: { label: string; onClick?: () => void; disabled: boolean };
  if (phase === 'closed') cta = { label: 'Mint closed', disabled: true };
  else if (phase === 'soon') cta = { label: `Opens ${fmtDate(start)}`, disabled: true };
  else if (!isConnected) cta = { label: 'Connect wallet', onClick: () => openConnectModal?.(), disabled: false };
  else if (!saleReady) cta = { label: 'Warming up the oven…', disabled: true };
  else if (mine.freeLeft > 0) cta = { label: `Claim ${mine.freeLeft} free`, onClick: () => setOpen(true), disabled: false };
  else cta = { label: `Mint · ${XMAS26_PRICE_ZERO.toLocaleString('en-US')} $ZERO`, onClick: () => setOpen(true), disabled: false };

  return (
    <div className="x26-root">
      <PixelSnow />
      <div className="x26-lights" aria-hidden="true" />

      {/* ---------- hero ---------- */}
      <header className="x26-hero">
        <p className="x26-kicker">$ZERO presents</p>
        {/* each glyph is a snow ledge: PixelSnow piles flakes on top of it */}
        <h1 className="x26-title" aria-label="X-MAS 26">
          <span aria-hidden="true">
            <span data-snow-ledge>X<i className="x26-snow-base" /></span>-<span data-snow-ledge>M<i className="x26-snow-base" /></span>
            <span data-snow-ledge>A<i className="x26-snow-base" /></span>
            <span data-snow-ledge>S<i className="x26-snow-base" /></span>{' '}
            <span className="x26-title-26">
              <span data-snow-ledge data-snow-tilt="-4">2<i className="x26-snow-base" /></span>
              <span data-snow-ledge data-snow-tilt="-4">6<i className="x26-snow-base" /></span>
            </span>
          </span>
        </h1>
        <p className="x26-sub">HOME ALONE EDITION</p>
        <p className="x26-lede">
          We all left ZERO home alone for a while. He&apos;s fine. He set some traps. Don&apos;t knock.
        </p>
      </header>

      <main className="x26-main">
        <section className="x26-stage" aria-label="The X-MAS 26 floppy">
          <div className="x26-floppy-frame">
            <img
              src="/xmas26/floppy.gif"
              alt="The X-MAS 26 floppy: the McCallister-style house in the snow, X-MAS 26 in giant red letters"
              className="x26-pixel x26-floppy"
              width={540}
              height={540}
            />
          </div>

          <div className="x26-panel x26-mint">
            {phase === 'soon' && (
              <>
                <h2 className="x26-h2">Mint opens in</h2>
                <Clock secs={start - now} />
                <p className="x26-small">
                  {fmtDate(start)} · runs {MINT_LENGTH_DAYS} days, until {fmtDate(end)}
                </p>
              </>
            )}
            {phase === 'live' && (
              <>
                <h2 className="x26-h2 x26-blink">Mint is LIVE · closes in</h2>
                <Clock secs={end - now} />
                <div className="x26-bar" aria-label={`${Math.round(mintPct)}% of the mint window gone`}>
                  <span style={{ width: `${mintPct}%` }} />
                </div>
                <p className="x26-small">Closes {fmtDate(end)}</p>
              </>
            )}
            {phase === 'closed' && (
              <>
                <h2 className="x26-h2">Mint closed</h2>
                <p className="x26-p">The Wet Bandits have been caught. Raffle of the 1:1s on Jan 1 — winners get them straight to their wallet.</p>
              </>
            )}

            <ul className="x26-price">
              <li><b>3 FREE</b> per wallet</li>
              <li>then <b>{XMAS26_PRICE_ZERO.toLocaleString('en-US')} $ZERO</b> each</li>
              <li>no cap · mint as many as you want</li>
            </ul>

            <button type="button" className="x26-btn" disabled={cta.disabled} onClick={cta.onClick}>
              {cta.label}
            </button>

            {isConnected && item && (mine.minted > 0 || phase !== 'soon') && (
              <dl className="x26-mine">
                <div><dt>Your floppies</dt><dd>{mine.minted}</dd></div>
                <div><dt>Free left</dt><dd>{mine.freeLeft}</dd></div>
                <div><dt>Raffle tickets</dt><dd className="x26-gold">{mine.tickets}</dd></div>
              </dl>
            )}
            {mine.minted > 0 && (
              <Link to="/packs" className="x26-link">Open your floppies in TraitLab →</Link>
            )}
          </div>
        </section>

        {/* ---------- art by ---------- */}
        <section className="x26-artby" aria-label="Artist">
          <p className="x26-artby-pre">ALL THE ART IS BY</p>
          <a href={HALFXTIGER_URL} target="_blank" rel="noreferrer" className="x26-artby-name">
            @HalfxTiger
          </a>
          <p className="x26-artby-post">
            The guy never stops. We love him for it. <span aria-hidden="true">♥</span>
          </p>
        </section>

        {/* ---------- 1:1 showcase ---------- */}
        <section aria-labelledby="x26-11">
          <h2 id="x26-11" className="x26-h2 x26-center">The 1:1 ZEROs · raffled among minters</h2>
          <p className="x26-p x26-center">Five Home Alone 1:1s, on the ZERO contract. Five winners, one each.</p>
          <div className="x26-shelf">
            {ONE_OF_ONES.map((o, k) => (o.hidden ? { name: null, image: null, caption: MYSTERY_CAPTIONS[ONE_OF_ONES.slice(0, k).filter((x) => x.hidden).length % MYSTERY_CAPTIONS.length] } : o)).map((o, i) => (
              <figure key={i} className={`x26-card ${o.image ? '' : 'x26-card-mystery'}`}>
                <div className="x26-card-art">
                  {o.image ? (
                    <img src={o.image} alt={`${o.name} — 1 of 1 by HalfxTiger`} className="x26-pixel" loading="lazy" width={500} height={500} />
                  ) : (
                    <span className="x26-qq" aria-label="Not revealed yet">???</span>
                  )}
                  <span className="x26-tag">1 OF 1</span>
                </div>
                <figcaption>
                  <b>{o.name ?? 'WANTED'}</b>
                  <span>{o.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ---------- raffle rules ---------- */}
        <section className="x26-panel x26-rules" aria-labelledby="x26-rules">
          <h2 id="x26-rules" className="x26-h2">How the raffle works</h2>
          <ol>
            <li><b>1 ticket</b> for every floppy you pay for.</li>
            <li>Used your free ones? <b>+1 ticket</b> (free floppies don&apos;t count one by one — no farming with 40 wallets, we see you).</li>
            <li>Snapshot when the mint closes. Winners drawn on Jan 1 with a future Base block hash anyone can check.</li>
            <li>One 1:1 max per wallet. Winners get it minted straight to their wallet.</li>
          </ol>
        </section>

        {/* ---------- traits ---------- */}
        <section aria-labelledby="x26-traits">
          <h2 id="x26-traits" className="x26-h2 x26-center">What&apos;s in the floppy</h2>
          <p className="x26-p x26-center">15 new Home Alone traits by Tiger + 4 X-MAS 25 classics back from the attic. 3 random traits in every floppy.</p>
          <div className="x26-traits">
            {XMAS26_TRAITS.filter((t) => t.id !== null && XMAS26_TRAITS_SHOWN.includes(t.id)).map((t, i) => (
              <div key={i} className={`x26-trait ${t.id ? '' : 'x26-card-mystery'}`}>
                {t.id ? (
                  <img src={traitImage(t.id)} alt={t.name} className="x26-pixel" loading="lazy" width={120} height={120} />
                ) : (
                  <span className="x26-qq x26-qq-sm" aria-label="Not revealed yet">?</span>
                )}
                <b>{t.name}</b>
                <span>{t.note}</span>
              </div>
            ))}
          </div>
        </section>

        <footer className="x26-foot">
          <p className="x26-quote">&ldquo;Keep the change, ya filthy animal.&rdquo;</p>
          <p className="x26-small">BE REAL | BE $ADRIAN</p>
        </footer>
      </main>

      <PurchaseSheet item={item} open={open} onOpenChange={setOpen} onPurchased={() => refetch()} initialQty={Math.max(1, mine.freeLeft)} preferFree />
    </div>
  );
}
