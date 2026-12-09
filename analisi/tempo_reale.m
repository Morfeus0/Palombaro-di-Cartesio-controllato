%% 5.6 · Effetto dei ritardi misurati sul margine di fase (7 dicembre 2026, Claude)
% Ritardi dalla scena al controllore (pc/tempo_reale.py sul registro del 7 dicembre):
%   scena → programma 156 ms (pc/latenza.py) + età della quota all'ESP32 (mediana 3 ms, 95° perc. 4 ms) + attesa
%   del prossimo passo dell'anello esterno (in media 15 ms, al peggio 30 ms):
%     modello del 6 dicembre  156 + 8 (mezzo fotogramma a 60 fps)  = 164 ms
%     tipico misurato         156 + 3 + 15                         = 174 ms
%     sfavorevole misurato    156 + 4 + 30                         = 190 ms
% Il servo e l'aria (90 ms di ritardo più τ = 35 ms) sono nel modello a parte, come in margini_platania.m.
% In più: il filtro α-β sulla quota (firmware 0.3.4, K,A) a 60 fps, β = α²/(2 − α):
%   x(z)/z(z) = z·(α z + β − α) / (z² + (α + β − 2) z + 1 − α)   (guadagno 1 in continua, rampa senza errore)
% portato nel continuo con Tustin (la pulsazione di attraversamento, circa 1–2 rad/s, è molto sotto i 188 rad/s
% di Nyquist), e il margine di ritardo: quanto ritardo in più regge l'anello prima di perdere la stabilità.
% Diverso da margini_platania.m (ritardi stimati, ricerca dei guadagni): qui ritardi misurati e guadagni fissi.
% Uso:  matlab -batch "run('analisi/tempo_reale.m')" < /dev/null > analisi/tempo_reale.txt 2>&1   (mai in una pipe)

cartella = fileparts(mfilename('fullpath'));
if isempty(cartella), cartella = fullfile(pwd, 'analisi'); end
run(fullfile(cartella, 'parametri_gemello.m'));
s = tf('s');

%% Banco del 7 dicembre (Platania)
p0 = 94178;                                          % Pa, calibrazione delle 16:44
K_pu = 31;  K_G = 30.2;                              % Pa/°
Kp_pi = 0.03;  Ki_pi = 0.2;                          % PI della pressione
pb = p0 + rho_g*H_bolla;
k = rho_g^2*Vb_/pb;  bp = rho_g*Vb_/pb;
G_hp = -bp/(meff_*s^2 + c_*s - k);
G_s = 1/(0.035*s + 1)*exp(-0.09*s);
T_in = feedback(pade(Kp_pi + Ki_pi/s, 3)*pade(K_pu*G_s, 3), 1);
C_cascata = 100*(475 + 11.9/s + 400*s/(1 + s/10));                  % K,Z,475,11.9,400,10 (Pa/m)
C_un = 100*K_G*(13.25 + 0.394/s + 13.25*s/(1 + s/10));               % K,U,13.25,0.394,13.25,10 (Pa/m)
L0_cascata = -G_hp*T_in*C_cascata;                                   % anello della quota senza la telecamera
L0_un = -G_hp*pade(G_s*K_pu/K_G, 3)*C_un;

ritardi = [0.164 0.174 0.190];
nomi_ritardi = {'modello (6 dic)', 'tipico misurato', 'sfavorevole misurato'};
alfe = [1 0.7 0.5 0.3];
fps = 60;

fprintf('Anello della quota con i ritardi misurati (p0 = %.0f Pa, telecamera a %d fps)\n', p0, fps);
fprintf('%-10s %-30s %6s | %7s %7s %9s %12s\n', 'schema', 'ritardo', 'alfa', 'PM', 'GM', 'wc', 'margine rit.');
schemi = {'cascata', L0_cascata; 'un anello', L0_un};
for i = 1:size(schemi, 1)
    for j = 1:numel(ritardi)
        for a = alfe
            if a < 1 && j ~= 2, continue; end                % il filtro solo col ritardo tipico
            L = schemi{i, 2}*pade(exp(-ritardi(j)*s), 3)*filtro_ab(a, fps);
            [gm, pm, ~, wc] = margin(L);
            fprintf('%-10s %-30s %6.2f | %6.1f° %5.1fdB %6.2f r/s %9.0f ms\n', schemi{i, 1}, ...
                    sprintf('%s %3.0f ms', nomi_ritardi{j}, 1000*ritardi(j)), a, pm, 20*log10(gm), wc, ...
                    1000*deg2rad(pm)/wc);
        end
    end
end
fprintf('\nPM, GM: margini di fase e di guadagno; wc: pulsazione di attraversamento; margine rit.: ritardo in più\n');
fprintf('che porta il margine di fase a zero (PM in radianti diviso wc).\n');
fprintf('Ritardo equivalente del filtro alla pulsazione di attraversamento della cascata (ritardo tipico):\n');
[~, ~, ~, wc_c] = margin(L0_cascata*pade(exp(-ritardi(2)*s), 3));
for a = alfe(2:end)
    fase = angle(squeeze(freqresp(filtro_ab(a, fps), wc_c)));
    fprintf('  alfa %.2f: %.0f ms a %.2f rad/s\n', a, -1000*fase/wc_c, wc_c);
end

function F = filtro_ab(alfa, fps)
    % filtro α-β della posizione (Benedict–Bordner) nel continuo; alfa = 1 vuol dire spento (F = 1)
    if alfa >= 1, F = tf(1); return; end
    beta = alfa^2/(2 - alfa);
    Fz = tf([alfa, beta - alfa, 0], [1, alfa + beta - 2, 1 - alfa], 1/fps);
    F = d2c(Fz, 'tustin');
end
