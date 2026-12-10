import { useEffect, useRef, useState } from 'react';
import { BagSheet, SleepSheet } from './components/BagAndSleepSheets';
import { MarketSheet } from './components/MarketSheet';
import { NpcDialogSheet } from './components/NpcDialogSheet';
import {
  BagGlyph,
  CoinGlyph,
  CropSprite,
  FarmGlyph,
  HoeGlyph,
  PhaseGlyph,
  SoundGlyph,
  StallGlyph,
  StoneGlyph,
  VillageGlyph,
  WoodGlyph,
} from './components/PixelIcons';
import { createEmptyInventory, createEmptySeeds, CROPS } from './game/catalog';
import { HomesteadEngine } from './game/engine';
import type { HudSnapshot } from './game/types';

// Instantané initial affiché avant la fin du préchargement des sprites
const INITIAL_HUD: HudSnapshot = {
  ready: false,
  zone: 'homestead',
  zoneTitle: 'Homestead',
  day: 1,
  phaseLabel: 'Morning',
  coins: 40,
  wood: 0,
  stone: 0,
  selectedSeed: 'turnip',
  seeds: createEmptySeeds(),
  inventory: createEmptyInventory(),
  bagCount: 0,
  sellableValue: 0,
  mode: 'auto',
  zoom: 2,
  muted: false,
  activeSheet: null,
  activeNpc: null,
  unmetTodayCount: 7,
  upgrades: [],
  hint: null,
  totalHarvested: 0,
  sleepTransition: 0,
};

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<HomesteadEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new HomesteadEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // N'affiche que les graines possédées ainsi que la graine sélectionnée pour garder la barre aérée
  const visibleSeeds = CROPS.filter(
    (crop) => hud.seeds[crop.id] > 0 || crop.id === hud.selectedSeed,
  );
  const inVillage = hud.zone === 'village';

  return (
    <div className="viewport-frame">
      <main className="game-stage" aria-label="Cloverpatch homestead">
        <canvas ref={canvasRef} className="world-canvas" />

        {!hud.ready ? (
          <div className="loading-veil" aria-live="polite">
            <span className="loading-wordmark">Cloverpatch</span>
            <span className="loading-sub">Sweeping the porch…</span>
          </div>
        ) : null}

        <header className="hud-top">
          <button
            type="button"
            className="hud-pill day-pill"
            onClick={() => engineRef.current?.openSheet('sleep')}
            aria-label={`Day ${hud.day}, ${hud.phaseLabel}. Rest until dawn`}
          >
            <PhaseGlyph phase={hud.phaseLabel} />
            <span className="day-pill-text">
              <strong>Day {hud.day}</strong>
              <small>{hud.zoneTitle} · {hud.phaseLabel}</small>
            </span>
          </button>

          <div className="hud-top-right">
            <div className="hud-pill resource-pill" aria-label={`${hud.coins} coins`}>
              <span className="res-item">
                <CoinGlyph size={15} />
                <span className="num">{hud.coins}</span>
              </span>
              {hud.wood > 0 ? (
                <span className="res-item" aria-label={`${hud.wood} wood`}>
                  <WoodGlyph size={14} />
                  <span className="num">{hud.wood}</span>
                </span>
              ) : null}
              {hud.stone > 0 ? (
                <span className="res-item" aria-label={`${hud.stone} stone`}>
                  <StoneGlyph size={14} />
                  <span className="num">{hud.stone}</span>
                </span>
              ) : null}
            </div>

            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => engineRef.current?.toggleZoom()}
              aria-label={hud.zoom === 2 ? 'Zoom in close' : 'Zoom out to overview'}
            >
              <span className="zoom-label">{hud.zoom}×</span>
            </button>

            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => engineRef.current?.toggleMute()}
              aria-label={hud.muted ? 'Unmute sounds' : 'Mute sounds'}
              aria-pressed={hud.muted}
            >
              <SoundGlyph muted={hud.muted} />
            </button>
          </div>
        </header>

        <div className="hud-bottom">
          <p
            className={`hint-toast ${hud.hint ? 'is-visible' : ''}`}
            aria-live="polite"
            aria-atomic="true"
          >
            {hud.hint ?? ''}
          </p>

          <nav className="dock-bar" aria-label="Homestead controls">
            {inVillage ? (
              <>
                <button
                  type="button"
                  className="dock-btn dock-travel-btn"
                  onClick={() => engineRef.current?.travelTo('homestead')}
                  aria-label="Return to homestead farm"
                >
                  <FarmGlyph />
                  <span className="dock-caption">Farm</span>
                </button>

                <div className="dock-divider" aria-hidden="true" />

                <div className="village-status-chip">
                  <strong>Cloverbrook</strong>
                  <small className="num">
                    {hud.unmetTodayCount > 0
                      ? `${hud.unmetTodayCount} to greet`
                      : 'All neighbors greeted'}
                  </small>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`dock-btn ${hud.mode === 'till' ? 'is-selected' : ''}`}
                  onClick={() => engineRef.current?.toggleMode()}
                  aria-label={hud.mode === 'till' ? 'Exit till grass mode' : 'Till new grass tiles'}
                  aria-pressed={hud.mode === 'till'}
                >
                  <HoeGlyph />
                  <span className="dock-caption">{hud.mode === 'till' ? 'Till' : 'Auto'}</span>
                </button>

                <div className="dock-divider" aria-hidden="true" />

                <div className="seed-strip" role="group" aria-label="Seed pouch">
                  {visibleSeeds.map((crop) => {
                    const count = hud.seeds[crop.id];
                    const active = hud.mode === 'auto' && hud.selectedSeed === crop.id;
                    return (
                      <button
                        key={crop.id}
                        type="button"
                        className={`seed-slot ${active ? 'is-selected' : ''} ${count === 0 ? 'is-empty' : ''}`}
                        onClick={() => engineRef.current?.selectSeed(crop.id)}
                        aria-label={`${crop.name} seeds, ${count} left`}
                        aria-pressed={active}
                      >
                        <CropSprite cropId={crop.id} size={28} />
                        <span className="slot-badge num">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="dock-divider" aria-hidden="true" />

            {!inVillage ? (
              <button
                type="button"
                className="dock-btn dock-travel-btn"
                onClick={() => engineRef.current?.travelTo('village')}
                aria-label={`Travel to Cloverbrook village, ${hud.unmetTodayCount} neighbors to greet`}
              >
                <VillageGlyph />
                <span className="dock-caption">Town</span>
                {hud.unmetTodayCount > 0 ? <span className="dock-dot is-sage" aria-hidden="true" /> : null}
              </button>
            ) : null}

            <button
              type="button"
              className="dock-btn"
              onClick={() => engineRef.current?.openSheet('bag')}
              aria-label={`Open satchel, ${hud.bagCount} items`}
            >
              <BagGlyph />
              <span className="dock-caption">Bag</span>
              {hud.bagCount > 0 ? <span className="dock-badge num">{hud.bagCount}</span> : null}
            </button>

            <button
              type="button"
              className="dock-btn dock-stall-btn"
              onClick={() => engineRef.current?.openSheet('market')}
              aria-label="Open market stall"
            >
              <StallGlyph />
              <span className="dock-caption">Stall</span>
              {hud.sellableValue > 0 ? <span className="dock-dot" aria-hidden="true" /> : null}
            </button>
          </nav>
        </div>

        <MarketSheet
          open={hud.activeSheet === 'market'}
          hud={hud}
          onClose={() => engineRef.current?.openSheet(null)}
          onBuySeed={(cropId, qty) => engineRef.current?.buySeed(cropId, qty)}
          onSellItem={(itemId, qty) => engineRef.current?.sellItem(itemId, qty)}
          onSellAll={() => engineRef.current?.sellAllHarvest()}
          onBuyUpgrade={(id) => engineRef.current?.buyUpgrade(id)}
        />

        <BagSheet
          open={hud.activeSheet === 'bag'}
          hud={hud}
          onClose={() => engineRef.current?.openSheet(null)}
          onOpenMarket={() => engineRef.current?.openSheet('market')}
          onReset={() => engineRef.current?.resetHomestead()}
        />

        <SleepSheet
          open={hud.activeSheet === 'sleep'}
          day={hud.day}
          phaseLabel={hud.phaseLabel}
          onClose={() => engineRef.current?.openSheet(null)}
          onRest={() => engineRef.current?.restUntilDawn()}
        />

        <NpcDialogSheet
          open={hud.activeSheet === 'npc'}
          npc={hud.activeNpc}
          hud={hud}
          onClose={() => engineRef.current?.openSheet(null)}
          onMoreChat={() => engineRef.current?.cycleNpcDialogue()}
          onGift={(itemId) => engineRef.current?.giftActiveNpc(itemId)}
          onOpenMarket={() => engineRef.current?.openSheet('market')}
        />
      </main>
    </div>
  );
}
