import type { CSSProperties } from "react";
import { ArrowUpRight, Menu } from "lucide-react";
import s from "./CreativeStudio.module.css";

export const photos = ["tide", "form", "ridge"];
export function Mark({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width="36"
      height="36"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {index === 0 ? (
        Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            strokeWidth="2"
            d={`M3 ${15 + i * 4} C17 ${-5 + i * 4} 31 ${47 - i * 0.9} 45 ${9 + i * 4}`}
          />
        ))
      ) : index === 1 ? (
        <path
          fill="currentColor"
          stroke="none"
          d="M2 32V15L19 4v17zm0 12v-8l21-13V4h8v23zm15 0 18-12V4h9v33l-11 7z"
        />
      ) : (
        Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            rx="9"
            ry="22"
            cx="24"
            cy="24"
            transform={`rotate(${22.5 * i},24,24)`}
          />
        ))
      )}
    </svg>
  );
}

type ProofProps = {
  index: number;
  name: string;
  headline: string;
  print?: boolean;
  photo: number;
  body?: string;
  phone?: boolean;
};
export function StudioProof({
  index,
  name,
  headline,
  print,
  photo,
  body,
  phone,
}: ProofProps) {
  const initials = name
    .split(/\s+/)
    .filter((part) => /\p{L}/u.test(part))
    .slice(0, 3)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
  const wordmark = (
    <div className={s.wordmark}>
      <Mark index={index} />
      {name === headline && initials ? initials : name}
    </div>
  );
  return (
    <div
      className={s.proof}
      data-phone={phone}
      data-style={index}
      style={
        { "--image": `url(/studies/${photos[photo]}.jpg)` } as CSSProperties
      }
    >
      {print ? (
        <div className={s.desk}>
          <div className={s.cover}>
            {wordmark}
            <strong>{headline}</strong>
          </div>
          <div className={s.business}>
            <Mark index={index} />
            {name}
          </div>
          <div className={s.letter}>
            {wordmark}
            <div />
            <div />
            <div />
            <div />
          </div>
        </div>
      ) : (
        <div className={s.site}>
          <div className={s.mast}>
            {wordmark}
            <Menu size={21} />
          </div>
          <div className={s.lockup}>
            <strong>{headline}</strong>
            {body !== undefined && <p>{body}</p>}
            <span>
              Get in touch <ArrowUpRight size={17} />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
