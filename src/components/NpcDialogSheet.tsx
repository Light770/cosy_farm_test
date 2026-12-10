import { ITEMS } from '../game/catalog';
import type { ActiveNpcDialogue, HudSnapshot, ItemId } from '../game/types';
import { NPC_BY_ID } from '../game/village';
import { BottomSheet } from './BottomSheet';
import { HeartGlyph, ItemIcon, NpcPortrait, StallGlyph } from './PixelIcons';

interface NpcDialogSheetProps {
  open: boolean;
  npc: ActiveNpcDialogue | null;
  hud: HudSnapshot;
  onClose: () => void;
  onMoreChat: () => void;
  onGift: (itemId: ItemId) => void;
  onOpenMarket: () => void;
}

const MAX_HEARTS = 5;

/** Fiche de dialogue d'un habitant du village avec portrait, amitié et don quotidien. */
export function NpcDialogSheet({
  open,
  npc,
  hud,
  onClose,
  onMoreChat,
  onGift,
  onOpenMarket,
}: NpcDialogSheetProps) {
  const def = npc ? NPC_BY_ID[npc.id] : null;
  // Place l'objet favori en tête de liste s'il est présent dans la besace
  const giftable = def
    ? ITEMS.filter((item) => hud.inventory[item.id] > 0).sort((a, b) =>
        a.id === def.favoriteItem ? -1 : b.id === def.favoriteItem ? 1 : 0,
      )
    : [];

  return (
    <BottomSheet
      open={open && npc !== null}
      title={npc ? npc.name : 'Villager'}
      subtitle={npc ? `${npc.role} · Loves ${npc.favoriteName}` : undefined}
      onClose={onClose}
      headerRight={
        npc ? (
          <div className="heart-row" aria-label={`${npc.hearts} of ${MAX_HEARTS} friendship hearts`}>
            {Array.from({ length: MAX_HEARTS }, (_, i) => (
              <HeartGlyph key={i} filled={i < npc.hearts} />
            ))}
          </div>
        ) : null
      }
    >
      {npc ? (
        <div className="npc-dialog-content">
          <div className="npc-quote-row">
            <div className="npc-portrait-frame" style={{ borderColor: npc.accent }}>
              <NpcPortrait spriteKey={npc.spriteKey} />
            </div>
            <blockquote className="npc-quote">{npc.text}</blockquote>
          </div>

          {!npc.giftedToday && giftable.length > 0 ? (
            <div className="gift-section">
              <span className="gift-label">Share a gift today</span>
              <div className="gift-strip">
                {giftable.map((item) => {
                  const isFav = def?.favoriteItem === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`gift-chip ${isFav ? 'is-favorite' : ''}`}
                      onClick={() => onGift(item.id)}
                      aria-label={`Give 1 ${item.name} to ${npc.name}`}
                    >
                      <ItemIcon itemId={item.id} size={22} />
                      <span>{item.name}</span>
                      <small className="num">×{hud.inventory[item.id]}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : npc.giftedToday ? (
            <p className="gift-done-note">You already shared a gift with {npc.name} today.</p>
          ) : null}

          <div className="npc-actions">
            {npc.opensMarket ? (
              <button type="button" className="btn-warm npc-action-btn" onClick={onOpenMarket}>
                <StallGlyph />
                <span>Co-op Stall</span>
              </button>
            ) : null}
            <button type="button" className="btn-subtle-lg npc-action-btn" onClick={onMoreChat}>
              Chat more
            </button>
            <button type="button" className="btn-sage-lg npc-action-btn" onClick={onClose}>
              See you around
            </button>
          </div>
        </div>
      ) : null}
    </BottomSheet>
  );
}

