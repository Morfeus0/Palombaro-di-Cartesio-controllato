"""Funzioni pure di pc/scala_pressione.py (A4 e A5)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))
import scala_pressione as S  # noqa: E402
from protocollo import componi  # noqa: E402


def riga_t(t_ms: int, p_pa: int, stato: str = "M") -> str:
    return "18:00:00.000 " + componi(f"T,1,{t_ms},{p_pa},910,{stato},0,0.0,0.0,2100")


class Letture(unittest.TestCase):
    def test_legge_le_righe_t_e_salta_il_resto(self):
        testo = "\n".join([riga_t(1000, 93660), "18:00:00.001 # stanza = 93661 Pa", "rovinata $T,1,2*00",
                           riga_t(1010, 93670, "S")])
        self.assertEqual(S.letture_t(testo), [S.Lettura(1000, 93660, "M"), S.Lettura(1010, 93670, "S")])

    def test_media_dell_ultimo_secondo_senza_gli_zeri_del_sensore_perso(self):
        letture = [S.Lettura(0, 90000, "M"), S.Lettura(1500, 94000, "M"), S.Lettura(1600, 0, "M"),
                   S.Lettura(2000, 96000, "M")]
        self.assertAlmostEqual(S.media_ultimo_secondo(letture), 95000)

    def test_media_senza_letture(self):
        self.assertIsNone(S.media_ultimo_secondo([]))
        self.assertIsNone(S.media_ultimo_secondo([S.Lettura(0, 0, "S")]))


class Conti(unittest.TestCase):
    def test_pendenza_di_una_retta(self):
        punti = [(26, 93660.0), (91, 93660.0 + 65 * 30), (156, 93660.0 + 130 * 30)]
        self.assertAlmostEqual(S.pendenza(punti), 30.0)

    def test_pendenza_vuole_due_angoli_diversi(self):
        with self.assertRaises(ValueError):
            S.pendenza([(91, 1.0)])
        with self.assertRaises(ValueError):
            S.pendenza([(91, 1.0), (91, 2.0)])

    def test_gioco_esclude_gli_estremi(self):
        andata = {26: 0.0, 36: 300.0, 46: 600.0, 56: 900.0}
        ritorno = {26: 999.0, 36: 400.0, 46: 700.0, 56: 0.0}
        self.assertAlmostEqual(S.gioco_pa(andata, ritorno), -100.0)

    def test_tenuta(self):
        self.assertAlmostEqual(S.tenuta(93660, 96660, 95760), 0.7)
        with self.assertRaises(ValueError):
            S.tenuta(93660, 93660, 93660)

    def test_gradini_finiscono_sempre_all_estremo(self):
        self.assertEqual(S.gradini(26, 156, 10), list(range(26, 157, 10)))
        self.assertEqual(S.gradini(26, 60, 10), [26, 36, 46, 56, 60])


if __name__ == "__main__":
    unittest.main()
