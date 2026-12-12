/**
 * useShopItems Hook
 * Fetches active + sold-out shop items from the Diamond ShopFacet
 */

import { useEffect, useMemo, useState } from 'react';
import { useAccount, useReadContract } from 'wagmi';
import { CONTRACT_ADDRESSES } from '@/config/contracts';
import { SHOP_FACET_ABI } from '@/lib/web3/abi';
import { ZOMBIE_FLOPPY_ID } from '@/config/zombie';
import { getGitHubImageUrl as getBaseGitHubImageUrl, IMAGE_PATHS } from '@/config/images';

export interface ShopItem {
  assetId: number;
  priceZero: bigint;
  priceAdrian: bigint;
  quantityAvailable: number;
  sold: number;
  startTime: number;
  endTime: number;
  active: boolean;
  maxPerWallet: number;
  hasAllowlist: boolean;
  freePerWallet: number;
  freeUsedByUser: number;
  freeRemaining: number;
  isAllowlisted: boolean;
  userPurchases: number;
  effectiveBurnBps: number;
  revenueRecipient: string;
  category: 'trait' | 'floppy' | 'serum';
  name: string;
  description: string;
  imageUrl: string;
  attributes: Array<{ trait_type: string; value: string }>;
  isSoldOut: boolean;
}

// Asset ID ranges for categorization
const FLOPPY_RANGE = { min: 10000, max: 19999 };
const ACHIEVEMENT_RANGE = { min: 20000, max: 29999 };
const SERUM_RANGE = { min: 262144, max: 262147 };

function categorizeItem(assetId: number): 'trait' | 'floppy' | 'serum' {
  if (assetId >= FLOPPY_RANGE.min && assetId <= FLOPPY_RANGE.max) {
    return 'floppy';
  }
  if (assetId >= ACHIEVEMENT_RANGE.min && assetId <= ACHIEVEMENT_RANGE.max) {
    return 'trait'; // achievements display as traits in the shop
  }
  if (assetId >= SERUM_RANGE.min && assetId <= SERUM_RANGE.max) {
    return 'serum';
  }
  return 'trait';
}

// GitHub raw URL for rendered images (primary source for traits)
const GITHUB_IMAGE_BASE = 'https://raw.githubusercontent.com/adriangallery/AdrianLAB/main/rendered-images';

// Achievement image mapping (from achievements.json)
const ACHIEVEMENT_IMAGES: Record<number, string> = {
  20001: 'ch1_complete', 20002: 'ch2_complete', 20003: 'ch3_complete',
  20004: 'ch4_complete', 20005: 'patient_zero', 20006: 'game_complete',
  20010: 'holder_vip_floppy', 20011: 'vip_access', 20012: 'archivist',
  20013: 'alpha_leak', 20014: 'genesis_miner', 20015: 'sector_zero',
  20016: 'medical_records', 20017: 'preserved', 20020: 'signal_boost',
};

// Fallback image URL based on asset type (exported for onError fallback in components)
export function getFallbackImageUrl(assetId: number): string {
  if (assetId >= FLOPPY_RANGE.min && assetId <= FLOPPY_RANGE.max) {
    // Arte original: <id>.gif por defecto (getDefaultImageUrl) y, si falla, <id>.png (10019, 1123).
    // NO /api/render/floppy: da la tarjeta de OpenSea, no el floppy. 17-sep-2026.
    return `https://lab.adrianzero.com/labimages/${assetId}.png`;
  }
  if (ACHIEVEMENT_IMAGES[assetId]) {
    return `https://raw.githubusercontent.com/adriangallery/AdrianLAB/main/public/achievements/${ACHIEVEMENT_IMAGES[assetId]}.png`;
  }
  if (assetId >= 262144 && assetId <= 262147) {
    return getBaseGitHubImageUrl(IMAGE_PATHS.getComponentImage(assetId, 'gif'));
  }
  return getBaseGitHubImageUrl(IMAGE_PATHS.getComponentImage(assetId, 'png'));
}

function getGitHubImageUrl(assetId: number): string | null {
  if (assetId >= FLOPPY_RANGE.min && assetId <= FLOPPY_RANGE.max) return null;
  if (assetId >= ACHIEVEMENT_RANGE.min && assetId <= ACHIEVEMENT_RANGE.max) return null;
  if (assetId >= 262144 && assetId <= 262147) return null;
  return `${GITHUB_IMAGE_BASE}/${assetId}.png`;
}

