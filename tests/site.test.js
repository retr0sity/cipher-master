// Tests for the web version. Run with: node --test tests/site.test.js
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const page = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../ciphers.js'), 'utf8'), page);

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

test('Hill, decrypting with every valid 2x2 key', () => {
  let failed = 0, total = 0;
  for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) for (let c = 0; c < 26; c++) for (let d = 0; d < 26; d++) {
    const det = mod(a * d - b * c);
    if (det % 2 === 0 || det === 13) continue;
    total++;
    if (page.hillCipher(page.hillCipher('HELP', [[a, b], [c, d]]), [[a, b], [c, d]], true) !== 'HELP') failed++;
  }
  assert.equal(failed, 0, `${failed} of ${total} valid keys do not give the message back`);
});

test('Hill, the key the page starts with can be decrypted, in every size', () => {
  const source = fs.readFileSync(path.join(__dirname, '../page.js'), 'utf8').match(/^const startGrid = (.*);$/m)[1];
  const startGrid = vm.runInNewContext(source);
  for (const size of [2, 3, 4]) {
    const key = startGrid(size);
    assert.equal(key.flat().length, size * size);
    assert.equal(page.hillCipher(page.hillCipher('HELPLESSCATS', key), key, true), 'HELPLESSCATS');
  }
});

test('the examples in the text are right', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const rows = (...found) => found.forEach((row) => assert.ok(html.includes(row), row));
  const spaced = (word) => [...word].join(' ');
  assert.equal(page.caesarCipher('MEET', 3), 'PHHW');
  rows('result   ' + spaced(page.vigenereCipher('ATTACKATDAWN', 'LEMON')));
  rows('HELP → ' + page.hillCipher('HELP', [[3, 3], [2, 5]]), 'HELD → ' + page.hillCipher('HELD', [[3, 3], [2, 5]]));
  rows('key 1    L E M O N L   gives  ' + spaced(page.vigenereCipher('LXFOPV', 'LEMONL', true)));
  const [, key, word] = html.match(/key 2    ([A-Z ]+?)   gives  ([A-Z ]+)/);
  assert.equal(spaced(page.vigenereCipher('LXFOPV', key.replaceAll(' ', ''), true)), word.trim());
});

test('Hill, decrypting 3x3', () => {
  assert.equal(page.hillCipher('POH', [[6, 24, 1], [13, 16, 10], [20, 17, 15]], true), 'ACT');
});

test('Hill, refuses a key that cannot be decrypted, or that is incomplete', () => {
  for (const key of [[[6, 24], [1, 13]], [[NaN, 3], [2, 5]]])
    for (const decrypt of [false, true]) assert.match(page.hillCipher('HELP', key, decrypt), /^Error/);
});

test('Substitution', () => {
  const key = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, i, all) => [c, all[25 - i]]));
  assert.equal(page.substitutionCipher('Hello, World', key), 'Svool, Dliow');
  assert.equal(page.substitutionCipher(page.substitutionCipher(text, key), key, true), text);
});
