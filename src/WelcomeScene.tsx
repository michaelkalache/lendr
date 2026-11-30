import { itemIconMarkup } from "./categories";
import { sampleItems, shortName, type Item } from "./data";

/** Glyph for an item: its own icon, else its category's. */
function Glyph({ item, size = 22 }: { item: Item; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: itemIconMarkup(item) }}
    />
  );
}

const singles = sampleItems.filter((item) => !item.bundle);
/** 7 × 5 cards, cycling through the sample items so neighbours differ. */
const GRID = Array.from({ length: 35 }, (_, i) => singles[(i * 5) % singles.length]);
/** A few cards are bright "UI cards"; the rest are faint glass. */
const BRIGHT = new Set([9, 15, 17, 23, 26]);

const FLOATERS = [
  { id: "epson-mini-projector", className: "floater-a" },
  { id: "two-person-tent", className: "floater-b" },
  { id: "sample-bluetooth-speaker", className: "floater-c" },
  { id: "sample-headlamps", className: "floater-d" },
  { id: "cordless-drill", className: "floater-e" },
];

/**
 * The sign-up page backdrop: soft glows, a perspective-tilted grid of lendr item cards that fly
 * in and recede into the navy, and a few translucent item icons drifting in front of it.
 * Purely decorative (aria-hidden). Parallax comes from --px/--py set on the page root.
 */
export default function WelcomeScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-blob blob-gold" />
      <div className="scene-blob blob-blue" />
      <div className="scene-blob blob-sky" />

      <div className="scene-layer layer-far">
        <div className="scene-grid">
          {GRID.map((item, i) => (
            <div
              key={i}
              className={`scene-card ${BRIGHT.has(i) ? "bright" : ""}`}
              style={{ "--i": i } as React.CSSProperties}
            >
              <span className="scene-card-icon">
                <Glyph item={item} />
              </span>
              <b>{shortName(item)}</b>
              <span className="scene-card-price">${item.price}/day</span>
            </div>
          ))}
        </div>
      </div>

      {/* Keeps the headline side calm so text never sits on a bright card. */}
      <div className="scene-scrim" />

      <div className="scene-layer layer-mid">
        {FLOATERS.map(({ id, className }) => {
          const item = singles.find((entry) => entry.id === id);
          return item ? (
            <span key={id} className={`floater ${className}`}>
              <Glyph item={item} size={28} />
            </span>
          ) : null;
        })}
        <span className="floater-ring" />
      </div>
    </div>
  );
}
