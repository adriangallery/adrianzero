/**
 * Formato de cantidades de token para la Shop (D11/maqueta Shop.dc.html):
 * «36 349 ZERO» — miles con espacio fino, sin decimales salvo cantidades
 * pequeñas. Nunca lanza.
 */
import { formatUnits } from 'viem';

// uint128 max — ShopFacet devuelve esto cuando el precio no está configurado
export const UINT128_MAX = BigInt('340282366920938463463374607431768211455');

export function isPriceConfigured(price: bigint | undefined | null): price is bigint {
  return typeof price === 'bigint' && price > 0n && price < UINT128_MAX;
}

const THIN_SPACE = ' ';

/** 36349.12 → "36 349"; 12.5 → "12.5"; 0.004 → "0.004" */
export function formatTokenAmount(amount: bigint, decimals = 18): string {
  const asNumber = Number(formatUnits(amount, decimals));
  if (!Number.isFinite(asNumber)) return '—';
  const abs = Math.abs(asNumber);
  let fixed: string;
  if (abs >= 100) fixed = Math.round(asNumber).toString();
  else if (abs >= 1) fixed = asNumber.toFixed(1).replace(/\.0$/, '');
  else fixed = asNumber.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  const [int, dec] = fixed.split('.');
  const sign = int.startsWith('-') ? '-' : '';
  const digits = sign ? int.slice(1) : int;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);
  return `${sign}${grouped}${dec ? `.${dec}` : ''}`;
}

export function formatPrice(price: bigint | undefined | null): string {
  return isPriceConfigured(price) ? formatTokenAmount(price) : '—';
}

/** Ventana de venta del ShopFacet: antes de startTime o después de endTime la compra revierte. */
export type SaleWindow = 'upcoming' | 'open' | 'ended';
export function saleWindow(item: { startTime: number; endTime: number }, nowSec = Math.floor(Date.now() / 1000)): SaleWindow {
  if (item.startTime > 0 && nowSec < item.startTime) return 'upcoming';
  if (item.endTime > 0 && nowSec >= item.endTime) return 'ended';
  return 'open';
}
export function opensLabel(item: { startTime: number }): string {
  const d = new Date(item.startTime * 1000);
  return `Opens ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}
/** Supply «sin tope» (createAsset con 1e6 o más) → no enseñar «1000000 of 1000000 left». */
export const UNLIMITED_SUPPLY = 1_000_000;