function getDefaultImageUrl(assetId: number): string {
  if (assetId >= FLOPPY_RANGE.min && assetId <= FLOPPY_RANGE.max) {
    return `https://lab.adrianzero.com/labimages/${assetId}.gif`;
  }
  return getGitHubImageUrl(assetId) ?? getFallbackImageUrl(assetId);
}

// Known item names from AdrianLAB metadata (traits.json, floppy.json, serums.json)
const ITEM_NAMES: Record<number, string> = {
  // Traits (from traits.json)
  1: 'Dark Mode',
  150: 'Eye-Patch-Right',
  559: 'Space-T-Shirt',
  736: 'X-Ray',
  1044: 'MCD-Shake-S',
  1045: 'MCD-Shake-M',
  1046: 'MCD-Shake-L',
  1175: 'ZERO-Green',
  // Floppies (from floppy.json)
  10000: 'OG Floppy',
  10003: 'GLITCH Floppy',
  10004: 'GF Floppy',
  10005: 'GOLDEN Floppy',
  10007: 'NEON PACK',
  10008: 'OPTICAL PACK',
  10009: 'PUNKS Floppy',
  10010: 'Comrades USB',
  10011: 'BORED Adrian',
  10012: 'MUTANT Adrian',
  10013: 'Hello-WEN 25',
  10014: 'Blacklight Floppy',
  10015: 'X-Mas-Floppy',
  10016: 'HNY',
  10017: 'YEAR 1',
  10018: 'OG Reward',
  10019: 'Claw Mac Mini',
  10020: 'PROMPTED',
  10023: 'X-MAS 26 Floppy',
  10021: 'FREE TIER',
  [ZOMBIE_FLOPPY_ID]: 'ZOMBIE',
  // Achievements (ZEROadventure II badges)
  20001: 'Breaking & Entering',
  20002: 'The Receptionist',
  20003: 'Below the Surface',
  20004: 'The Mountain Path',
  20005: 'Patient Zero',
  20006: 'ZEROadventure II Complete',
  20010: 'VIP Floppy Disc',
  20011: 'VIP Access',
  20012: 'Archivist',
  20013: 'Alpha Leak',
  20014: 'Genesis Miner',
  20015: 'Sector Zero',
  20016: 'Medical Records',
  20017: 'Preserved',
  20020: 'Signal Boost',
  // Serums (from serums.json)
  262144: 'AdrianGF',
  262145: 'GOLD Serum',
  262146: 'GOLD Serum',
  262147: 'GOLD Serum',
};

function getItemName(assetId: number): string {
  return ITEM_NAMES[assetId] ?? `Trait #${assetId}`;
}

// Sold-out / inactive item IDs to display with SOLD OUT banner
const SOLD_OUT_IDS: bigint[] = [
  // Original v1 sold-out (migrated as inactive)
  BigInt(150), BigInt(559), BigInt(736),
  BigInt(262145), BigInt(262146), BigInt(262147),
  BigInt(10007), BigInt(10008), BigInt(10004),
  // Deactivated post-migration
  BigInt(10000), BigInt(10005), BigInt(10013), BigInt(10015),
];

type RawShopItemView = {
  assetId: bigint;
  priceZero: bigint;
  priceAdrian: bigint;
  quantityAvailable: bigint;
  sold: bigint;
  startTime: bigint;
  endTime: bigint;
  active: boolean;
  maxPerWallet: bigint;
  hasAllowlist: boolean;
  freePerWallet: bigint;
  freeUsedByUser: bigint;
  freeRemaining: bigint;
  isAllowlisted: boolean;
  userPurchases: bigint;
  effectiveBurnBps: bigint;
  revenueRecipient: string;
};

