import { useState } from 'react';
import { CROPS, ITEMS, UPGRADES } from '../game/catalog';
import type { CropId, HudSnapshot, ItemId, UpgradeId } from '../game/types';
import { BottomSheet } from './BottomSheet';
import { CoinGlyph, CropSprite, ItemIcon, StoneGlyph, UpgradeSprite, WoodGlyph } from './PixelIcons';

type MarketTab = 'seeds' | 'sell' | 'build';

interface MarketSheetProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onBuySeed: (cropId: CropId, qty: number) => void;
  onSellItem: (itemId: ItemId, qty: number) => void;
  onSellAll: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
}

/** Étal coopératif partagé entre Mara (ferme) et Bram (village). */
export function MarketSheet({
  open,
  hud,
  onClose,
  onBuySeed,
  onSellItem,
  onSellAll,
  onBuyUpgrade,
}: MarketSheetProps) {
  const [tab, setTab] = useState<MarketTab>('seeds');
  const ownedItems = ITEMS.filter((item) => hud.inventory[item.id] > 0);
  const title = hud.zone === 'village' ? 'Cloverbrook Co-op' : "Mara's Stall";

  return (
    <BottomSheet
      open={open}
      title={title}
      subtitle="Fresh seeds, fair harvest prices, and timber help."
      onClose={onClose}
      headerRight={
        <span className="sheet-coin-chip">
          <CoinGlyph size={15} />
          <span>{hud.coins}</span>
        </span>
      }
    >
      <div className="segmented-tabs" role="tablist" aria-label="Market sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'seeds'}
          className={`seg-tab ${tab === 'seeds' ? 'is-active' : ''}`}
          onClick={() => setTab('seeds')}
        >
          Seeds
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sell'}
          className={`seg-tab ${tab === 'sell' ? 'is-active' : ''}`}
          onClick={() => setTab('sell')}
        >
          Sell
          {hud.sellableValue > 0 ? <span className="tab-pill">+{hud.sellableValue}</span> : null}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'build'}
          className={`seg-tab ${tab === 'build' ? 'is-active' : ''}`}
          onClick={() => setTab('build')}
        >
          Homestead
        </button>
      </div>

      {tab === 'seeds' ? (
        <ul className="card-list">
          {CROPS.map((crop) => {
            const count = hud.seeds[crop.id];
            const canOne = hud.coins >= crop.seedPrice;
            const canFive = hud.coins >= crop.seedPrice * 5;
            return (
              <li key={crop.id} className="row-card">
                <div className="row-icon-well">
                  <CropSprite cropId={crop.id} size={32} />
                </div>
                <div className="row-copy">
                  <div className="row-name">
                    {crop.name}
                    {count > 0 ? <span className="row-owned">in pouch: {count}</span> : null}
                  </div>
                  <div className="row-meta">
                    Sells {crop.sellPrice}g · {crop.growSeconds}s
                  </div>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn-warm"
                    disabled={!canOne}
                    onClick={() => onBuySeed(crop.id, 1)}
                  >
                    <CoinGlyph size={12} />
                    {crop.seedPrice}
                  </button>
                  <button
                    type="button"
                    className="btn-subtle"
                    disabled={!canFive}
                    onClick={() => onBuySeed(crop.id, 5)}
                    aria-label={`Buy 5 ${crop.name} seeds for ${crop.seedPrice * 5} coins`}
                  >
                    ×5
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {tab === 'sell' ? (
        <div className="sell-panel">
          {hud.sellableValue > 0 ? (
            <button type="button" className="btn-primary-wide" onClick={onSellAll}>
              <span>Sell crops &amp; farm goods</span>
              <span className="btn-coin-tag">
                <CoinGlyph size={14} />+{hud.sellableValue}
              </span>
            </button>
          ) : null}

          {ownedItems.length === 0 ? (
            <p className="empty-note">
              Your basket is empty right now. Harvest ripe crops, pet Pip or Buttercup, or gather wild caps to sell.
            </p>
          ) : (
            <ul className="card-list">
              {ownedItems.map((item) => {
                const qty = hud.inventory[item.id];
                const isMaterial = item.id === 'wood' || item.id === 'stone';
                return (
                  <li key={item.id} className="row-card">
                    <div className="row-icon-well">
                      <ItemIcon itemId={item.id} size={28} />
                    </div>
                    <div className="row-copy">
                      <div className="row-name">
                        {item.name}
                        <span className="row-owned">×{qty}</span>
                      </div>
                      <div className="row-meta">
                        {item.sellPrice}g each{isMaterial ? ' · used for building' : ''}
                      </div>
                    </div>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn-subtle"
                        onClick={() => onSellItem(item.id, 1)}
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        className="btn-warm"
                        onClick={() => onSellItem(item.id, qty)}
                      >
                        +{qty * item.sellPrice}g
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {tab === 'build' ? (
        <ul className="card-list">
          {UPGRADES.map((up) => {
            const owned = hud.upgrades.includes(up.id);
            const okCoins = hud.coins >= up.coins;
            const okWood = hud.wood >= up.wood;
            const okStone = hud.stone >= up.stone;
            const canBuy = !owned && okCoins && okWood && okStone;
            return (
              <li key={up.id} className={`row-card upgrade-card ${owned ? 'is-owned' : ''}`}>
                <div className="row-icon-well upgrade-icon-well">
                  <UpgradeSprite kind={up.previewKind} />
                </div>
                <div className="row-copy">
                  <div className="row-name">{up.name}</div>
                  <p className="row-desc">{up.description}</p>
                  {!owned ? (
                    <div className="cost-strip">
                      <span className={`cost-chip ${okCoins ? 'is-met' : ''}`}>
                        <CoinGlyph size={12} />
                        {up.coins}
                      </span>
                      {up.wood > 0 ? (
                        <span className={`cost-chip ${okWood ? 'is-met' : ''}`}>
                          <WoodGlyph size={12} />
                          {hud.wood}/{up.wood}
                        </span>
                      ) : null}
                      {up.stone > 0 ? (
                        <span className={`cost-chip ${okStone ? 'is-met' : ''}`}>
                          <StoneGlyph size={12} />
                          {hud.stone}/{up.stone}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="row-actions">
                  {owned ? (
                    <span className="done-badge">Home</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-sage"
                      disabled={!canBuy}
                      onClick={() => onBuyUpgrade(up.id)}
                    >
                      {up.previewKind === 'barn' ? 'Build' : 'Adopt'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </BottomSheet>
  );
}
