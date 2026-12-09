"""Test di pc/campagna.py (storia E1, 6.1): piano delle prove, sequenza dei comandi, lettura del registro.

Uso: .venv/bin/python -m unittest tests/test_campagna.py
"""
import json
import shutil
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pc"))
import campagna as C  # noqa: E402
from comanda import prepara  # noqa: E402
from protocollo import componi  # noqa: E402


class Piano(unittest.TestCase):
    def test_ripetizioni_esterne_e_controllori_alternati(self):
        # prima tutte le prove della ripetizione 1, poi della 2: la deriva del banco (P1 che si appesantisce,
        # temperatura) pesa uguale su tutti i controllori
        p = C.piano(["cascata", "pid"], ["quote", "gradino"], 2)
        self.assertEqual(len(p), 8)
        self.assertEqual([x.ripetizione for x in p], [1, 1, 1, 1, 2, 2, 2, 2])
        self.assertEqual([x.controllore for x in p[:2]], ["cascata", "pid"])
        self.assertEqual(p[0].nome, "campagna_cascata_quote_r1_tau2000ms")

    def test_prefiltro_mandato_sempre_e_nel_nome_solo_se_acceso(self):
        self.assertEqual(C.piano(["cascata"], ["gradino"], 1)[0].prefiltro, 2.0)   # decisa da Gabriele il 7 dic
        spento = C.piano(["cascata"], ["gradino"], 1, 0.0)[0]
        self.assertEqual(C.comandi(spento)[-2], "K,F,0")            # un τ rimasto da prima non vale
        self.assertEqual(spento.nome, "campagna_cascata_gradino_r1")
        acceso = C.piano(["cascata"], ["gradino"], 1, 1.5)[0]
        self.assertEqual(C.comandi(acceso), [*C.CONTROLLORI["cascata"], "K,F,1.5", "K,A,1"])
        self.assertEqual(acceso.nome, "campagna_cascata_gradino_r1_tau1500ms")
        prepara(C.comandi(acceso)[-2])                              # valido per comanda.py

    def test_filtro_alfa_beta_spento_di_base_mandato_sempre(self):
        spento = C.piano(["pid"], ["spinta"], 1)[0]
        self.assertEqual(spento.alfa, 1.0)                          # 0.3.4: spento finché Gabriele non decide
        self.assertEqual(C.comandi(spento)[-1], "K,A,1")            # un α rimasto da una prova prima non vale
        self.assertNotIn("_a", spento.nome.split("_tau")[-1])
        acceso = C.piano(["pid"], ["spinta"], 1, 2.0, 0.5)[0]
        self.assertEqual(C.comandi(acceso)[-1], "K,A,0.5")
        self.assertEqual(acceso.nome, "campagna_pid_spinta_r1_tau2000ms_a50")
        prepara(C.comandi(acceso)[-1])                              # valido per comanda.py
        for alfa in (0.0, -0.2, 1.1):
            with self.assertRaises(ValueError):
                C.piano(["pid"], ["spinta"], 1, 2.0, alfa)

    def test_prefiltro_fuori_limiti(self):
        for tau in (-1.0, 11.0):
            with self.assertRaises(ValueError):
                C.piano(["cascata"], ["gradino"], 1, tau)

    def test_nomi_sconosciuti(self):
        with self.assertRaises(ValueError):
            C.piano(["pi"], ["quote"], 1)
        with self.assertRaises(ValueError):
            C.piano(["cascata"], ["rampa"], 1)


class Guadagni(unittest.TestCase):
    """Guadagni del 6 dicembre (analisi/guadagni-platania.md): il confronto della 5.2 cambia solo lo schema."""

    @staticmethod
    def valori(controllore: str, comando: str) -> list[float]:
        riga = next(r for r in C.CONTROLLORI[controllore] if r.startswith(comando + ","))
        return [float(x) for x in riga.split(",")[2:]]

    def test_pid_su_un_anello_quello_prudente_del_7_dicembre(self):
        # Gabriele, 7 dic: K,U più prudente (44°); integrale e derivata come K,Z / K,G, proporzionale più basso
        kz = self.valori("cascata", "K,Z")
        (kg,) = self.valori("pid", "K,G")
        ku = self.valori("pid", "K,U")
        self.assertEqual(ku, [13.25, 0.394, 13.25, 10.0])
        self.assertLess(ku[0], kz[0] / kg)
        for z, u in zip(kz[1:3], ku[1:3]):
            self.assertAlmostEqual(u, z / kg, delta=0.01 * z / kg)
        self.assertEqual(C.CONTROLLORI["pid44"], C.CONTROLLORI["pid"])

    def test_pi_della_pressione_del_5_dicembre(self):
        for controllore in ("cascata", "onoff"):
            self.assertEqual(self.valori(controllore, "K,P"), [0.03, 0.2])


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

    def test_spinta_sempre_uguale_dal_firmware(self):
        # 5.2, strada A (7 dic): il disturbo lo dà la scheda (D, firmware 0.3.3), non la mano
        passi = C.SCENARI["spinta"].passi
        self.assertEqual(passi, ((20, "D,150,2000"),))
        self.assertEqual(prepara(passi[0][1]).split("*")[0], "$D,150,2000")


