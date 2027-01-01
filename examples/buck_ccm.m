% Buck converter | ideal, continuous conduction, resistive load
% Base MATLAB. Optional Bode plot with Control System Toolbox.
% The two simulations start at the nominal periodic operating point
% (valley current approximation for PWM). No hardware is required.
Vin = 24; D = 0.5; L = 330e-6; C = 100e-6; R = 20; fs = 100e3;
V = Vin*D; I = V/R;
dI = (Vin-V)*D/(fs*L);
assert(I > dI/2, 'Choose a heavier load to stay in CCM.');
A = [0 -1/L; 1/C -1/(R*C)];
B = [Vin/L; 0];
% Linear ideal CCM plant. Apply a small duty step after 5 ms.
% Matrix exponential avoids extra toolboxes for time integration.
N = 100; dt = 1/(fs*N);
M = expm([A B; 0 0 0]*dt);
F = M(1:2,1:2); G = M(1:2,3);
periods = 3000; t = (0:periods*N)*dt;
avg = zeros(2,numel(t)); pwm = avg;
avg(:,1) = [I;V]; pwm(:,1) = [I-dI/2;V];
for k = 1:numel(t)-1
    u = D + 0.01*(k > 500*N);
    avg(:,k+1) = F*avg(:,k) + G*u;
    pwm(:,k+1) = F*pwm(:,k) + G*(mod(k-1,N) < round(u*N));
end
assert(min(pwm(1,:)) > 0, 'Current left CCM. Review the model.');
before = 480*N+1:500*N;
after = (periods-20)*N+1:periods*N;
ripple = max(pwm(1,before))-min(pwm(1,before));
err = abs(mean(pwm(2,after))-mean(avg(2,after)))/mean(avg(2,after));
fprintf('Before step: %.4f V, %.4f A, ripple %.4f A pp\n', ...
    mean(pwm(2,before)),mean(pwm(1,before)),ripple);
fprintf('After step: averaged %.4f V, PWM %.4f V, difference %.4f %%\n', ...
    mean(avg(2,after)),mean(pwm(2,after)),100*err);
assert(abs(mean(pwm(2,before))-V)<0.01 && abs(mean(pwm(1,before))-I)<0.005);
assert(abs(ripple-dI)/dI < 0.02 && err < 0.01);
assert(abs(mean(avg(2,after))-Vin*(D+0.01)) < 0.01);
figure('Name','Buck | model comparison');
subplot(2,1,1); plot(t*1e3,avg(2,:),t*1e3,pwm(2,:)); grid on
xlabel('Time (ms)'); ylabel('Vout (V)'); legend('Average','PWM');
subplot(2,1,2); idx = 496*N+1:500*N+1;
plot(t(idx)*1e6,pwm(1,idx)); grid on
xlabel('Time (us)'); ylabel('Inductor current (A)');
% Duty-to-output transfer function, ideal capacitor, no ESR.
if exist('tf','file') && license('test','Control_Toolbox')
    Gvd = tf(Vin,[L*C L/R 1]);
    figure('Name','Duty to output'); bode(Gvd); grid on
    fprintf('Gvd(0) = %.2f V per duty unit\n',dcgain(Gvd));
end
