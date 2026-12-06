"""Test del controllo degli fps all'avvio della telecamera (pc/telecamera.py, ControlloFps; 6 dicembre).

Il 5 dicembre l'iPhone mandava 30 fps invece di 60 e nessuno se n'è accorto finché non si è guardato il registro.
Il controllo guarda i fotogrammi arrivati fra 3 e 5 s dopo ogni apertura e avvisa una volta sola se sono pochi.
Qui la telecamera è finta: fotogrammi a cadenza fissa, istanti sintetici. Va ancora provato con l'iPhone vero.
Uso: .venv/bin/python -m unittest tests.test_telecamera_fps
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))

import telecamera  # noqa: E402

APERTURA = 1000.0


def fotogrammi(fps: float, da: float, a: float) -> list[float]:
    """Istanti dei fotogrammi di una telecamera finta, come li tiene Acquisizione (ultimi 2 s)."""
    n = int((a - da) * fps)
    return [t for t in (da + i / fps for i in range(n + 1)) if t >= a - telecamera.FINESTRA_FPS_S]


class ControlloFps(unittest.TestCase):
    def setUp(self):
        self.controllo = telecamera.ControlloFps()

    def giudica(self, fps: float, adesso: float, nominali: float = 60, apertura: float = APERTURA):
        tempi = fotogrammi(fps, apertura, adesso) if fps else []
        return self.controllo.giudica(apertura, adesso, tempi, nominali)

    def test_a_60_fps_nessun_avviso(self):
        self.assertIsNone(self.giudica(60, APERTURA + 5.2))
        self.assertTrue(self.controllo.esito["ok"])
        self.assertAlmostEqual(self.controllo.esito["misurati"], 60, delta=1)

    def test_a_30_fps_avvisa_con_cosa_fare(self):
        avviso = self.giudica(30, APERTURA + 5.2)
        self.assertIn("30 fps invece di 60", avviso)
        self.assertIn("riavvia il Mac", avviso)
        self.assertFalse(self.controllo.esito["ok"])

    def test_prima_di_5_secondi_non_giudica(self):
        self.assertIsNone(self.giudica(30, APERTURA + 4.0))
        self.assertIsNone(self.controllo.esito)

    def test_i_primi_3_secondi_non_contano(self):
        # ffmpeg consegna di colpo i fotogrammi che aveva in memoria: una raffica a 500 fps all'apertura
        tempi = fotogrammi(500, APERTURA, APERTURA + 0.5) + fotogrammi(30, APERTURA + 3.0, APERTURA + 5.2)
        avviso = self.controllo.giudica(APERTURA, APERTURA + 5.2, tempi, 60)
        self.assertIn("30 fps", avviso)

    def test_avvisa_una_volta_sola_per_apertura(self):
        self.assertIsNotNone(self.giudica(30, APERTURA + 5.2))
        self.assertIsNone(self.giudica(30, APERTURA + 5.4))
        self.assertIsNone(self.giudica(30, APERTURA + 60))

    def test_dopo_una_riapertura_giudica_di_nuovo(self):
        self.assertIsNotNone(self.giudica(30, APERTURA + 5.2))
        nuova = APERTURA + 100
        self.assertIsNone(self.giudica(60, nuova + 5.2, apertura=nuova))
        self.assertTrue(self.controllo.esito["ok"])

    def test_soglia_55_con_l_iphone(self):
        self.assertIsNone(self.giudica(56, APERTURA + 5.2))
        self.controllo = telecamera.ControlloFps()
        self.assertIsNotNone(self.giudica(50, APERTURA + 5.2))

    def test_video_a_30_fps_va_bene(self):
        # con --video la sorgente dichiara gli fps del file: 30 sono quelli attesi
        self.assertIsNone(self.giudica(30, APERTURA + 5.2, nominali=30))

    def test_nessun_fotogramma(self):
        avviso = self.giudica(0, APERTURA + 5.2)
        self.assertIn("nessun fotogramma", avviso)
        self.assertEqual(self.controllo.esito["misurati"], 0)


if __name__ == "__main__":
    unittest.main()
