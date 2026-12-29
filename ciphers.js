// The six ciphers, the same as in cipher.py. Only the letters A-Z change; anything else stays as it is.
function caesarCipher(text, key, decrypt = false) {
    if (decrypt) key = -key;
    return text.split('').map(char => {
        if (char.match(/[a-z]/i)) {
            const code = char.charCodeAt(0);
            const base = char === char.toUpperCase() ? 65 : 97;
            return String.fromCharCode(((code - base + key) % 26 + 26) % 26 + base);
        }
        return char;
    }).join('');
}

function vigenereCipher(text, key, decrypt = false) {
    if (decrypt) {
        key = key.split('').map(c => 
            String.fromCharCode(((26 - (c.toUpperCase().charCodeAt(0) - 65)) % 26) + 65)
        ).join('');
    }
    
    let result = '';
    let keyIndex = 0;
    
    for (let char of text) {
        if (char.match(/[a-z]/i)) {
            const isUpper = char === char.toUpperCase();
            const base = isUpper ? 65 : 97;
            const keyChar = key[keyIndex % key.length].toUpperCase();
            const shift = keyChar.charCodeAt(0) - 65;
            result += String.fromCharCode(((char.charCodeAt(0) - base + shift) % 26) + base);
            keyIndex++;
        } else {
            result += char;
        }
    }
    return result;
}

function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
}

function modInverse(a, m) {
    for (let x = 1; x < m; x++) {
        if ((a * x) % m === 1) return x;
    }
    return -1;
}

function affineCipher(text, a, b, decrypt = false) {
    if (gcd(a, 26) !== 1) {
        return "Error: 'a' must be coprime with 26";
    }
    
    if (decrypt) {
        const invA = modInverse(a, 26);
        if (invA === -1) return "Error: No inverse found";
        const newB = (-invA * b) % 26;
        a = invA;
        b = (newB + 26) % 26;
    }
    
    return text.split('').map(char => {
        if (char.match(/[a-z]/i)) {
            const isUpper = char === char.toUpperCase();
            const base = isUpper ? 65 : 97;
            const x = char.charCodeAt(0) - base;
            const encrypted = (a * x + b) % 26;
            return String.fromCharCode(encrypted + base);
        }
        return char;
    }).join('');
}

function hillCipher(text, keyMatrix, decrypt = false) {
    const size = keyMatrix.length;
    text = text.toUpperCase().replace(/[^A-Z]/g, '');
    
    // Pad text to be divisible by matrix size
    while (text.length % size !== 0) {
        text += 'X';
    }
    
    // Also when encrypting: without an inverse nobody could ever read the message
    const inverse = getInverseMatrix(keyMatrix);
    if (!inverse) return "Error: This key has no inverse, so the message could not be decrypted";
    const matrix = decrypt ? inverse : keyMatrix;
    
    let result = '';
    for (let i = 0; i < text.length; i += size) {
        const block = text.slice(i, i + size).split('').map(c => c.charCodeAt(0) - 65);
        const encrypted = [];
        
        for (let j = 0; j < size; j++) {
            let sum = 0;
            for (let k = 0; k < size; k++) {
                sum += matrix[j][k] * block[k];
            }
            encrypted.push(mod26(sum));
        }
        
        result += encrypted.map(n => String.fromCharCode(n + 65)).join('');
    }
    return result;
}

// Like %, but never negative
function mod26(n) {
    return ((n % 26) + 26) % 26;
}

// The matrix without one row and one column
function minor(matrix, row, column) {
    return matrix.filter((_, i) => i !== row).map(r => r.filter((_, j) => j !== column));
}

function determinant(matrix) {
    if (matrix.length === 0) return 1;
    return mod26(matrix[0].reduce((sum, n, j) => sum + (j % 2 ? -1 : 1) * n * determinant(minor(matrix, 0, j)), 0));
}

// The inverse modulo 26, or null if there is none
function getInverseMatrix(matrix) {
    const detInv = modInverse(determinant(matrix), 26);
    if (detInv === -1) return null;
    // The adjugate matrix has rows and columns swapped
    return matrix.map((row, i) => row.map((_, j) =>
        mod26(((i + j) % 2 ? -1 : 1) * determinant(minor(matrix, j, i)) * detInv)));
}

function substitutionCipher(text, subKey, decrypt = false) {
    return text.split('').map(char => {
        if (char.match(/[a-z]/i)) {
            const upper = char.toUpperCase();
            if (decrypt) {
                for (let [k, v] of Object.entries(subKey)) {
                    if (v === upper) return char === char.toUpperCase() ? k : k.toLowerCase();
                }
            } else {
                return char === char.toUpperCase() ? subKey[upper] : subKey[upper].toLowerCase();
            }
        }
        return char;
    }).join('');
}
