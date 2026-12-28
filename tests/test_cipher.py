"""Tests for cipher.py. Run with: python -m unittest discover tests

A test marked expectedFailure describes a known bug. Remove the mark together with the bug.
"""
import pathlib
import types
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parent.parent / "cipher.py"


def load():
    """The script asks its questions as soon as it is loaded, so leave out its last line."""
    source = SCRIPT.read_text(encoding="utf-8").rstrip()
    assert source.endswith("\nmain()")
    module = types.ModuleType("cipher")
    exec(compile(source[: -len("main()")], str(SCRIPT), "exec"), module.__dict__)
    return module


cipher = load()
TEXT = "Attack at dawn, 05:30!"


class Caesar(unittest.TestCase):
    def test_known_answer(self):
        self.assertEqual(cipher.caesar_cipher("xyz ABC", 3), "abc DEF")

    def test_round_trip(self):
        for key in (0, 1, 25, 26, 1000):
            self.assertEqual(cipher.caesar_decipher(cipher.caesar_cipher(TEXT, key), key), TEXT)

    @unittest.expectedFailure
    def test_known_bug_greek_text_survives(self):
        # isalpha() is also true for Greek letters, which are then turned into random Latin ones
        self.assertEqual(cipher.caesar_decipher(cipher.caesar_cipher("Καλημέρα", 3), 3), "Καλημέρα")


class Vigenere(unittest.TestCase):
    def test_known_answer(self):
        self.assertEqual(cipher.vigenere_cipher("ATTACKATDAWN", "LEMON"), "LXFOPVEFRNHR")

    def test_round_trip(self):
        self.assertEqual(cipher.vigenere_decipher(cipher.vigenere_cipher(TEXT, "Lemon"), "Lemon"), TEXT)

    @unittest.expectedFailure
    def test_known_bug_spaces_do_not_use_up_the_key(self):
        # The website gives LXFOPV EF RNHR here, so the two versions cannot read each other's messages
        self.assertEqual(cipher.vigenere_cipher("ATTACK AT DAWN", "LEMON"), "LXFOPV EF RNHR")


class Affine(unittest.TestCase):
    def test_known_answer(self):
        self.assertEqual(cipher.affine_cipher("AFFINE CIPHER", 5, 8), "IHHWVC SWFRCP")

    def test_round_trip_with_every_valid_key(self):
        for a in (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25):
            self.assertEqual(cipher.affine_decipher(cipher.affine_cipher(TEXT, a, 8), a, 8), TEXT)

    def test_refuses_a_key_without_inverse(self):
        self.assertIn("Invalid key", cipher.affine_decipher("ABC", 2, 1))


class Hill(unittest.TestCase):
    def test_known_answer(self):
        self.assertEqual(cipher.hill_cipher("HELP", [[3, 3], [2, 5]]), "HIAT")

    def test_round_trip_with_every_valid_2x2_key(self):
        for a in range(26):
            for d in range(26):
                det = (a * d - 7 * 4) % 26
                if det % 2 and det != 13:
                    key = [[a, 7], [4, d]]
                    self.assertEqual(cipher.hill_decipher(cipher.hill_cipher("HELP", key), key), "HELP")

    @unittest.expectedFailure
    def test_known_bug_3x3_round_trip(self):
        # Any size can be entered, but the inverse is only calculated for 2x2
        key = [[6, 24, 1], [13, 16, 10], [20, 17, 15]]
        self.assertEqual(cipher.hill_decipher(cipher.hill_cipher("ACT", key), key), "ACT")

    @unittest.expectedFailure
    def test_known_bug_odd_length_does_not_crash(self):
        cipher.hill_cipher("ABC", [[3, 3], [2, 5]])


class Substitution(unittest.TestCase):
    KEY = {chr(65 + i): chr(90 - i) for i in range(26)}

    def test_round_trip(self):
        secret = cipher.substitution_cipher("HELLO, WORLD", self.KEY)
        self.assertEqual(secret, "SVOOL, DLIOW")
        self.assertEqual(cipher.substitution_decipher(secret, self.KEY), "HELLO, WORLD")


class OneTimePad(unittest.TestCase):
    def test_round_trip(self):
        self.assertEqual(cipher.one_time_pad("HELLO", "XMCKL"), "EQNVZ")
        self.assertEqual(cipher.one_time_pad_decipher("EQNVZ", "XMCKL"), "HELLO")


if __name__ == "__main__":
    unittest.main()
