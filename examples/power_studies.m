function power_studies(topic)
% power_studies('loss'), power_studies('llc'), power_studies('grid')
% Educational calculations only. No switch selection or hardware ratings.
if nargin==0, topic='all'; end
assert(any(strcmp(topic,{'all','loss','llc','grid'})),'Unknown study.');
if any(strcmp(topic,{'loss','all'}))
    % Triangular ripple, fixed DCR and ESR. Excludes core and switch losses.
    F=[50 100 200]*1e3; L=330e-6; D=0.5; I=0.6;
    dI=(24-12)*D./(L*F);
    Irms=sqrt(I^2+dI.^2/12); Ic=dI/sqrt(12);
    Pcu=Irms.^2*0.12; Pesr=Ic.^2*0.05;
    assert(all(I-dI/2>0) && all(diff(dI)<0));
    disp('kHz | ripple A pp | peak A | copper mW | capacitor mW');
    disp([F'/1e3 dI' I+dI'/2 Pcu'*1e3 Pesr'*1e3]);
end
if any(strcmp(topic,{'llc','all'}))
    % Fundamental harmonic approximation of tank only. Unity turns ratio.
    Lr=40e-6; Cr=63e-9; Lm=200e-6;
    fr=1/(2*pi*sqrt(Lr*Cr)); fm=1/(2*pi*sqrt((Lr+Lm)*Cr));
    fprintf('Series %.3f kHz, unloaded %.3f kHz\n',fr/1e3,fm/1e3);
    f=fr*logspace(-0.6,0.4,501); s=1i*2*pi*f;
    figure('Name','LLC tank only'); hold on
    for Rac=[10 30 100]
        Zp=1./(1/Rac+1./(s*Lm));
        H=Zp./(s*Lr+1./(s*Cr)+Zp);
        assert(abs(abs(H(301))-1)<1e-9);
        semilogx(f/fr,abs(H),'DisplayName',sprintf('Rac = %g Ohm',Rac));
    end
    set(gca,'XScale','log'); grid on; legend('show');
    xlabel('f / fr'); ylabel('Tank voltage gain');
end
if any(strcmp(topic,{'grid','all'}))
    % Amplitude-invariant Park transform, known reference angle (not a PLL).
    t=0:1e-5:0.06; theta=2*pi*50*t;
    a=theta+[0;-2*pi/3;2*pi/3]; abc=cos(a);
    figure('Name','Park transform');
    for k=1:2
        b=a+(k-1)*pi/6;
        d=2/3*sum(abc.*cos(b),1); q=-2/3*sum(abc.*sin(b),1);
        assert(max(abs(d-cos((k-1)*pi/6)))<1e-10);
        assert(max(abs(q+sin((k-1)*pi/6)))<1e-10);
        fprintf('Angle offset %d degrees: d=%.4f, q=%.4f\n',30*(k-1),d(end),q(end));
        subplot(2,1,k); plot(t*1e3,d,t*1e3,q); grid on
        xlabel('Time (ms)'); ylabel('Per unit'); ylim([-1.1 1.1]); legend('d','q');
    end
end
end
