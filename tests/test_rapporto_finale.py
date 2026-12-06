"""Test di pc/rapporto_finale.py (storia E3, 6.2): verdetti per controllore e figure, su CSV sintetici.

Uso: .venv/bin/python -m unittest tests/test_rapporto_finale.py
"""
import csv
import math
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))
import rapporto_finale as R  # noqa: E402
import metriche as M  # noqa: E402
from analisi_f4 import Campione  # noqa: E402

DT = 0.01
COLONNE = ["t_mac", "seq", "t_esp_ms", "p_pa", "u_decimi", "stato", "quota_dmm", "eta_quota_ms", "vista",
           "p_rif_pa", "quota_rif_dmm"]


def campioni(tratti, stato="H"):
    """tratti: lista di (durata_s, quota_rif_m, funzione t_locale → errore_m)."""
    out, t = [], 0.0
    for durata, rif, errore in tratti:
        for k in range(int(round(durata / DT))):
            out.append(Campione(t=t, p=94000.0, u=91.0, stato=stato, quota=rif + errore(k * DT), p_rif=94000.0,
                                quota_rif=rif))
            t += DT
    return out


def scrivi_csv(percorso: Path, c: list[Campione]) -> None:
    with percorso.open("w", encoding="utf-8", newline="") as f:
        f.write("# esperimento: sintetico\n")
        w = csv.writer(f)
        w.writerow(COLONNE)
        for n, x in enumerate(c):
            w.writerow([1.8e9 + x.t, n, int(round(x.t * 1000)), int(x.p), int(x.u * 10), x.stato,
                        int(round(x.quota * 10_000)), 10, 0, int(x.p_rif), int(round(x.quota_rif * 10_000))])


def rumore(tl):
    return 0.002 * math.sin(2 * math.pi * 0.5 * tl)


def gradino(tl):
    """Da 5 cm sotto a 0 in circa 3 s, con una piccola sovraelongazione."""
    return -0.05 * math.exp(-tl / 0.8) * math.cos(2 * math.pi * tl / 6) if tl < 15 else 0.0


class Identifica(unittest.TestCase):
    def test_dal_nome_della_campagna(self):
        p = R.identifica(Path("2026-12-10_campagna_cascata_gradino_r2_01.csv"))
        self.assertEqual((p.controllore, p.scenario, p.ripetizione), ("cascata", "gradino", 2))

    def test_dall_indice_prima_che_dal_nome(self):
        nome = "2026-12-10_campagna_pid_quote_r1_01.csv"
        p = R.identifica(Path(nome), {nome: ("onoff", "onda", 3)})
        self.assertEqual((p.controllore, p.scenario, p.ripetizione), ("onoff", "onda", 3))

    def test_prova_libera(self):
        p = R.identifica(Path("2026-12-05_m4-pid_01.csv.gz"))
        self.assertEqual((p.controllore, p.scenario, p.ripetizione), ("m4-pid", "libera", 1))

    def test_indice_letto_dalla_cartella(self):
        with tempfile.TemporaryDirectory() as d:
            with (Path(d) / "campagna_indice.csv").open("w", encoding="utf-8", newline="") as f:
                w = csv.writer(f)
                w.writerow(["ora", "prova", "controllore", "scenario", "ripetizione", "csv", "partenza_assestata",
                            "safe"])
                w.writerow(["10:00:00", "x", "pid", "colpetto", 2, "a.csv", 1, 0])
            self.assertEqual(R.leggi_indice(Path(d)), {"a.csv": ("pid", "colpetto", 2)})


