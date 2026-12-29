// Shows the ciphers of ciphers.js on the page
const $ = (id) => document.getElementById(id);
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const number = (letter) => ABC.indexOf(letter.toUpperCase());
const isLetter = (char) => /[a-z]/i.test(char);

const names = { caesar: 'Caesar', vigenere: 'Vigenère', affine: 'Affine', hill: 'Hill', substitution: 'Substitution', otp: 'One-time pad' };
const keys = { caesar: 3, vigenere: 'LEMON', affine: [5, 8], hill: [[3, 3], [2, 5]], substitution: [...ABC].reverse().join(''), otp: '' };
let cipher = 'caesar', decrypting = false, chosen = 0;

const message = $('message');

// The key as the functions want it, or a sentence that says what is wrong with it
function problem() {
  const key = keys[cipher];
  if (cipher === 'caesar' && !Number.isInteger(key)) return 'The key has to be a whole number.';
  if ((cipher === 'vigenere' || cipher === 'otp') && !/^[a-z]+$/i.test(key)) return 'The key can only have the letters A to Z, and at least one of them.';
  if (cipher === 'affine' && !key.every(Number.isInteger)) return 'Both keys have to be whole numbers.';
  if (cipher === 'hill' && !key.flat().every(Number.isInteger)) return 'Every field of the grid needs a whole number.';
  if (cipher === 'hill' && !getInverseMatrix(key)) return 'This grid can\'t be undone, so nobody could read the message again. Change one of the numbers.';
  if (cipher === 'substitution' && new Set(key).size < 26) return 'Every letter has to appear exactly once in the lower row.';
}

function convert(text) {
  const key = keys[cipher];
  switch (cipher) {
    case 'caesar': return caesarCipher(text, key, decrypting);
    case 'affine': return affineCipher(text, key[0], mod26(key[1]), decrypting);
    case 'hill': return hillCipher(text, key, decrypting);
    case 'substitution': return substitutionCipher(text, Object.fromEntries([...ABC].map((letter, i) => [letter, key[i]])), decrypting);
    default: return vigenereCipher(text, key, decrypting);
  }
}

// Every character with its result, and for letters also the calculation in words
function work() {
  let text = message.value;
  const result = convert(text), key = keys[cipher];
  if (cipher === 'hill') {
    text = text.toUpperCase().replace(/[^A-Z]/g, '');
    while (text.length < result.length) text += 'X'; // the same filling as in hillCipher
  }
  const inverse = cipher === 'hill' && decrypting ? getInverseMatrix(key) : key;
  let used = 0;
  return [...text].map((from, i) => {
    const to = result[i];
    if (!isLetter(from)) return { from, to };
    const p = number(from), c = number(to), F = from.toUpperCase(), T = to.toUpperCase();
    const is = `${F} is number ${p}. `, end = `, which is ${T}.`;
    const shift = (k) => {
      const sum = decrypting ? p - k : p + k;
      return `${p} ${decrypting ? '−' : '+'} ${k} = ${sum}${sum < 0 ? `, plus 26 is ${c}` : sum > 25 ? `, minus 26 is ${c}` : ''}${end}`;
    };
    if (cipher === 'caesar') return { from, to, how: is + shift(mod26(key)) };
    if (cipher === 'vigenere' || cipher === 'otp') {
      const by = key[used++ % key.length].toUpperCase();
      return { from, to, by, how: `${is}The key letter ${by} is ${number(by)}. ${shift(number(by))}` };
    }
    if (cipher === 'affine') {
      const a = mod26(key[0]), b = mod26(key[1]), back = modInverse(a, 26);
      const sum = decrypting ? back * mod26(p - b) : a * p + b;
      const first = decrypting ? `Taking away ${b} leaves ${mod26(p - b)}. ${back} × ${mod26(p - b)} = ${sum}` : `${a} × ${p} + ${b} = ${sum}`;
      return { from, to, how: `${is}${first}${sum > 25 ? `. Divided by 26, the rest is ${c}` : ''}${end}` };
    }
    if (cipher === 'substitution') return { from, to, how: `In the key, ${F} is ${decrypting ? 'below' : 'above'} ${T}.` };
    const size = key.length, start = i - (i % size), row = inverse[i % size];
    const sum = row.reduce((total, n, k) => total + n * number(text[start + k]), 0);
    return { from, to, block: i % size === 0, how: `Row ${i % size + 1} of the ${decrypting ? 'reversed ' : ''}grid: ${row.map((n, k) => `${n} × ${number(text[start + k])}`).join(' + ')} = ${sum}. Divided by 26, the rest is ${c}${end}` };
  });
}

