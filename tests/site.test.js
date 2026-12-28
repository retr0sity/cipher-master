// Tests for the web version. Run with: node --test tests/site.test.js
// A test marked "todo" describes a known bug: it is reported, but does not fail the run.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

const element = () => ({ value: '', innerHTML: '', textContent: '', style: {}, classList: { add() {}, remove() {}, toggle() {} } });
const page = vm.createContext({ window: {}, document: { getElementById: element, querySelectorAll: () => [], addEventListener() {}, body: { style: {} } } });
vm.runInContext(html.match(/<script>([\s\S]*)<\/script>/)[1], page);

const text = 'Attack at dawn, 05:30! Καλημέρα';
const mod = (n) => ((n % 26) + 26) % 26;

test('Caesar', () => {
  assert.equal(page.caesarCipher('xyz ABC', 3), 'abc DEF');
  for (const key of [0, 1, 25, 26, 1000, -4]) assert.equal(page.caesarCipher(page.caesarCipher(text, key), key, true), text);
});

test('Vigenère', () => {
  assert.equal(page.vigenereCipher('ATTACK AT DAWN', 'LEMON'), 'LXFOPV EF RNHR');
  assert.equal(page.vigenereCipher(page.vigenereCipher(text, 'Lemon'), 'Lemon', true), text);
});

test('Affine, with every valid key', () => {
  assert.equal(page.affineCipher('AFFINE CIPHER', 5, 8), 'IHHWVC SWFRCP');
  for (const a of [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25])
    for (let b = 0; b < 26; b++) assert.equal(page.affineCipher(page.affineCipher(text, a, b), a, b, true), text);
  assert.match(page.affineCipher('ABC', 2, 1), /^Error/);
});

test('Hill, encrypting', () => {
  assert.equal(page.hillCipher('HELP', [[3, 3], [2, 5]]), 'HIAT');
  assert.equal(page.hillCipher('ACT', [[6, 24, 1], [13, 16, 10], [20, 17, 15]]), 'POH');
});

test('Hill, decrypting with every valid 2x2 key', { todo: 'most valid keys give broken characters: the inverse matrix gets negative numbers' }, () => {
  let failed = 0, total = 0;
  for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) for (let c = 0; c < 26; c++) for (let d = 0; d < 26; d++) {
    const det = mod(a * d - b * c);
    if (det % 2 === 0 || det === 13) continue;
    total++;
    if (page.hillCipher(page.hillCipher('HELP', [[a, b], [c, d]]), [[a, b], [c, d]], true) !== 'HELP') failed++;
  }
  assert.equal(failed, 0, `${failed} of ${total} valid keys do not give the message back`);
});

test('Hill, the key the page starts with can be decrypted', { todo: '6 24 / 1 13 has no inverse' }, () => {
  const key = [[6, 24], [1, 13]];
  assert.equal(page.hillCipher(page.hillCipher('HELP', key), key, true), 'HELP');
});

test('Hill, decrypting 3x3', { todo: 'the page offers sizes up to 4, but only 2x2 can be decrypted' }, () => {
  assert.equal(page.hillCipher('POH', [[6, 24, 1], [13, 16, 10], [20, 17, 15]], true), 'ACT');
});

test('Substitution', () => {
  const key = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, i, all) => [c, all[25 - i]]));
  assert.equal(page.substitutionCipher('Hello, World', key), 'Svool, Dliow');
  assert.equal(page.substitutionCipher(page.substitutionCipher(text, key), key, true), text);
});
