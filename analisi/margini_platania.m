%% Margini e guadagni con il supporto stampato, a Platania (6 dicembre 2026, Claude, lontano dal banco)
% Aggiorna analisi/robustezza_quota.m con quello che si è misurato il 5 dicembre:
%   - pendenza comando → pressione 30,2 Pa/° (A4–A5, pc/scala_pressione.py), gioco circa 2,3°;
%   - PI della pressione 0,03 °/Pa, 0,2 °/(Pa·s) (4.4: gradini di ±391 Pa in 0,17–0,20 s, 5–9 %);
%   - P1 ritarato a Platania: p0 = 93 265 Pa con la stanza a 93 661 Pa;
%   - telecamera a 30 fps invece di 60 (ritardo stimato: vedi sotto).
% E in più rispetto a robustezza_quota.m: il gradino di quota con il feedforward p0 + ρg·h_rif, come nel firmware
% (senza, il modello lineare dava 63 % di sovraelongazione contro il 17 % misurato), e il PID su un anello (K,U).
%
% Modello lineare intorno all'equilibrio (analisi/parametri_gemello.m):
%   h = G_hp·p,  G_hp = −b_p/(m_eff s² + c s − k)   (P1: più pressione, più giù; polo instabile)
%   p = G_pu·u,  G_pu = K_pu e^(−θ s)/(τ s + 1)   (servo e aria, identificati sui gradini della 4.4 del 5 dicembre:
%                comandato il gradino, la pressione resta ferma circa 0,10 s e poi sale dal 10 al 95 % in circa
%                0,07 s; θ = 0,09 s comprende il ciclo di ritardo del comando, τ = 0,035 s)
%   cascata:     p_voluta = ρg·r + C(s)·(D·h − r),  u = PI(p_voluta − p)
%   un anello:   u = ρg·r/K_G + C_u(s)·(D·h − r),   con C_u = C/K_G a parità di guadagno d'anello
%   D = e^(−Td s): ritardo della telecamera più mezzo periodo dell'anello esterno.
% Uso:  matlab -batch "run('analisi/margini_platania.m')" < /dev/null > analisi/margini_platania.txt 2>&1   (mai in una pipe)

cartella = fileparts(mfilename('fullpath'));
if isempty(cartella), cartella = fullfile(pwd, 'analisi'); end
run(fullfile(cartella, 'parametri_gemello.m'));
s = tf('s');

%% Banco del 5 dicembre
p_stanza = 93661;  p0 = 93265;                       % Pa
K_pu = 31;                                           % Pa/°: 30,7–32,1 nei gradini della 4.4 (retta 26–156: 30,2)
K_G = 30.2;                                          % Pa/°, pendenza data al firmware per il PID su un anello
Kp_pi = 0.03;  Ki_pi = 0.2;                          % PI della pressione al banco
pb = p0 + rho_g*H_bolla;
k = rho_g^2*Vb_/pb;  bp = rho_g*Vb_/pb;
G_hp = -bp/(meff_*s^2 + c_*s - k);
G_s = 1/(0.035*s + 1)*exp(-0.09*s);                  % servo identificato (vedi in cima)
G_pu = K_pu*G_s;
PI_p = Kp_pi + Ki_pi/s;
T_in = feedback(pade(PI_p*G_pu, 3), 1);
fps = [60 30];
% ritardo dalla scena all'ESP32: 156 ms misurati a 60 fps (2.6); a 30 fps l'immagine aspetta in media mezzo periodo
% in più (circa 8 ms) e l'esposizione è più lunga: stima 175 ms, da misurare nella 5.6
ritardi = [0.156 0.175];

fprintf('Banco del 5 dicembre: stanza %.0f Pa, p0 %.0f Pa, K_pu %.1f Pa/°, polo instabile %.3f rad/s\n\n', ...
        p_stanza, p0, K_pu, max(real(pole(G_hp))));

%% 1. Anello della pressione: il modello contro la 4.4
[~, pm_in] = margin(PI_p*G_pu);
info = stepinfo(T_in, 'SettlingTimeThreshold', 0.10);
fprintf('1. PI della pressione %.2f / %.1f: margine di fase %.0f°, gradino: assestamento (±10 %%) %.2f s, ', ...
        Kp_pi, Ki_pi, pm_in, info.SettlingTime);