function show() {
  const wrong = problem();
  const steps = wrong ? [] : work();
  $('result').textContent = wrong || convert(message.value) || 'The result appears here.';
  $('result').classList.toggle('empty', Boolean(wrong) || !steps.length);
  $('swap').disabled = $('copy').disabled = Boolean(wrong) || !steps.length;
  $('swap').textContent = decrypting ? 'Encrypt this' : 'Decrypt this';
  $('messageLabel').textContent = decrypting ? 'Encrypted message' : 'Message';
  $('resultLabel').textContent = decrypting ? 'Decrypted' : 'Encrypted';

  // Very long messages would make very many boxes
  const some = steps.slice(0, 200);
  if (!some[chosen]?.how) chosen = Math.max(0, some.findIndex((step) => step.how));
  $('letters').replaceChildren(...some.map((step, i) => {
    const box = document.createElement(step.how ? 'button' : 'span');
    box.className = 'letter' + (step.block && i ? ' block' : '');
    for (const [name, char] of [['from', step.from], ...(step.by ? [['by', step.by]] : []), ['to', step.to]]) {
      const cell = document.createElement('span');
      cell.className = name;
      cell.textContent = char === '\n' ? ' ' : char;
      box.append(cell);
    }
    if (step.how) {
      box.onclick = box.onfocus = box.onmouseenter = () => choose(i, steps);
      box.setAttribute('aria-label', `${step.from} becomes ${step.to}`);
    }
    return box;
  }));
  choose(chosen, steps);
  keyNote(steps);
}

function choose(i, steps) {
  chosen = i;
  const step = steps[i];
  [...$('letters').children].forEach((box, n) => box.classList.toggle('on', n === i && Boolean(step?.how)));
  $('sum').textContent = step?.how || '';
  alphabet(step);
}

// For ciphers where a letter always becomes the same letter: both alphabets below each other
function alphabet(step) {
  const fixed = ['caesar', 'affine', 'substitution'].includes(cipher) && !problem();
  $('alphabet').hidden = !fixed;
  if (!fixed) return;
  const lower = convert(ABC);
  $('alphabet').replaceChildren(...[...ABC].map((letter, i) => {
    const pair = document.createElement('span');
    pair.className = step?.how && step.from.toUpperCase() === letter ? 'on' : '';
    pair.append(letter, document.createElement('br'), lower[i]);
    return pair;
  }));
}

function field(label, value, change, type = 'number') {
  const box = document.createElement('label'), input = document.createElement('input');
  Object.assign(input, { type, value, spellcheck: false, autocomplete: 'off' });
  input.oninput = () => { change(type === 'number' ? (input.value === '' ? NaN : Number(input.value)) : input.value.trim()); show(); };
  box.append(label, input);
  return box;
}

function button(text, click) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = click;
  return b;
}

// Fair random numbers, as a one-time pad needs them
const random = (max) => {
  const limit = 256 - (256 % max), byte = new Uint8Array(1);
  do crypto.getRandomValues(byte); while (byte[0] >= limit);
  return byte[0] % max;
};
const randomKey = (length) => Array.from({ length }, () => ABC[random(26)]).join('');

