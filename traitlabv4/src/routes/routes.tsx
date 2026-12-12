/**
 * Application Routes
 * Lazy-loaded routes for code splitting
 * Reorganized: 19 pages → 11 pages + redirects for backward compatibility
 */

import { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import { RootRoute } from './RootRoute';

// ─── Primary Modules (11 pages) ───────────────────────────────────────────────

const ZeroModule = lazy(() =>
  import('@/features/zero/components/ZeroModule').then((m) => ({
    default: m.ZeroModule,
  }))
);

const OnboardingModule = lazy(() =>
  import('@/features/onboarding/components/OnboardingModule').then((m) => ({
    default: m.OnboardingModule,
  }))
);

const MyNFTsModule = lazy(() =>
  import('@/features/mynfts/components/MyNFTsModule').then((m) => ({
    default: m.MyNFTsModule,
  }))
);

const ShopModule = lazy(() =>
  import('@/features/shop/components/ShopModule').then((m) => ({
    default: m.ShopModule,
  }))
);

const BuyModule = lazy(() =>
  import('@/features/buy/components/BuyModule').then((m) => ({
    default: m.BuyModule,
  }))
);

const ZEROmoviesModule = lazy(() =>
  import('@/features/zeromovies/components/ZEROmoviesModule').then((m) => ({
    default: m.ZEROmoviesModule,
  }))
);

const SamuraiDojoModule = lazy(() =>
  import('@/features/samuraidojo/components/SamuraiDojoModule').then((m) => ({
    default: m.SamuraiDojoModule,
  }))
);

const GalleryModule = lazy(() =>
  import('@/features/gallery/components/GalleryModule').then((m) => ({
    default: m.GalleryModule,
  }))
);

const PunksModule = lazy(() =>
  import('@/features/punks/components/PunksModule').then((m) => ({
    default: m.PunksModule,
  }))
);

const ShitdropModule = lazy(() =>
  import('@/features/shitdrop/components/ShitdropModule').then((m) => ({
    default: m.ShitdropModule,
  }))
);

const PacksSection = lazy(() =>
  import('@/features/packs/components/PacksSection').then((m) => ({
    default: m.PacksSection,
  }))
);

const TShitStudioModule = lazy(() =>
  import('@/features/tshit-studio/components/TShitStudioModule').then((m) => ({
    default: m.TShitStudioModule,
  }))
);

const LostModule = lazy(() =>
  import('@/features/lost/components/LostModule').then((m) => ({
    default: m.LostModule,
  }))
);

const WhatIsItModule = lazy(() =>
  import('@/features/whatisit/components/WhatIsItModule').then((m) => ({
    default: m.WhatIsItModule,
  }))
);

const ExplainJBModule = lazy(() =>
  import('@/features/explainjb/components/ExplainJBModule').then((m) => ({
    default: m.ExplainJBModule,
  }))
);

const AnimationsModule = lazy(() =>
  import('@/features/animations/components/AnimationsModule').then((m) => ({
    default: m.AnimationsModule,
  }))
);

const BudokaiChronicleMockup = lazy(() =>
  import('@/features/samuraidojo/components/BudokaiChronicle').then((m) => ({
    default: () => <m.BudokaiChronicle budokaiId={1} />,
  }))
);

const AuctionModule = lazy(() =>
  import('@/features/movieauction/components/AuctionModule').then((m) => ({
    default: m.AuctionModule,
  }))
);

const GumballModule = lazy(() =>
  import('@/features/gumball/components/GumballModule').then((m) => ({
    default: m.GumballModule,
  }))
);

const ZombieModule = lazy(() =>
  import('@/features/zombie/components/ZombieModule').then((m) => ({
    default: m.ZombieModule,
  }))
);

const Xmas26Module = lazy(() =>
  import('@/features/xmas26/components/Xmas26Module').then((m) => ({
    default: m.Xmas26Module,
  }))
);

const UiKitModule = lazy(() =>
  import('@/features/uikit/components/UiKitModule').then((m) => ({
    default: m.UiKitModule,
  }))
);

const TraitLabModule = lazy(() =>
  import('@/features/traitlab/components/TraitLabModule').then((m) => ({
    default: m.TraitLabModule,
  }))
);

const ClaimModule = lazy(() =>
  import('@/features/airdrop/components/ClaimModule').then((m) => ({
    default: m.ClaimModule,
  }))
);

const DropModule = lazy(() =>
  import('@/features/drop/components/DropModule').then((m) => ({
    default: m.DropModule,
  }))
);

const GridModule = lazy(() =>
  import('@/features/grid/components/GridModule').then((m) => ({
    default: m.GridModule,
  }))
);

// ─── Routes ───────────────────────────────────────────────────────────────────

export const routes: RouteObject[] = [
  // Root redirect
  { path: '/', element: <RootRoute /> },

  // ─── 11 Primary Pages ────────────────────────────────────────────────────
  { path: '/zero', element: <ZeroModule /> },
  { path: '/mint', element: <OnboardingModule /> },
  { path: '/mynfts', element: <MyNFTsModule /> },
  { path: '/traitlab', element: <TraitLabModule /> },
  { path: '/shop', element: <ShopModule /> },
  { path: '/tshit', element: <TShitStudioModule /> },
  { path: '/buy', element: <BuyModule /> },
  { path: '/zeromovies', element: <ZEROmoviesModule /> },
  { path: '/auction', element: <AuctionModule /> },
  { path: '/budokai', element: <SamuraiDojoModule /> },
  { path: '/gallery', element: <GalleryModule /> },
  { path: '/punks', element: <PunksModule /> },
  { path: '/shitdrop', element: <ShitdropModule /> },
  { path: '/timeline', element: <LostModule /> },
  { path: '/about', element: <WhatIsItModule /> },
  // AZombie builder + free mint (27-oct-2026). Replaces the old /shooter.
  { path: '/zombie', element: <ZombieModule /> },
  { path: '/xmas26', element: <Xmas26Module /> },
  { path: '/xmas', element: <Navigate to="/xmas26" replace /> },

  // ─── Link-only (not in menu) ─────────────────────────────────────────────
  { path: '/gumball', element: <GumballModule /> },
  // Airdrop Cubist Souls → $ZERO (A4b-2) y landings de drops del ShopFacet
  { path: '/claim', element: <ClaimModule /> },
  { path: '/drop/:assetId', element: <DropModule /> },
  // Generador de grids de ZERO para redes (15-oct-2026)
  { path: '/grid', element: <GridModule /> },
  // Sistema de diseño F3 (D11) — oculta, solo para revisión de Adrián.
  { path: '/ui-kit', element: <UiKitModule /> },
  { path: '/explain-to-jb', element: <ExplainJBModule /> },
  { path: '/animations', element: <AnimationsModule /> },
  { path: '/budokai-replay-mockup', element: <BudokaiChronicleMockup /> },

  // ─── Redirects (backward compatibility) ──────────────────────────────────
  { path: '/dashboard', element: <Navigate to="/zero" replace /> },
  { path: '/adrianzero', element: <Navigate to="/mynfts" replace /> },
  { path: '/traits', element: <Navigate to="/traitlab" replace /> },
  { path: '/packs', element: <PacksSection /> },
  { path: '/serum', element: <Navigate to="/mynfts?tab=serums" replace /> },
  { path: '/custom', element: <Navigate to="/mynfts?tab=customize" replace /> },
  { path: '/lambo', element: <Navigate to="/mynfts?tab=customize" replace /> },
  { path: '/crafting', element: <Navigate to="/mynfts?tab=craft" replace /> },
  { path: '/search', element: <Navigate to="/mynfts" replace /> },
  { path: '/rewards', element: <Navigate to="/punks" replace /> },
  { path: '/ogclaim', element: <Navigate to="/punks?tab=ogclaim" replace /> },
  { path: '/onboarding', element: <Navigate to="/mint" replace /> },
  { path: '/lost', element: <Navigate to="/timeline" replace /> },
  { path: '/whatisit', element: <Navigate to="/about" replace /> },
  { path: '/shooter', element: <Navigate to="/zombie" replace /> },
];
