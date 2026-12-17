/**
 * $ZERO X-MAS 26 (Home Alone) — single place for values that depend on on-chain setup.
 *
 * XMAS26_FLOPPY_ID: ShopFacet asset id of the X-MAS 26 floppy. PROVISIONAL until
 * confirmed on-chain (Contratos/launches/xmas26.json).
 * Sale: 3 free per wallet, then 1,000 $ZERO each, no supply cap.
 * Window: Dec 24 18:00 → Dec 31 18:00 Spain time (CET, UTC+1) = noon New York.
 * The on-chain startTime/endTime win over these constants once the item exists.
 */
export const XMAS26_FLOPPY_ID = 10023;

export const XMAS26_START = Date.UTC(2026, 11, 24, 17, 0, 0) / 1000;
export const XMAS26_END = Date.UTC(2026, 11, 31, 17, 0, 0) / 1000;

export const XMAS26_FREE_PER_WALLET = 3;
export const XMAS26_PRICE_ZERO = 1000;

export const HALFXTIGER_URL = 'https://x.com/HalfxTiger';

export interface OneOfOne {
  /** null = Tiger is still cooking it: shown as a «???» card. */
  name: string | null;
  image: string | null;
  caption: string;
  /** true = still in the raffle, shown as a «???» card until revealed (Adrián, 17-dic; like ZEROmovies mysteries). */
  hidden?: boolean;
}

/** Home Alone 1:1 ZEROs by HalfxTiger (final, 17-dic), raffled among minters. Order = prize order (winner 1 gets the first). */
export const ONE_OF_ONES: OneOfOne[] = [
  { name: 'KEVIN', image: '/xmas26/oneofone-kevin.gif', caption: 'Aftershave. Hands on cheeks. Full scream.', hidden: true },
  { name: 'MARV', image: '/xmas26/oneofone-marv.gif', caption: 'Took an iron to the face. Came back for more.' },
  { name: 'HARRY', image: '/xmas26/oneofone-harry.gif', caption: 'Hat on fire. Gold tooth intact.' },
  { name: 'MOM', image: '/xmas26/oneofone-mom.gif', caption: 'Halfway to Paris. Just counted the kids.', hidden: true },
  { name: 'THE FURNACE', image: '/xmas26/oneofone-zero.gif', caption: 'Something lives in the basement. It is ZERO.', hidden: true },
];

/** Captions for the «???» cards, in order of appearance. */
export const MYSTERY_CAPTIONS = ['Someone is in the house…', 'Tiger is still cooking this one.', 'Not revealed yet.'];

export interface Xmas26Trait {
  id: number | null;
  name: string;
  note: string;
}

/** What can drop from the floppy. X-MAS 25 throwbacks are live traits; the rest land when Tiger ships them. */
export const XMAS26_TRAITS: Xmas26Trait[] = [
  { id: 1126, name: 'Filthy X-Mas Hair', note: 'X-MAS 25 throwback' },
  { id: 1148, name: 'Santa Hat', note: 'X-MAS 25 throwback' },
  { id: 1162, name: 'Ugly Sweater', note: 'X-MAS 25 throwback' },
  { id: 1135, name: 'Festive Snot', note: 'X-MAS 25 throwback' },
  { id: null, name: '???', note: 'New by HalfxTiger' },
  { id: null, name: '???', note: 'New by HalfxTiger' },
  { id: null, name: '???', note: 'New by HalfxTiger' },
  { id: null, name: '???', note: 'New by HalfxTiger' },
];

export const traitImage = (id: number) => `https://lab.adrianzero.com/labimages/${id}.svg`;
