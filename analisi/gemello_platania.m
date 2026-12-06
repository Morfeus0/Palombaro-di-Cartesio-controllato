%% Gemello alle condizioni del banco di Platania e campagna finale simulata (6 dicembre 2026, Claude)
% Il gemello non lineare (analisi/palombaro.slx) con quello che si è misurato il 5 dicembre:
%   - stanza 93 661 Pa, P1 ritarato con p0 = 93 265 Pa, circuito chiuso a 86°, limiti del servo 26–156;
%   - pendenza 31 Pa/° nei gradini della 4.4: con V_eff = 446 ml (escursione 26→156 di 3,62 kPa) è Ks = 0,148 ml/°;
%   - servo: gioco 2,3° (A5); il comando sale con la rampa del firmware (200°/s), il servo parte 0,06 s dopo e
%     si muove al più a 80°/s: identificati sui quattro gradini di ±391 Pa della 4.4 (simulazione dell'anello della
%     pressione con PI, rampa, ritardo, velocità e gioco: errore quadratico medio 26 Pa; con anche una costante di
%     tempo di 0,08 s si scende a 18 Pa, ma il gemello non ha quel blocco);
%   - perdita: il 98,9 % resta dopo 10 minuti (A5), costante di tempo circa 15 ore;
%   - PI della pressione 0,03 / 0,2; telecamera a 30 fps, anello esterno a 30 Hz, ritardo stimato 175 ms.
% Parte 1 (validazione): le prove vere del 5 dicembre, da confrontare con dati/2026-12-05/ (pc/analisi_f4.py).
% Parte 2 (campagna): cascata, PID su un anello e On-Off sugli scenari di pc/campagna.py, uno per file, con il
% nome che capisce pc/rapporto_finale.py. Il colpetto non c'è (serve una spinta sulla velocità): c'è la bottiglia
% schiacciata, 3 ml per 2 s (circa +630 Pa).
% Uscita: analisi/gemello-f4/platania/*.csv.gz; poi
%   .venv/bin/python pc/rapporto_finale.py analisi/gemello-f4/platania --tutte
% Uso:  matlab -batch "run('analisi/gemello_platania.m')" < /dev/null > analisi/gemello_platania.txt 2>&1

cartella = fileparts(mfilename('fullpath'));
if isempty(cartella), cartella = fullfile(pwd, 'analisi'); end
addpath(cartella);
run(fullfile(cartella, 'parametri_gemello.m'));
load_system(fullfile(cartella, 'palombaro.slx'));
uscita = fullfile(cartella, 'gemello-f4', 'platania');
if ~exist(uscita, 'dir'), mkdir(uscita); end

%% Banco del 5 dicembre
p_atm = 93661;  p0_ = 93265;  pb_ = p0_ + rho_g*H_bolla;  p0_ff = p0_;
Veff = 446;  Ks = 31*Veff/p_atm;  u_chiusura = 86;  u_min_ = 26;  u_max_ = 156;
gioco_servo = 2.3;  ritardo_servo = 0.06;  vel_servo = 200;  vel_vera = 80;    % rampa del firmware, servo vero
tau_perdita = 600/(-log(0.989));
Kp_p = 0.03;  Ki_p = 0.2;
T_camera = 1/30;  Ts_h = 1/30;  ritardo_camera = 0.175;
rumore_on = 1;  modo_controllo = 1;  modo_pressione = 0;  N_h = 10;  N_u = 10;  K_G = 30.2;
dp_max = 2000;  isteresi = 0.005;  dp_onoff = 1000;

% angolo del servo che dà la pressione p (Boyle: p·(V_eff − Ks·(u − u_chiusura)) = p_atm·V_eff)
angolo = @(p) u_chiusura + Veff*(1 - p_atm/p)/Ks;
cm = 0.01;

%% Parte 1: le prove del 5 dicembre
% 4.4: anello esterno spento, gradini della pressione voluta fra p0 + ρg·1 cm e p0 + ρg·5 cm (±391 Pa), P1 sul fondo
% 4.5: da 5 a 10 cm, PID (M4) e PD
validazione = {
  % nome, durata, h0, quota voluta, modo_esterno, Kp, Ki, Kd (Pa/m …), modo_anello
  '4-4_pi-k03-i02', 50, 0,     @(t) cm*(1 + 4*(t >= 9 & t < 17) + 4*(t >= 25 & t < 33) + 4*(t >= 41)), 1, 0, 0, 0, 0
  '4-5_m4-pid',     90, 5*cm,  @(t) cm*(5 + 5*(t >= 2)),  1, 47500, 1190, 40000, 0
  '4-5_m4-pd',      90, 5*cm,  @(t) cm*(5 + 5*(t >= 2)),  1, 47500, 0,    40000, 0
};
for i = 1:size(validazione, 1)
    [nome, Tfine, h0_, h_rif, modo_esterno, Kp_h, Ki_h, Kd_h, modo_anello] = validazione{i, :};
    out = prova(h_rif, Tfine, h0_, zeros(0, 2), angolo, p0_ff, rho_g);
    scrivi_csv(fullfile(uscita, ['gemello_' nome '.csv']), out, nome, Tfine, ritardo_camera, [Inf Inf]);
    fprintf('%s: fatto\n', nome);
end

%% Parte 2: la campagna nel gemello
% controllori come in pc/campagna.py: cascata con i guadagni della M4, PID su un anello con K,U = guadagni / K,G,
% On-Off ±5 mm, ±1000 Pa
controllori = {
  % nome, modo_esterno, modo_anello, Kp, Ki, Kd (Pa/m … per la cascata, °/m … per il PID su un anello)
  'cascata', 1, 0, 47500, 1190, 40000
  'pid',     1, 1, 47500/K_G, 1190/K_G, 40000/K_G
  'onoff',   0, 0, 0, 0, 0
};
schiaccia = [20 3; 22 0];                             % [t, ml]: 3 ml dal secondo 20 al 22
scenari = {
  % nome, durata, h0, quota voluta, disturbo, secondi in TRACKING (da, a)
  'quote',     120, 4*cm, @(t) cm*(4 + 3*(t >= 40) + 3*(t >= 80)), zeros(0, 2), [Inf Inf]
  'gradino',    70, 4.5*cm, @(t) cm*(4.5 + 5*(t >= 30)),           zeros(0, 2), [Inf Inf]
  'onda',      130, 7*cm, @(t) cm*(7 + 3*sin(2*pi*max(t - 5, 0)/40).*(t >= 5 & t < 125)), zeros(0, 2), [5 125]
  'schiaccia',  60, 7*cm, @(t) cm*(7 + 0*t),                       schiaccia, [Inf Inf]
};
for i = 1:size(controllori, 1)
    [cnome, modo_esterno, modo_anello, a, b, c] = controllori{i, :};
    if modo_anello == 1
        Kp_u = a;  Ki_u = b;  Kd_u = c;  Kp_h = 0;  Ki_h = 0;  Kd_h = 0;
    else
        Kp_h = a;  Ki_h = b;  Kd_h = c;
    end
    for j = 1:size(scenari, 1)
        [snome, Tfine, h0_, h_rif, disturbo, tracking] = scenari{j, :};
        out = prova(h_rif, Tfine, h0_, disturbo, angolo, p0_ff, rho_g);
        nome = sprintf('campagna_%s_%s_r1', cnome, snome);
        scrivi_csv(fullfile(uscita, ['gemello_' nome '_01.csv']), out, nome, Tfine, ritardo_camera, tracking);
        fprintf('%s: fatto\n', nome);
    end
end
%% Parte 3: ampiezza dell'On-Off (in pc/campagna.py ±1000 Pa, scelti il 10 novembre a 60 fps)
% Scenario «quote» con ±300, ±500, ±700 Pa; isteresi sempre 5 mm. Cartella a parte, per non mischiarle alla campagna.
uscita_onoff = fullfile(uscita, 'onoff');
if ~exist(uscita_onoff, 'dir'), mkdir(uscita_onoff); end
modo_esterno = 0;  modo_anello = 0;
[~, Tfine, h0_, h_rif, disturbo, tracking] = scenari{1, :};
for ampiezza = [300 500 700]
    dp_onoff = ampiezza;
    out = prova(h_rif, Tfine, h0_, disturbo, angolo, p0_ff, rho_g);
    nome = sprintf('campagna_onoff%d_quote_r1', ampiezza);
    scrivi_csv(fullfile(uscita_onoff, ['gemello_' nome '_01.csv']), out, nome, Tfine, ritardo_camera, tracking);
    fprintf('%s: fatto\n', nome);
end
close_system('palombaro', 0);
fprintf('Salvati in analisi/gemello-f4/platania/\n');

%% Funzioni
function out = prova(h_rif, Tfine, h0, disturbo, angolo, p0_ff, rho_g)
    % parte ferma all'equilibrio della quota iniziale: servo all'angolo giusto, integratori lì (come al banco, dove
    % la CALIBRAZIONE e l'HOLD portano il servo all'equilibrio prima di ogni prova)
    t_in = (0:0.01:Tfine)';
    href_in = h_rif(t_in);
    d_in = zeros(size(t_in));
    for k = 1:size(disturbo, 1)
        d_in(t_in >= disturbo(k, 1)) = disturbo(k, 2);
    end
    p_avvio = p0_ff + rho_g*h0;
    u0 = angolo(p_avvio);
    assignin('base', 't_in', t_in);  assignin('base', 'href_in', href_in);  assignin('base', 'd_in', d_in);
    assignin('base', 'h0_', h0);  assignin('base', 'v0_', 0);  assignin('base', 'Tfine', Tfine);
    assignin('base', 'u0_ctrl', u0);  assignin('base', 'p_avvio', p_avvio);
    assignin('base', 'u_in', u0*ones(size(t_in)));  assignin('base', 'p_in', p_avvio*ones(size(t_in)));
    out = sim('palombaro', 'SrcWorkspace', 'base');
end

function scrivi_csv(percorso, out, nome, Tfine, ritardo, tracking)
    % una riga ogni 10 ms come le T del firmware; stato T nei secondi di TRACKING, H altrove
    t = (0:0.01:Tfine - 0.01)';
    prima = @(s) interp1(s.Time, s.Data(:), t, 'previous', 'extrap');
    p = round(prima(out.p_mis));  u = round(10*prima(out.u_cmd));  pr = round(prima(out.p_voluta));
    h = round(1e4*max(prima(out.h_mis), 0));  hr = round(1e4*prima(out.h_rif_out));
    f = fopen(percorso, 'w');
    fprintf(f, '# esperimento: gemello %s (condizioni del banco di Platania, 5 dicembre)\n', nome);
    fprintf(f, '# parametri: analisi/gemello_platania.m, durata=%d\n', Tfine);
    fprintf(f, '# firmware: gemello Simulink, protocollo 1\n');
    fprintf(f, 't_mac,seq,t_esp_ms,p_pa,u_decimi,stato,quota_dmm,eta_quota_ms,vista,p_rif_pa,quota_rif_dmm\n');
    for k = 1:numel(t)
        stato = 'H';
        if t(k) >= tracking(1) && t(k) < tracking(2), stato = 'T'; end
        fprintf(f, '%.3f,%d,%d,%d,%d,%s,%d,%d,0,%d,%d\n', 1000 + t(k), k, round(1000*t(k)), p(k), u(k), stato, ...
                h(k), round(1000*ritardo), pr(k), hr(k));
    end
    fclose(f);
    gzip(percorso);  delete(percorso);
end
