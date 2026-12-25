// As of 2026-03-23, the "v" flag (and RGI_Emoji) is supported by 91.29%.

import { buildFontEmojiChecker, type FontEmojiChecker } from './support-font.ts';

const supportRGIEmoji: RegExp = /^\p{RGI_Emoji}$/v;

let fontChecker: FontEmojiChecker | undefined;

function getFontChecker(): FontEmojiChecker | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  if (!fontChecker) {
    fontChecker = buildFontEmojiChecker();
  }
  return fontChecker;
}

/**
 * Is the singular passed emoji recognized by the current environment?
 *
 * If this returns `undefined`, wait for {@link supportsSingleEmojiReady} and check again.
 */
export function supportsSingleEmoji(s: string): boolean | undefined {
  if (supportRGIEmoji.test(s)) {
    return true;
  }
  const checker = getFontChecker();
  if (!checker) {
    return false;
  }
  return checker.check(s);
}

/**
 * Resolves once the fallback font measurement used by {@link supportsSingleEmoji} is ready.
 */
export function supportsSingleEmojiReady(): Promise<void> {
  const checker = getFontChecker();
  if (!checker) {
    return Promise.resolve();
  }
  return checker.ready();
}