function shuffled() {
  const letters = [...ABC];
  for (let i = 25; i > 0; i--) {
    const j = random(i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters.join('');
}

function showKey() {
  const box = $('key'), key = keys[cipher], again = () => { showKey(); show(); };
  box.replaceChildren();
  if (cipher === 'caesar') {
    const slider = field(`Key: move by ${key}`, key, (n) => { keys.caesar = n; slider.firstChild.textContent = `Key: move by ${n}`; });
    Object.assign(slider.lastChild, { type: 'range', min: 0, max: 25, value: key });
    box.append(slider);
  }
  if (cipher === 'vigenere') box.append(field('Key: a word', key, (word) => { keys.vigenere = word; }, 'text'));
  if (cipher === 'otp') box.append(field('Key: random letters', key, (word) => { keys.otp = word; }, 'text'), button('New random key', () => { keys.otp = randomKey(lettersIn(message.value)); again(); }));
  if (cipher === 'affine') {
    const select = document.createElement('select'), label = document.createElement('label');
    for (const a of [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25]) select.add(new Option(a, a, false, a === key[0]));
    select.onchange = () => { key[0] = Number(select.value); show(); };
    label.append('Key: multiply by', select);
    box.append(label, field('and add', key[1], (n) => { key[1] = n; }));
  }
  if (cipher === 'hill') {
    const label = document.createElement('p'), grid = document.createElement('div');
    label.className = 'label';
    label.textContent = 'Key: a grid of numbers';
    grid.className = 'grid';
    grid.style.setProperty('--size', key.length);
    key.forEach((row, i) => row.forEach((n, j) => {
      const cell = field('', n, (value) => { row[j] = value; });
      cell.lastChild.setAttribute('aria-label', `Row ${i + 1}, column ${j + 1}`);
      grid.append(cell);
    }));
    const next = (key.length - 1) % 3 + 2; // 2, 3, 4 and again 2
    box.append(label, grid, button(`Use ${next} × ${next}`, () => { keys.hill = startGrid(next); again(); }));
  }
  if (cipher === 'substitution') box.append(field('Key: the lower row', key, (text) => { keys.substitution = text.toUpperCase(); }, 'text'), button('Shuffle', () => { keys.substitution = shuffled(); again(); }));
  const note = document.createElement('p');
  note.id = 'keyNote';
  box.append(note);
}

// These grids can be undone in every size
const startGrid = (size) => Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => (i < 2 && j < 2 ? [[3, 3], [2, 5]][i][j] : Number(i === j))));
const lettersIn = (text) => Math.max(1, [...text].filter(isLetter).length);

function keyNote() {
  let text = '';
  if (cipher === 'hill') text = 'Only letters are kept, and X fills up the last block.';
  if (cipher === 'otp' && !problem() && keys.otp.length < lettersIn(message.value)) text = 'The key is shorter than the message, so it repeats. That makes it a Vigenère cipher, which can be broken.';
  $('keyNote').textContent = text;
}

function choice(name) {
  if (name !== cipher && decrypting) turn(); // start with a readable message again
  cipher = name;
  if (name === 'otp' && !keys.otp) keys.otp = randomKey(lettersIn(message.value));
  chosen = 0;
  [...$('tabs').children].forEach((tab) => tab.setAttribute('aria-pressed', tab.dataset.name === name));
  showKey();
  show();
}

// The result becomes the message, and the direction changes
function turn() {
  if (problem()) { decrypting = false; return; }
  message.value = convert(message.value);
  decrypting = !decrypting;
}

for (const [name, text] of Object.entries(names)) {
  const tab = button(text, () => choice(name));
  tab.dataset.name = name;
  $('tabs').append(tab);
}
message.oninput = show;
$('swap').onclick = () => { turn(); show(); };
$('copy').onclick = async () => {
  await navigator.clipboard.writeText($('result').textContent);
  $('copy').textContent = 'Copied';
  setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500);
};
document.querySelectorAll('[data-cipher]').forEach((b) => { b.onclick = () => { choice(b.dataset.cipher); document.querySelector('.demo').scrollIntoView(); }; });

for (let key = 1; key < 26; key++) {
  const item = document.createElement('li');
  item.textContent = caesarCipher('PHHW', key, true);
  if (key === 3) item.className = 'on';
  $('allKeys').append(item);
}
choice('caesar');
