"""Test di pc/tempo_reale.py (5.6): lettura delle righe C e A del registro e conti."""
import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pc"))

import tempo_reale as T  # noqa: E402
from protocollo import componi  # noqa: E402


def riga(corpo: str) -> str:
    return f"12:00:00.000 {componi(corpo)}\n"


class TestTempoReale(unittest.TestCase):
    def test_legge_solo_righe_c_e_a_valide(self):
        righe = [
            riga("C,1,1000,700,3,700,0.0,0.0,0.0,94000"),
            riga("C,2,1030,701,5,700,0.0,0.0,0.0,94000"),
            riga("A,1000,2300,100,0,0,0,POWERON,40,0,119,3000,2000"),
            riga("T,1,1000,94000,950,H,0,0.0,0.0,2331"),
            "12:00:00.000 $C,3,1060,702,9,700,0,0,0,94000*00\n",   # controllo sbagliato: scartata
            "12:00:00.000 # commento\n",
        ]
        m = T.leggi(righe)
        np.testing.assert_array_equal(m.eta_ms, [3, 5])
        np.testing.assert_array_equal(m.scarto_us, [40])
        np.testing.assert_array_equal(m.calcolo_max_us, [3000])
        np.testing.assert_array_equal(m.calcolo_medio_us, [2000])

    def test_aumenti_del_contatore_con_un_riavvio(self):
        # 5 → 9 (+4), 9 → 9, riavvio (riparte da 0, ora vale 2: +2), 2 → 3 (+1)
        self.assertEqual(T.aumenti(np.array([5, 9, 9, 2, 3])), 7)
        self.assertEqual(T.aumenti(np.array([4])), 0)

    def test_ritardo_dalla_scena_al_controllore(self):
        self.assertEqual(T.ritardo_controllore_ms(3, 15), 174)

    def test_rapporto_senza_righe_c_lo_dice(self):
        m = T.leggi([riga("A,1000,2300,100,0,0,0,POWERON,40,0,119,3000,2000")])
        self.assertIn("Servono righe C", T.rapporto(m))


if __name__ == "__main__":
    unittest.main()