fprintf('sovraelongazione %.0f %%\n   misurato il 5 dicembre: 0,17–0,20 s, 5–9 %%\n\n', info.Overshoot);

%% 2. Anello della quota: le prove della 4.5 nel modello lineare
prove = {'PID (4.5, M4)', 475, 11.9, 400;  'PD (4.5)', 475, 0, 400};
misure = {'5,5 s / 17 %', '5,2 s / 21 %'};
fprintf('2. Gradino di quota 5 → 10 cm con il feedforward, cascata (guadagni in Pa/cm, Pa/(cm·s), Pa·s/cm, N = 10)\n');
fprintf('%-16s %5s | %8s %8s %9s %9s | %s\n', 'prova', 'fps', 'PM', 'GM', 'sovrael.', 'assest.', 'misurato (assest. / sovrael.)');
for i = 1:size(prove, 1)
    C = pid_quota(prove{i, 2}, prove{i, 3}, prove{i, 4}, s);
    for j = 1:2
        [pm, gm, os, ts] = cascata(G_hp, T_in, C, ritardi(j) + 0.5/fps(j), rho_g);
        fprintf('%-16s %5d | %7.0f° %6.1fdB %8.0f%% %8.1fs | %s\n', prove{i, 1}, fps(j), pm, gm, os, ts, misure{i});
    end
end
fprintf('\n');

%% 3. Ricerca dei guadagni della cascata a 30 fps (griglia intorno a quelli della M4)
% Requisiti: margine di fase ≥ 35°, di guadagno ≥ 6 dB, sovraelongazione < 15 %, assestamento (±5 mm) < 8 s;
% tra quelli che passano, il più piccolo errore massimo con la bottiglia schiacciata (630 Pa per 2 s, cioè 3 ml).
Td30 = ritardi(2) + 0.5/30;
dist = 630;  durata_dist = 2;
t = (0:0.01:40)';  impulso = dist*(t >= 1 & t < 1 + durata_dist);
risultati = [];
for Kp = [350 400 475 550 625]
    for Kd = [300 400 500 600]
        for Ki = [0 6 11.9 20]
            C = pid_quota(Kp, Ki, Kd, s);
            [pm, gm, os, ts] = cascata(G_hp, T_in, C, Td30, rho_g);
            if ~(pm >= 35 && gm >= 6 && os < 15 && ts < 8), continue; end
            e_max = picco_disturbo(G_hp, T_in, PI_p, G_pu, C, Td30, t, impulso, 'cascata');
            risultati(end + 1, :) = [Kp Ki Kd pm gm os ts e_max]; %#ok<AGROW>
        end
    end
end
fprintf('3. Cascata a 30 fps: %d combinazioni passano i requisiti; le migliori per la bottiglia schiacciata:\n', ...
        size(risultati, 1));
fprintf('%6s %6s %6s | %6s %7s %8s %8s | %s\n', 'Kp', 'Ki', 'Kd', 'PM', 'GM', 'sovrael.', 'assest.', 'quota max col disturbo');
if ~isempty(risultati)
    risultati = sortrows(risultati, [8 -4]);
    for r = risultati(1:min(6, end), :)'
        fprintf('%6.0f %6.1f %6.0f | %5.0f° %5.1fdB %7.0f%% %7.1fs | %.1f mm\n', r(1), r(2), r(3), r(4), r(5), ...
                r(6), r(7), 1000*r(8));
    end
end
C_m4 = pid_quota(475, 11.9, 400, s);
e_m4 = picco_disturbo(G_hp, T_in, PI_p, G_pu, C_m4, Td30, t, impulso, 'cascata');
fprintf('(guadagni della M4, 475 / 11,9 / 400: %.1f mm)\n\n', 1000*e_m4);

