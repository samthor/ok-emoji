import test from 'node:test';
import assert from 'node:assert';
import { descriptionParts } from '../classify-description.ts';
import { decodeAllEmojiData } from './decode.ts';
import { encodeAllEmojiData } from './encode.ts';
import { fitzModifiers, type EmojiData } from './shared.ts';

test('encodeAllEmojiData', () => {
  const handshakeTones: string[] = [];
  for (let i = 0; i < 5; ++i) {
    for (let j = 0; j < 5; ++j) {
      handshakeTones.push(
        i === j
          ? `🤝${fitzModifiers[i]}`
          : `🫱${fitzModifiers[i]}\u200d🫲${fitzModifiers[j]}`,
      );
    }
  }

  const input: EmojiData[] = [
    { key: 'smile', emoji: '😀', description: 'smile' },
    { key: 'kiss', emoji: '👩‍❤️‍💋‍👨', description: 'kiss: woman, man', pt: 'wm' },
    { key: 'singer', emoji: '👨‍🎤', description: 'man singer', pt: 'm' },
    { key: 'point', emoji: '👉', description: 'point', tones: ['👉🏻', '👉🏼', '👉🏽', '👉🏾', '👉🏿'] },
    { key: 'handshake', emoji: '🤝', description: 'handshake', tones: handshakeTones },
    { key: 'custom', emoji: '🧌', description: 'troll', dir: 'right' },
  ];

  const encoded = encodeAllEmojiData(input);
  assert.deepStrictEqual(encoded, {
    smile: '😀',
    kiss: ['👩‍❤️‍💋‍👨,wm'], // kiss: woman, man is the exact guess
    singer: ['👨‍🎤,m'],
    point: ['👉|1'], // boring single-tone encoded compactly
    handshake: ['🤝|1,🫱@\u200d🫲$'], // split dual-tone encoded as diagonal + pair templates
    custom: ['troll#🧌,,right'], // desc != guess
  });

  const roundtrip = decodeAllEmojiData(encoded);
  assert.deepStrictEqual(roundtrip, input);
});

test('ballet dancer groups under dancing as neuter', () => {
  assert.deepStrictEqual(descriptionParts('ballet dancer'), { name: 'dancing', pt: 'p' });
  assert.deepStrictEqual(descriptionParts('ballet dancer: medium skin tone'), {
    name: 'dancing',
    pt: 'p',
    tones: '3',
  });
});
