import { useState } from 'react';
import { ITEMS } from '../game/catalog';
import type { HudSnapshot } from '../game/types';
import { BottomSheet } from './BottomSheet';
import { CoinGlyph, ItemIcon } from './PixelIcons';

interface BagSheetProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onOpenMarket: () => void;
  onReset: () => void;
}

/** Inventaire de la besace avec confirmation en deux étapes sans déplacement de bouton. */
export function BagSheet({ open, hud, onClose, onOpenMarket, onReset }: BagSheetProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const owned = ITEMS.filter((item) => hud.inventory[item.id] > 0);

  return (
    <BottomSheet
      open={open}
      title="Satchel"
      subtitle={`Day ${hud.day} · ${hud.totalHarvested} harvested so far`}
      onClose={() => {
        setConfirmingReset(false);
        onClose();
      }}
    >
      {owned.length === 0 ? (
        <p className="empty-note">
          Nothing tucked away yet. Tap crops, trees, boulders, mushrooms, or pasture friends to fill your satchel.
        </p>
      ) : (
        <div className="bag-grid">
          {owned.map((item) => (
            <div key={item.id} className="bag-cell">
              <ItemIcon itemId={item.id} size={32} />
              <span className="bag-cell-name">{item.name}</span>
              <span className="bag-cell-meta">
                ×{hud.inventory[item.id]} · {item.sellPrice}g
              </span>
            </div>
          ))}
        </div>
      )}

      {hud.sellableValue > 0 ? (
        <button type="button" className="btn-primary-wide" onClick={onOpenMarket}>
          <span>Visit Co-op Stall</span>
          <span className="btn-coin-tag">
            <CoinGlyph size={14} />
            {hud.sellableValue}g ready
          </span>
        </button>
      ) : null}

      <div className="bag-footer">
        <p
          className="reset-warning"
          style={{ visibility: confirmingReset ? 'visible' : 'hidden' }}
        >
          Clear saved progress and restart Day 1?
        </p>
        <div className="reset-row">
          {confirmingReset ? (
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                setConfirmingReset(false);
                onReset();
              }}
            >
              Reset Day 1
            </button>
          ) : null}
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setConfirmingReset((prev) => !prev)}
          >
            {confirmingReset ? 'Keep farm' : 'Start fresh'}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

interface SleepSheetProps {
  open: boolean;
  day: number;
  phaseLabel: HudSnapshot['phaseLabel'];
  onClose: () => void;
  onRest: () => void;
}

/** Confirmation de passage au matin suivant depuis le chalet ou la pastille de jour. */
export function SleepSheet({ open, day, phaseLabel, onClose, onRest }: SleepSheetProps) {
  return (
    <BottomSheet
      open={open}
      title="Rest until dawn?"
      subtitle={`It is ${phaseLabel.toLowerCase()} on Day ${day}. Your homestead saves automatically.`}
      onClose={onClose}
    >
      <ul className="sleep-perks">
        <li>Dewed crops surge ahead overnight</li>
        <li>Morning-dew mist refills inside the stone well</li>
        <li>Chickens, cows, and sheep greet you with fresh goods</li>
        <li>Village neighbors are ready for new daily chats and gifts</li>
        <li>Cleared stumps, rocks, and meadow mushrooms replenish</li>
      </ul>
      <div className="sleep-actions">
        <button type="button" className="btn-subtle-lg" onClick={onClose} autoFocus>
          Keep strolling
        </button>
        <button type="button" className="btn-sage-lg" onClick={onRest}>
          Wake to Day {day + 1}
        </button>
      </div>
    </BottomSheet>
  );
}