def adesso(spostamento_s: float = 0.0) -> str:
    t = time.time() + spostamento_s
    return time.strftime("%H:%M:%S", time.localtime(t)) + f".{int(t % 1 * 1000):03d}"


def riga_registro(ora: str, corpo: str) -> str:
    return f"{ora} {componi(corpo)}\n"


class Registro(unittest.TestCase):
    def test_stato_dall_ultima_riga_t_valida(self):
        testo = (riga_registro("14:08:21.292", "T,39410,394230,93665,910,H,95000,0.0,0.0,2102")
                 + riga_registro("14:08:21.302", "C,1,394240,700,690,1,2,3")
                 + riga_registro("14:08:21.312", "T,39412,394250,93660,912,T,95010,0.0,0.0,2102")
                 + "14:08:21.32")
        self.assertEqual(C.ultimo_stato(testo), "T")

    def test_riga_rovinata_saltata(self):
        # il controllo non torna (lettera cambiata): vale la riga valida prima
        buona = riga_registro("14:08:21.292", "T,39410,394230,93665,910,H,95000,0.0,0.0,2102")
        rovinata = riga_registro("14:08:21.302", "T,39411,394240,93665,910,H,95000,0.0,0.0,2102").replace(",H,", ",M,")
        self.assertEqual(C.ultimo_stato(buona + rovinata), "H")

    def test_nessuna_riga_t(self):
        self.assertIsNone(C.ultimo_stato("# palombaro 0.3.1\n"))


class BancoFermo(unittest.TestCase):
    """Se il ponte o la scheda si fermano, la campagna si ferma invece di andare avanti con dati vecchi."""

    def setUp(self):
        self.cartella = Path(tempfile.mkdtemp()) / "2026-12-05"
        (self.cartella / "telecamera").mkdir(parents=True)
        self.registro = self.cartella / "2026-12-05_bridge.log"
        self.registro.write_text(riga_registro(adesso(), "T,1,2,93665,910,H,95000,0.0,0.0,2102"), encoding="utf-8")
        self.banco = C.Banco(self.cartella, None)

    def tearDown(self):
        shutil.rmtree(self.cartella.parent)

    def test_registro_fresco(self):
        self.assertEqual(self.banco.stato(), "H")

    def test_registro_fermo(self):
        self.registro.write_text(riga_registro(adesso(-10), "T,1,2,93665,910,H,95000,0.0,0.0,2102"), encoding="utf-8")
        with self.assertRaises(C.Fermata):
            self.banco.stato()

    def test_righe_del_ponte_non_contano_come_scheda_viva(self):
        # il ponte scrive ancora «# inviato…» ma la scheda tace da 10 s: il file è recente, la scheda no
        self.registro.write_text(riga_registro(adesso(-10), "T,1,2,93665,910,H,95000,0.0,0.0,2102")
                                 + f"{adesso()} # inviato: $B*00\n", encoding="utf-8")
        with self.assertRaises(C.Fermata):
            self.banco.stato()

    def test_registro_che_non_esiste(self):
        self.registro.unlink()
        with self.assertRaises(C.Fermata):
            self.banco.stato()

    def test_registro_senza_righe_t(self):
        self.registro.write_text("# palombaro 0.3.1\n", encoding="utf-8")
        with self.assertRaises(C.Fermata):
            self.banco.stato()

    def test_p0_dell_ultima_calibrazione_dopo_la_richiesta(self):
        d = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, d)
        banco = C.Banco(d, d / "registro.log")
        vecchia, nuova = adesso(-120), adesso(-3)
        banco.registro.write_text(f"{vecchia} # calibrazione fatta: p0 = 93707 Pa\n"
                                  f"{nuova} # calibrazione fatta: p0 = 93912 Pa\n", encoding="utf-8")
        self.assertEqual(banco.ultimo_p0(time.time() - 10), 93912)
        self.assertIsNone(banco.ultimo_p0(time.time()))        # chiesta adesso: quella di 3 s fa è vecchia

    def test_quota_vecchia_non_vale(self):
        stato = self.cartella / "telecamera" / "stato.json"
        marcatore = {"trovato": True, "quota_mm": 70.0}
        stato.write_text(json.dumps({"t": time.time(), "fps": 58.7, "marcatore": {**marcatore, "fps": 58.0}}),
                         encoding="utf-8")
        self.assertEqual(self.banco.quota_mm(), 70.0)
        stato.write_text(json.dumps({"t": time.time() - 5, "fps": 58.7, "marcatore": {**marcatore, "fps": 58.0}}),
                         encoding="utf-8")
        self.assertIsNone(self.banco.quota_mm())
        # telecamera.py vivo ma senza fotogrammi recenti (fps 0): l'ultima posizione di P1 non è più vera
        stato.write_text(json.dumps({"t": time.time(), "fps": 0.0, "marcatore": {**marcatore, "fps": 58.0}}),
                         encoding="utf-8")
        self.assertIsNone(self.banco.quota_mm())


if __name__ == "__main__":
    unittest.main()
