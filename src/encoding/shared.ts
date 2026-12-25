import { personTypeAllData } from '../classify-description.ts';
import { expandAllDescription } from '../const.ts';

/**
 * Should the suffix always be used for this raw emoji name. Just hard-coded.
 */
export function alwaysPersonTypeSuffix(description: string) {
  return expandAllDescription.includes(description);
}

/**
 * Expands a 'person type' string into friendly name options.
 */
export function expandPersonTypeOptions(pt: string | undefined):
  | {
      prefix?: string;
      suffix: string;
    }
  | { prefix?: never; suffix?: never } {
  if (!pt) {
    return {};
  }

  const prefix: string | undefined = personTypeAllData[pt];

  // if this is [p]erson and [c]hildren, replace [p]erson -> [a]dult
  if (/^[pc]+$/.test(pt)) {
    pt = pt.replaceAll('p', 'a');
  }
  const suffix = [...pt]
    .map((each) => personTypeAllData[each])
    .filter((x) => x)
    .join(', ');

  return { prefix, suffix };
}

export function expandPersonType(pt: string | undefined, key: string) {
  const options = expandPersonTypeOptions(pt);
  if (!options.suffix) {
    return key;
  }

  if (!options.prefix || alwaysPersonTypeSuffix(key)) {
    if (key.includes(': ')) {
      return key.replace(': ', `: ${options.suffix}, `);
    }
    return `${key}: ${options.suffix}`;
  }
  return `${options.prefix} ${key}`;
}

export type EmojiData = {
  key: string;
  emoji: string;
  description: string;
  pt?: string;
  tones?: string[]; // 5 or 25 emoji
  dir?: string;
};

export type EncodedAllEmojiData = Record<string, string | string[]>;

export const fitzModifiers = [0x1f3fb, 0x1f3fc, 0x1f3fd, 0x1f3fe, 0x1f3ff].map((cp) =>
  String.fromCodePoint(cp),
);

/**
 * Expands a "boring" single-tone emoji by inserting each Fitzpatrick modifier after the first rune
 * and dropping any immediately following VS16 selector.
 */
export function expandBoringTones(base: string): string[] {
  const cps = Array.from(base);
  const rest = cps[1] === '\ufe0f' ? cps.slice(2).join('') : cps.slice(1).join('');
  return fitzModifiers.map((tone) => cps[0] + tone + rest);
}

/**
 * Encodes a 5- or 25-entry tone list into a compact representation ("1" for boring 1-tone,
 * "@"/"$" templates for complex 1-tone or 2-tone emoji), falling back to raw comma-joined strings.
 */
export function encodeToneSuffix(base: string, tones: string[]): string {
  if (tones.length === 5) {
    const boring = expandBoringTones(base);
    if (boring.every((e, i) => e === tones[i])) {
      return '1';
    }
    const tmpl = tones[0].replaceAll(fitzModifiers[0], '@');
    if (tmpl.includes('@') && fitzModifiers.every((f, i) => tmpl.replaceAll('@', f) === tones[i])) {
      return tmpl;
    }
    return tones.join(',');
  }

  if (tones.length === 25) {
    // index 4 is toneA=fitz[0], toneB=fitz[4], giving unambiguous slot positions
    const pairTmpl = tones[4].replace(fitzModifiers[0], '@').replace(fitzModifiers[4], '$');
    if (pairTmpl.includes('@') && pairTmpl.includes('$')) {
      const pure = expandEncodedTones(base, pairTmpl);
      if (pure && pure.length === 25 && pure.every((e, i) => e === tones[i])) {
        return pairTmpl;
      }

      const boring = expandBoringTones(base);
      const diagIsBoring = boring.every((e, i) => e === tones[i * 5 + i]);
      const diagPart = diagIsBoring ? '1' : tones[0].replaceAll(fitzModifiers[0], '@');
      const split = `${diagPart},${pairTmpl}`;
      const expanded = expandEncodedTones(base, split);
      if (expanded && expanded.length === 25 && expanded.every((e, i) => e === tones[i])) {
        return split;
      }
    }
  }

  return tones.join(',');
}

/**
 * Decodes a compact or legacy comma-separated tone suffix into its 5 or 25 RGI emoji strings.
 */
export function expandEncodedTones(base: string, raw: string): string[] | undefined {
  if (raw === '1') {
    return expandBoringTones(base);
  }

  const parts = raw.split(',');
  if (parts.length === 5 || parts.length === 25) {
    return parts;
  }

  if (parts.length === 1) {
    if (raw.includes('$')) {
      const out: string[] = [];
      for (const a of fitzModifiers) {
        for (const b of fitzModifiers) {
          out.push(raw.replaceAll('@', a).replaceAll('$', b));
        }
      }
      return out;
    }
    if (raw.includes('@')) {
      return fitzModifiers.map((a) => raw.replaceAll('@', a));
    }
    return undefined;
  }

  if (parts.length === 2) {
    const [diagPart, pairTmpl] = parts;
    const diag = diagPart === '1' ? expandBoringTones(base) : fitzModifiers.map((a) => diagPart.replaceAll('@', a));
    const out: string[] = [];
    for (let i = 0; i < 5; ++i) {
      for (let j = 0; j < 5; ++j) {
        out.push(
          i === j
            ? diag[i]
            : pairTmpl.replaceAll('@', fitzModifiers[i]).replaceAll('$', fitzModifiers[j]),
        );
      }
    }
    return out;
  }

  return undefined;
}