%% 4. PID su un anello (K,U) con K,G = 30,2: stessi guadagni d'anello divisi per K_G
fprintf('4. PID su un anello, K,G = %.1f Pa/° (guadagni in °/cm, °/(cm·s), °·s/cm)\n', K_G);
fprintf('%-28s %5s | %7s %7s %8s %8s | %s\n', 'guadagni', 'fps', 'PM', 'GM', 'sovrael.', 'assest.', ...
        'quota max col disturbo');
candidati = {475 11.9 400; 400 11.9 400; 475 20 500};
for i = 1:size(candidati, 1)
    [Kp, Ki, Kd] = candidati{i, :};
    C = pid_quota(Kp, Ki, Kd, s);
    for j = 1:2
        Td = ritardi(j) + 0.5/fps(j);
        % il firmware calcola l'angolo con K,G: il guadagno d'anello vero è C·K_pu/K_G
        [pm, gm, os, ts] = un_anello(G_hp, G_s*K_pu/K_G, C, Td, rho_g);
        e = picco_disturbo(G_hp, T_in, PI_p, G_s*K_pu/K_G, C, Td, t, impulso, 'un anello');
        fprintf('K,U,%5.2f,%5.3f,%5.2f,10      %5d | %6.0f° %5.1fdB %7.0f%% %7.1fs | %.1f mm\n', Kp/K_G, ...
                Ki/K_G, Kd/K_G, fps(j), pm, gm, os, ts, 1000*e);
    end
end
fprintf('\nPM, GM: margini di fase e di guadagno; sovraelongazione e assestamento (±5 mm su 5 cm) del gradino lineare;\n');
fprintf('quota max col disturbo: errore massimo di quota quando la bottiglia viene schiacciata (+630 Pa per 2 s).\n');

%% Funzioni
function C = pid_quota(Kp, Ki, Kd, s)
    % guadagni del firmware (Pa/cm …) → Pa/m, derivata filtrata con N = 10
    C = 100*(Kp + Ki/s + Kd*s/(1 + s/10));
end

function [pm, gm, os, ts] = cascata(G_hp, T_in, C, Td, rho_g)
    D = pade(exp(-Td*tf('s')), 3);
    L = -G_hp*T_in*C*D;
    [gm, pm] = margin(L);  gm = 20*log10(gm);
    H = minreal(G_hp*T_in*(rho_g - C)/(1 + L), 1e-6);
    [os, ts] = gradino(H);
end

function [pm, gm, os, ts] = un_anello(G_hp, G_rel, C, Td, rho_g)
    % G_rel: servo e aria divisi per K_G (senza unità), perché C è in Pa/m come nella cascata
    D = pade(exp(-Td*tf('s')), 3);
    G = pade(G_rel, 3);
    L = -G_hp*G*C*D;
    [gm, pm] = margin(L);  gm = 20*log10(gm);
    H = minreal(G_hp*G*(rho_g - C)/(1 + L), 1e-6);
    [os, ts] = gradino(H);
end

function [os, ts] = gradino(H)
    % gradino di 5 cm: sovraelongazione e assestamento entro ±5 mm (10 %); NaN se instabile
    if ~isstable(H), os = NaN;  ts = NaN;  return; end
    info = stepinfo(H, 'SettlingTimeThreshold', 0.10);
    os = info.Overshoot;  ts = info.SettlingTime;
end

function e_max = picco_disturbo(G_hp, T_in, PI_p, G_x, C, Td, t, dp, schema)
    % la bottiglia schiacciata aggiunge dp alla pressione; nella cascata il PI la vede subito, nell'altro schema no.
    % G_x: servo e aria (Pa/°) per la cascata, servo diviso per K_G (senza unità) per il PID su un anello
    s = tf('s');
    D = pade(exp(-Td*s), 3);
    G = pade(G_x, 3);
    if strcmp(schema, 'cascata')
        S_in = feedback(1, pade(PI_p*G_x, 3));           % pressione che resta con il PI acceso
        H = minreal(G_hp*S_in/(1 - G_hp*T_in*C*D), 1e-6);
    else
        H = minreal(G_hp/(1 - G_hp*G*C*D), 1e-6);
    end
    if ~isstable(H), e_max = Inf;  return; end
    e_max = max(abs(lsim(H, dp, t)));
end
