"""Tests for cipher.py. Run with: python -m unittest discover tests"""
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import cipher

TEXT = "Attack at dawn, 05:30!"


class Caesar(unittest.TestCase):
    def test_known_answer(self):
        self.assertEqual(cipher.caesar_cipher("xyz ABC", 3), "abc DEF")

    def test_round_trip(self):
        for key in (0, 1, 25, 26, 1000):
            self.assertEqual(cipher.caesar_decipher(cipher.caesar_cipher(TEXT, key), key), TEXT)

    def test_greek_text_survives(self):
        for secret in (cipher.caesar_cipher("Καλημέρα", 3), cipher.affine_cipher("Καλημέρα", 5, 8), cipher.vigenere_cipher("Καλημέρα", "KEY")):
            self.assertEqual(secret, "Καλημέρα")


class Vigenere(unittest.TestCase):
    def test_known_answer(self):
        self.assertEqual(cipher.vigenere_cipher("ATTACKATDAWN", "LEMON"), "LXFOPVEFRNHR")

    def test_round_trip(self):
        self.assertEqual(cipher.vigenere_decipher(cipher.vigenere_cipher(TEXT, "Lemon"), "Lemon"), TEXT)

    def test_spaces_do_not_use_up_the_key(self):
        # The same answer as on the website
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

    def test_larger_keys(self):
        key = [[6, 24, 1], [13, 16, 10], [20, 17, 15]]
        self.assertEqual(cipher.hill_cipher("ACT", key), "POH")
        self.assertEqual(cipher.hill_decipher("POH", key), "ACT")
        key = [[3, 3, 0, 1], [2, 5, 0, 0], [0, 4, 1, 0], [0, 0, 0, 1]]
        self.assertEqual(cipher.hill_decipher(cipher.hill_cipher("HELPLESS", key), key), "HELPLESS")

    def test_ordinary_text(self):
        key = [[3, 3], [2, 5]]
        self.assertEqual(cipher.hill_decipher(cipher.hill_cipher("Help me, 3 cats! γάτα", key), key), "HELPMECATS")
        self.assertEqual(cipher.hill_decipher(cipher.hill_cipher("abc", key), key), "ABCX")

    def test_knows_a_key_without_inverse(self):
        self.assertIsNone(cipher.inverse_matrix([[6, 24], [1, 13]]))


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
