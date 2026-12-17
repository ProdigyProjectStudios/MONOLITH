import { Mark } from "./StudioProof";
import { type Territory } from "../lib/team";
import { readable } from "../lib/studioTools";
import s from "./Craft.module.css";
export function Moodboard({
  name,
  index,
  concept: c,
}: {
  name: string;
  index: number;
  concept: Territory;
}) {
  return (
    <div className={s.mood} aria-label="Identity moodboard" role="group">
      <div
        className={s.poster}
        style={{
          backgroundImage:
            "linear-gradient(180deg,#051411c9,#07151194 20%,#07151130 45%,#08110de0),url(/studies/" +
            c.photo +
            ".jpg)",
        }}
      >
        <div>
          <Mark index={index} />
          {name}
        </div>
        <strong>{c.headline || name}</strong>
      </div>
      <div className={s.type}>
        <small>01　/　{c.typography} + Sans</small>
        <span>
          Aa<em>09</em>
        </span>
        <p>{c.voice}</p>
      </div>
      <div
        className={s.symbol}
        style={{ background: c.accent, color: readable(c.accent) }}
      >
        <Mark index={index} />
      </div>
      <div className={s.promise}>
        <small>02　/　Positioning study</small>
        <p>{c.positioning}</p>
      </div>
    </div>
  );
}