class Verdetti(unittest.TestCase):
    def test_rms_incompleto_con_meno_di_tre_quote(self):
        r = M.riassunto(campioni([(40, 0.07, rumore)]))
        v = R.verdetto_rms([r])
        self.assertIsNone(v.superato)
        self.assertIn("incompleto", v.valore)

    def test_rms_superato_su_tre_quote(self):
        r = M.riassunto(campioni([(40, 0.04, rumore), (40, 0.07, rumore), (40, 0.10, rumore)]))
        v = R.verdetto_rms([r])
        self.assertTrue(v.superato)
        self.assertAlmostEqual(v.peggiore, 2 / math.sqrt(2), places=1)

    def test_rms_peggiore_fra_le_ripetizioni(self):
        buona = M.riassunto(campioni([(40, 0.04, rumore), (40, 0.07, rumore), (40, 0.10, rumore)]))
        cattiva = M.riassunto(campioni([(40, 0.04, lambda tl: 0.007), (40, 0.07, rumore), (40, 0.10, rumore)]))
        v = R.verdetto_rms([buona, cattiva])
        self.assertFalse(v.superato)
        self.assertAlmostEqual(v.peggiore, 7.0, places=1)

    def test_gradino_di_5_cm(self):
        r = M.riassunto(campioni([(20, 0.05, lambda tl: 0.0), (40, 0.10, gradino)]))
        a = R.verdetto_assestamento([r])
        s = R.verdetto_sovraelongazione([r])
        self.assertTrue(a.superato)
        self.assertLess(a.peggiore, 10)
        self.assertTrue(s.superato)
        self.assertGreater(s.peggiore, 0)

    def test_gradini_piccoli_non_contano(self):
        r = M.riassunto(campioni([(20, 0.07, lambda tl: 0.0), (40, 0.08, lambda tl: 0.0)]))
        self.assertIsNone(R.verdetto_assestamento([r]).superato)
        self.assertEqual(R.verdetto_assestamento([r]).valore, "—")

    def test_niente_dati_niente_verdetto(self):
        self.assertEqual(R.verdetto_disturbo([]), R.Verdetto("—", None, None, 0))
        self.assertEqual(R.verdetto_tracking([]).valore, "—")


class Tabella(unittest.TestCase):
    def test_controllori_in_ordine_fisso_e_una_riga_per_criterio(self):
        prove = [R.Prova(Path(f"{c}.csv"), c, "quote", 1) for c in ("onoff", "zeta", "cascata")]
        r = M.riassunto(campioni([(40, 0.04, rumore), (40, 0.07, rumore), (40, 0.10, rumore)]))
        righe, esiti = R.tabella_criteri(prove, {p.percorso: r for p in prove})
        self.assertIn("PID in cascata | On-Off | zeta", righe[0])
        self.assertEqual(len(righe), 2 + len(R.CRITERI) + 1)
        self.assertTrue(esiti["rms", "cascata"].superato)
        self.assertIsNone(esiti["assestamento", "onoff"].superato)    # scenario «quote»: niente gradini

    def test_colori_seguono_il_controllore(self):
        self.assertEqual(R.colori(["pid", "cascata"]), R.colori(["cascata", "pid"]))
        self.assertEqual(R.colori(["pid"])["pid"], R.COLORI["pid"])


class Rapporto(unittest.TestCase):
    def test_da_cartella_a_tabella_e_figure(self):
        with tempfile.TemporaryDirectory() as d:
            cartella = Path(d)
            for c in ("cascata", "pid"):
                scrivi_csv(cartella / f"2026-12-10_campagna_{c}_quote_r1_01.csv",
                           campioni([(40, 0.04, rumore), (40, 0.07, rumore), (40, 0.10, rumore)]))
                scrivi_csv(cartella / f"2026-12-10_campagna_{c}_gradino_r1_01.csv",
                           campioni([(20, 0.05, lambda tl: 0.0), (40, 0.10, gradino)]))
            self.assertEqual(R.main([str(cartella), "--tutte"]), 0)
            testo = (cartella / "criteri.md").read_text(encoding="utf-8")
            self.assertIn("| RMS di quota a regime | < 5 mm su 3 quote | ✅", testo)
            figure = {p.name for p in (cartella / "figure").iterdir()}
            self.assertTrue({"criteri.png", "scenario_quote.png", "scenario_gradino.png"} <= figure)
            self.assertEqual(len([f for f in figure if f.startswith("prova_")]), 4)


if __name__ == "__main__":
    unittest.main()
