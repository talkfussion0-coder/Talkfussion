import React, { useState } from "react";

const PHONE_REGEX = /(?<![\dA-Za-z])((?:\+[ \t]*)?(?:\(\d{1,5}\)|\d)(?:[ \t\-()]{0,2}\d){7,})(?![\dA-Za-z])/g;

const SpoilerSpan: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [revealed, setRevealed] = useState(false);
  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        setRevealed((r) => !r);
      }}
      title={revealed ? "Click to hide spoiler" : "Spoiler — tap to reveal"}
      className={`px-1.5 py-0.5 rounded cursor-pointer transition-all select-none ${
        revealed
          ? "bg-black/10 dark:bg-white/10"
          : "bg-slate-800 dark:bg-slate-950 text-transparent blur-[4px] hover:blur-[2px]"
      }`}
    >
      {children}
    </span>
  );
};

function highlightMatches(text: string, query?: string, keyPrefix = "hl"): (string | React.ReactElement)[] {
  if (!query || !query.trim()) return [text];
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const split = text.split(regex);
  return split.map((seg, i) =>
    i % 2 === 1 ? (
      <mark key={`${keyPrefix}-${i}`} className="bg-amber-300 text-slate-950 rounded px-0.5 font-semibold">
        {seg}
      </mark>
    ) : (
      seg
    )
  );
}

function renderWithPhoneLinks(
  text: string,
  keyPrefix: string,
  highlightQuery?: string
): (string | React.ReactElement)[] {
  const result: (string | React.ReactElement)[] = [];
  PHONE_REGEX.lastIndex = 0;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = PHONE_REGEX.exec(text)) !== null) {
    const rawNumber = match[1];
    const digitsOnly = rawNumber.replace(/\D/g, "");

    if (digitsOnly.length < 10) {
      continue;
    }

    if (match.index > lastIndex) {
      result.push(...highlightMatches(text.slice(lastIndex, match.index), highlightQuery, `${keyPrefix}-pre-${idx}`));
    }

    const telHref = rawNumber.trim().startsWith("+") ? `+${digitsOnly}` : digitsOnly;
    result.push(
      <a
        key={`${keyPrefix}-tel-${idx++}`}
        href={`tel:${telHref}`}
        className="underline text-blue-600 dark:text-blue-300 hover:opacity-80 cursor-pointer"
        onClick={(e) => e.stopPropagation()}
        title={`Call ${rawNumber}`}
      >
        {rawNumber}
      </a>
    );

    lastIndex = match.index + rawNumber.length;
  }

  if (lastIndex < text.length) {
    result.push(...highlightMatches(text.slice(lastIndex), highlightQuery, `${keyPrefix}-post-${idx}`));
  }

  return result.length > 0 ? result : highlightMatches(text, highlightQuery, `${keyPrefix}-all`);
}

export function extractFirstUrl(text: string): string | null {
  if (!text) return null;
  const m = text.match(/https?:\/\/[^\s<]+/);
  return m ? m[0] : null;
}

export function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").slice(0, 11) || null;
    }
    if (u.hostname.includes("youtube.com")) {
      return u.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

export function formatRichText(text: string, highlightQuery?: string): React.ReactNode {
  if (!text) return null;

  // Split text into tokens for url
  const urlRegex = /(https?:\/\/[^\s<]+)/g;
  const parts = text.split(urlRegex);

  return parts.map((part, index) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-blue-600 dark:text-blue-300 hover:opacity-80 break-all"
          onClick={(e) => e.stopPropagation()}
        >
          {part}
        </a>
      );
    }

    // Process markdown formatting inside text:
    // ||spoiler||, *bold*, _italic_, ~strike~, `code`
    let nodes: (string | React.ReactElement)[] = [part];

    // Spoiler ||text||
    nodes = nodes.flatMap((item, i) => {
      if (typeof item !== "string") return [item];
      const spParts = item.split(/\|\|([^\n|]+)\|\|/g);
      return spParts.map((spPart, si) => {
        if (si % 2 === 1) {
          return (
            <SpoilerSpan key={`sp-${i}-${si}`}>
              {renderWithPhoneLinks(spPart, `sp-${index}-${i}-${si}`, highlightQuery)}
            </SpoilerSpan>
          );
        }
        return spPart;
      });
    });

    // Bold
    nodes = nodes.flatMap((item, i) => {
      if (typeof item !== "string") return [item];
      const bParts = item.split(/(?<!\*)\*([^*\n]+)\*(?!\*)/g);
      return bParts.map((bPart, bi) => {
        if (bi % 2 === 1) {
          return <strong key={`b-${i}-${bi}`}>{renderWithPhoneLinks(bPart, `b-${index}-${i}-${bi}`, highlightQuery)}</strong>;
        }
        return bPart;
      });
    });

    // Italic
    nodes = nodes.flatMap((item, i) => {
      if (typeof item !== "string") return [item];
      const iParts = item.split(/(?<!_)_([^_\n]+)_(?!_)/g);
      return iParts.map((iPart, ii) => {
        if (ii % 2 === 1) {
          return <em key={`i-${i}-${ii}`}>{renderWithPhoneLinks(iPart, `i-${index}-${i}-${ii}`, highlightQuery)}</em>;
        }
        return iPart;
      });
    });

    // Strikethrough
    nodes = nodes.flatMap((item, i) => {
      if (typeof item !== "string") return [item];
      const sParts = item.split(/~([^~\n]+)~/g);
      return sParts.map((sPart, si) => {
        if (si % 2 === 1) {
          return <del key={`s-${i}-${si}`}>{renderWithPhoneLinks(sPart, `s-${index}-${i}-${si}`, highlightQuery)}</del>;
        }
        return sPart;
      });
    });

    // Inline Code
    nodes = nodes.flatMap((item, i) => {
      if (typeof item !== "string") return [item];
      const cParts = item.split(/`([^`\n]+)`/g);
      return cParts.map((cPart, ci) => {
        if (ci % 2 === 1) {
          return (
            <code
              key={`c-${i}-${ci}`}
              className="bg-black/10 dark:bg-white/10 px-1.5 py-0.5 rounded font-mono text-xs"
            >
              {cPart}
            </code>
          );
        }
        return cPart;
      });
    });

    // Phone numbers (10+ digits) + search highlights in remaining plain text
    nodes = nodes.flatMap((item, i) => {
      if (typeof item !== "string") return [item];
      return renderWithPhoneLinks(item, `p-${index}-${i}`, highlightQuery);
    });

    return <React.Fragment key={index}>{nodes}</React.Fragment>;
  });
}
