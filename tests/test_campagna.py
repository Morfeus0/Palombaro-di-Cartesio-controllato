"""Test di pc/campagna.py (storia E1, 6.1): piano delle prove, sequenza dei comandi, lettura del registro.

Uso: .venv/bin/python -m unittest tests/test_campagna.py
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))
import campagna as C  # noqa: E402
from comanda import prepara  # noqa: E402


class Piano(unittest.TestCase):
    def test_ripetizioni_esterne_e_controllori_alternati(self):
        # prima tutte le prove della ripetizione 1, poi della 2: la deriva del banco (P1 che si appesantisce,
        # temperatura) pesa uguale su tutti i controllori
        p = C.piano(["cascata", "pid"], ["quote", "gradino"], 2)
        self.assertEqual(len(p), 8)
        self.assertEqual([x.ripetizione for x in p], [1, 1, 1, 1, 2, 2, 2, 2])
        self.assertEqual([x.controllore for x in p[:2]], ["cascata", "pid"])
        self.assertEqual(p[0].nome, "campagna_cascata_quote_r1")

    def test_nomi_sconosciuti(self):
        with self.assertRaises(ValueError):
            C.piano(["pi"], ["quote"], 1)
        with self.assertRaises(ValueError):
            C.piano(["cascata"], ["rampa"], 1)


class Scenari(unittest.TestCase):
    def test_tutti_i_comandi_sono_validi_per_il_firmware(self):
        for nome in C.CONTROLLORI:
            for riga in C.CONTROLLORI[nome]:
                prepara(riga)
        for nome, s in C.SCENARI.items():
            prepara(f"R,{s.partenza_dmm}")
            for _, azione in s.passi:
                if not azione.startswith("!"):
                    with self.subTest(scenario=nome, azione=azione):
                        prepara(azione)

    def test_passi_in_ordine_e_dentro_la_durata(self):
        for nome, s in C.SCENARI.items():
            tempi = [t for t, _ in s.passi]
            self.assertEqual(tempi, sorted(tempi), nome)
            self.assertTrue(all(0 <= t < s.durata_s for t in tempi), nome)

    def test_tre_quote_per_il_criterio_rms(self):
        quote = [a for _, a in C.SCENARI["quote"].passi if a.startswith("R,")]
        self.assertEqual(len({C.SCENARI["quote"].partenza_dmm, *[int(a[2:]) for a in quote]}), 3)

    def test_gradino_di_5_cm(self):
        s = C.SCENARI["gradino"]
        arrivo = [int(a[2:]) for _, a in s.passi if a.startswith("R,")]
        self.assertEqual(arrivo[0] - s.partenza_dmm, 500)

    def test_disturbi_chiesti_a_gabriele(self):
        for nome in ("colpetto", "schiaccia"):
            self.assertTrue(any(a.startswith("!") for _, a in C.SCENARI[nome].passi), nome)


class Registro(unittest.TestCase):
    def test_stato_dall_ultima_riga_t(self):
        testo = ("14:08:21.292 $T,39410,394230,93665,910,H,95000,0.0,0.0,2102*17\n"
                 "14:08:21.302 $C,1,394240,700,690,1,2,3*00\n"
                 "14:08:21.312 $T,39412,394250,93660,912,T,95010,0.0,0.0,2102*13\n"
                 "14:08:21.32")
        self.assertEqual(C.ultimo_stato(testo), "T")

    def test_nessuna_riga_t(self):
        self.assertIsNone(C.ultimo_stato("# palombaro 0.3.1\n"))


if __name__ == "__main__":
    unittest.main()
