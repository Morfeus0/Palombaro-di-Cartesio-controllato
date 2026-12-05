%% Robustezza dei controllori alla quota del banco (5 dicembre 2026, banco a Platania, circa 750 m)
% I guadagni sono stati scelti a Roma (stanza 101,6 kPa). In montagna cambiano due cose, entrambe per Boyle:
% - anello interno: pressione per grado di servo K_pu = Ks·p/Veff, circa il 7–8 % in meno a Platania;
% - anello esterno: P1 ritarato ha la stessa bolla all'equilibrio (la spinta deve pareggiare lo stesso peso) ma a
%   pressione più bassa, quindi la bolla cambia di più per ogni Pa: guadagno quota/pressione e polo instabile salgono.
% Si controllano i margini con i guadagni del firmware (cascata del 10 novembre) a tre quote.
% Uso:  matlab -batch "run('analisi/robustezza_quota.m')" > analisi/robustezza_quota.txt 2>&1   (mai in una pipe)

cartella = fileparts(mfilename('fullpath'));
if isempty(cartella), cartella = fullfile(pwd, 'analisi'); end
run(fullfile(cartella, 'parametri_gemello.m'));
s = tf('s');

luoghi = {'Roma (10 nov)', 'Platania (5 dic)', 'circa 1500 m'};
stanze = [101640, 93660, 85000];                      % Pa
% P1 tarato con la soglia 0,75 kPa sotto la stanza (hardware/taratura-palombaro.md), tranne a Roma: quella vera
p0s = [p0_, 93660 - 750, 85000 - 750];
PI_ = [0.02 0.4; 0.02 0.1];                           % PI di progetto e tarato al banco
Kp = 47500; Ki = 1190; Kd = 40000; N = 10;            % PID della quota del firmware, Pa/m ecc.
Td = ritardo_camera + Ts_h/2;
C_h = Kp + Ki/s + Kd*s/(1 + s/N);

fprintf('Guadagni: PID quota %.0f Pa/cm, %.1f Pa/(cm·s), %.0f Pa·s/cm, N = %d\n\n', Kp/100, Ki/100, Kd/100, N);
fprintf('%-18s %9s %9s %9s | %9s %9s | %9s %9s %9s %9s | %11s\n', 'banco', 'Pa/°', 'polo', 'k bolla', ...
        'PM PI 0,4', 'PM PI 0,1', 'PM PID', 'GM PID', 'sovrael.', 'assest.', 'PM PID (0,4)');
for i = 1:numel(stanze)
    pb = p0s(i) + rho_g*H_bolla;
    k = rho_g^2*Vb_/pb;  bp = rho_g*Vb_/pb;
    G_hp = -bp/(meff_*s^2 + c_*s - k);
    polo = max(real(pole(G_hp)));
    K_pu = Ks*stanze(i)/Veff;
    G_pu = K_pu/(0.05*s + 1)*exp(-2*Ts_p*s);
    pm_in = zeros(1, 2);
    for j = 1:2
        [~, pm_in(j)] = margin((PI_(j, 1) + PI_(j, 2)/s)*G_pu);
    end
    % anello esterno con l'anello interno vero (PI tarato), ritardo della telecamera
    T_in = feedback(pade((PI_(2, 1) + PI_(2, 2)/s)*G_pu, 3), 1);
    L = -G_hp*C_h*T_in;  L.InputDelay = Td;
    [gm, pm] = margin(L);
    T_in4 = feedback(pade((PI_(1, 1) + PI_(1, 2)/s)*G_pu, 3), 1);   % con il PI di progetto, per confronto
    L4 = -G_hp*C_h*T_in4;  L4.InputDelay = Td;
    [~, pm4] = margin(L4);
    cl = feedback(pade(L, 3), 1);
    if isstable(cl)
        info = stepinfo(cl, 'SettlingTimeThreshold', 0.05);  os = info.Overshoot;  ts = info.SettlingTime;
    else
        os = NaN;  ts = NaN;
    end
    fprintf('%-18s %9.1f %9.3f %9.3f | %8.0f° %8.0f° | %8.0f° %7.1fdB %8.0f%% %8.1fs | %10.0f°\n', luoghi{i}, ...
            K_pu, polo, k/meff_, pm_in(1), pm_in(2), pm, 20*log10(gm), os, ts, pm4);
end
fprintf('\npolo: polo instabile di quota/pressione [rad/s]; k bolla: k/m_eff [1/s^2]; PM e GM: margini di fase e di\n');
fprintf('guadagno con il PI tarato (0,1); sovraelongazione e assestamento (5 %%) del gradino di quota del modello lineare;\n');
fprintf('ultima colonna: margine di fase del PID con il PI di progetto (0,4), più veloce.\n');
