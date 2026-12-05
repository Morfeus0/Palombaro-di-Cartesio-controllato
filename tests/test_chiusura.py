"""Test di pc/chiusura.py: a che comando chiudere il circuito, a qualsiasi quota (5 dicembre, Platania).

Uso: .venv/bin/python -m unittest tests/test_chiusura.py
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))
import chiusura as C  # noqa: E402


class PaPerGrado(unittest.TestCase):
    def test_scala_con_la_pressione_della_stanza(self):
        # Boyle: a parità di volume spostato, il gas più rarefatto dà meno Pa (Platania circa il 7 % in meno)
        self.assertAlmostEqual(C.pa_per_grado(101500), 36.0)
        self.assertAlmostEqual(C.pa_per_grado(93660), 36.0 * 93660 / 101500)

    def test_la_misura_della_4_7_vince(self):
        self.assertEqual(C.pa_per_grado(93660, misurato=31.5), 31.5)


class Chiusura(unittest.TestCase):
    def test_roma_10_novembre_va_bene(self):
        # stanza 100,64 kPa, soglia di P1 99,12: quel giorno il circuito era chiuso a 116
        e = C.chiusura(100640, 99120)
        self.assertTrue(e.ok)
        self.assertEqual(e.sposta_pa, 0)
        self.assertTrue(105 <= e.comando <= 120)
        self.assertTrue(C.SERVO_MIN <= e.comando_basso < e.comando_alto <= C.SERVO_MAX)

    def test_platania_con_il_p1_di_roma_va_ritarato(self):
        # 5 dic: con la stanza a 93,66 kPa la soglia di Roma è troppo alta: P1 troppo leggero
        e = C.chiusura(93660, 99120)
        self.assertFalse(e.ok)
        self.assertLess(e.sposta_pa, -3000)            # la soglia deve scendere di quasi 4 kPa
        self.assertIn("leggero", C.verdetto(e))

    def test_p1_troppo_pesante(self):
        e = C.chiusura(93660, 89000)
        self.assertFalse(e.ok)
        self.assertGreater(e.sposta_pa, 0)
        self.assertIn("pesante", C.verdetto(e))

    def test_obiettivo_della_taratura_va_bene_ovunque(self):
        for stanza in (101500, 93660, 85000):
            with self.subTest(stanza=stanza):
                e = C.chiusura(stanza, stanza + C.OBIETTIVO_PA)
                self.assertTrue(e.ok)
                self.assertTrue(85 <= e.comando <= 97)  # circuito chiuso vicino al centro: margine da tutte e due le parti

    def test_comando_sempre_dentro_la_corsa(self):
        for soglia in range(90000, 100000, 250):
            e = C.chiusura(93660, soglia)
            self.assertTrue(C.SERVO_MIN <= e.comando <= C.SERVO_MAX)


if __name__ == "__main__":
    unittest.main()