function parseRawItem(raw: unknown, forceSoldOut: boolean): ShopItem {
  const item = raw as RawShopItemView;
  const assetId = Number(item.assetId);
  const qty = Number(item.quantityAvailable);
  const sold = Number(item.sold);

  return {
    assetId,
    priceZero: item.priceZero,
    priceAdrian: item.priceAdrian,
    quantityAvailable: qty,
    sold,
    startTime: Number(item.startTime),
    endTime: Number(item.endTime),
    active: item.active,
    maxPerWallet: Number(item.maxPerWallet),
    hasAllowlist: item.hasAllowlist,
    freePerWallet: Number(item.freePerWallet),
    freeUsedByUser: Number(item.freeUsedByUser),
    freeRemaining: Number(item.freeRemaining),
    isAllowlisted: item.isAllowlisted,
    userPurchases: Number(item.userPurchases),
    effectiveBurnBps: Number(item.effectiveBurnBps),
    revenueRecipient: item.revenueRecipient,
    category: categorizeItem(assetId),
    name: getItemName(assetId),
    description: '',
    imageUrl: getDefaultImageUrl(assetId),
    attributes: [],
    isSoldOut: forceSoldOut || !item.active || (qty - sold) <= 0,
  };
}

export function useShopItems() {
  const { address } = useAccount();
  const userAddr = (address ?? '0x0000000000000000000000000000000000000000') as `0x${string}`;

  // Fetch active items
  const { data: activeData, isLoading: activeLoading, error: activeError, refetch } = useReadContract({
    address: CONTRACT_ADDRESSES.ZERO_DIAMOND as `0x${string}`,
    abi: SHOP_FACET_ABI,
    functionName: 'getActiveItems',
    args: [BigInt(0), BigInt(100), userAddr],
  });

  // Fetch sold-out items
  const { data: soldOutData, isLoading: soldOutLoading } = useReadContract({
    address: CONTRACT_ADDRESSES.ZERO_DIAMOND as `0x${string}`,
    abi: SHOP_FACET_ABI,
    functionName: 'batchGetShopItems',
    args: [SOLD_OUT_IDS, userAddr],
  });

  const [items, setItems] = useState<ShopItem[]>([]);

  useEffect(() => {
    const processed: ShopItem[] = [];

    // Active items first (filter out achievement badges — those are minted in-game, not sold in shop)
    if (activeData) {
      const [rawItems] = activeData as [readonly unknown[], bigint];
      for (const raw of rawItems) {
        const assetId = Number((raw as RawShopItemView).assetId);
        if (assetId >= ACHIEVEMENT_RANGE.min && assetId <= ACHIEVEMENT_RANGE.max) continue;
        processed.push(parseRawItem(raw, false));
      }
    }

    // Sold-out items at the end
    if (soldOutData) {
      const rawSoldOut = soldOutData as readonly unknown[];
      for (const raw of rawSoldOut) {
        const item = parseRawItem(raw, true);
        // Skip if assetId=0 (item not configured in contract)
        if (item.assetId === 0) continue;
        // Skip if already in active list
        if (processed.some((p) => p.assetId === item.assetId)) continue;
        processed.push(item);
      }
    }

    setItems(processed);
  }, [activeData, soldOutData]);

  const isLoading = activeLoading || soldOutLoading;

  // Group by category
  const traits = items.filter((i) => i.category === 'trait');
  const floppies = items.filter((i) => i.category === 'floppy');
  const serums = items.filter((i) => i.category === 'serum');

  return {
    items,
    traits,
    floppies,
    serums,
    isLoading,
    error: activeError,
    refetch,
  };
}

/**
 * Un solo ítem del ShopFacet (batchGetShopItems con un id). Lo usa el upsell
 * del floppy ZOMBIE en /zombie. `item` = null si el id no está configurado.
 */
export function useShopItem(assetId: number) {
  const { address } = useAccount();
  const userAddr = (address ?? '0x0000000000000000000000000000000000000000') as `0x${string}`;
  const { data, isLoading, refetch } = useReadContract({
    address: CONTRACT_ADDRESSES.ZERO_DIAMOND as `0x${string}`,
    abi: SHOP_FACET_ABI,
    functionName: 'batchGetShopItems',
    args: [[BigInt(assetId)], userAddr],
    query: { retry: false, refetchInterval: 60_000 },
  });
  const item = useMemo(() => {
    const raw = (data as readonly unknown[] | undefined)?.[0];
    if (!raw) return null;
    const parsed = parseRawItem(raw, false);
    return parsed.assetId === 0 ? null : parsed;
  }, [data]);
  return { item, isLoading, refetch };
}
