function buck_feedback
% Run buck_feedback from a writable folder. Base Simulink, no external models.
% Compare open loop with a PI voltage regulator plus inductor-current damping.
% 24 V input, 12 V reference, R steps from 20 to 10 ohms at t=5 ms.
% CCM averaged equations; no ripple, ESR, delay, switching or efficiency model.
% D = sat(0.5 + 0.08*e + integral(80*e) - 0.12*(iL-0.6)), e=12-vo.
% Demonstration only. Gains are specific to this example.
load_system('simulink');
[~,token]=fileparts(tempname);
mdl=['BuckLab_' token(1:min(16,end))];
new_system(mdl,'Model','ErrorIfShadowed');
set_param(mdl,'StopTime','0.035','Solver','ode45','MaxStep','1e-5',...
    'RelTol','1e-7','ReturnWorkspaceOutputs','on');
blk=@(lib,n,p,varargin) add_block(['simulink/' lib],[mdl '/' n],...
    'Position',p,varargin{:});
wire=@(src,dst) add_line(mdl,src,dst,'autorouting','on');
blk('Sources/Constant','Reference',[30 90 65 120],'Value','12');
blk('Math Operations/Sum','Error',[115 90 145 120],'Inputs','+-');
blk('Math Operations/Gain','Kp',[195 80 245 110],'Gain','0.08');
blk('Math Operations/Gain','Ki',[195 145 245 175],'Gain','80');
blk('Continuous/Integrator','Integral',[285 145 315 175]);
blk('Math Operations/Bias','Current_offset',[235 250 290 280],'Bias','-0.6');
blk('Math Operations/Gain','Damping',[330 250 385 280],'Gain','0.12');
blk('Math Operations/Sum','Correction',[420 94 450 146],'Inputs','++-');
blk('Math Operations/Gain','Enable',[482 103 525 137],'Gain','1');
blk('Math Operations/Bias','Duty_bias',[555 103 605 137],'Bias','0.5');
blk('Discontinuities/Saturation','Duty',[640 103 680 137],...
    'LowerLimit','0','UpperLimit','1');
blk('Math Operations/Gain','Vin',[710 105 755 135],'Gain','24');
blk('Math Operations/Sum','VL',[795 105 825 135],'Inputs','+-');
blk('Math Operations/Gain','InvL',[860 105 925 135],'Gain','1/330e-6');
blk('Continuous/Integrator','IL',[965 105 995 135],'InitialCondition','0.6');
blk('Math Operations/Sum','IC',[1040 105 1070 135],'Inputs','+-');
blk('Math Operations/Gain','InvC',[1110 105 1175 135],'Gain','1/100e-6');
blk('Continuous/Integrator','Vo',[1210 105 1240 135],'InitialCondition','12');
blk('Sources/Step','Conductance',[820 330 860 360],'Time','0.005',...
    'Before','1/20','After','1/10');
blk('Math Operations/Product','Load_current',[955 315 990 355]);
blk('Sinks/To Workspace','Voltage',[1290 100 1380 140],...
    'VariableName','wave','SaveFormat','Timeseries');
blk('Sinks/To Workspace','Inductor',[1050 25 1140 60],...
    'VariableName','amps','SaveFormat','Timeseries');
paths={'Reference Error Kp Correction Enable Duty_bias Duty Vin VL InvL IL IC InvC Vo Voltage',...
       'Error Ki Integral','IL Current_offset Damping','Conductance Load_current','IL Inductor'};
for p=1:numel(paths)
    names=strsplit(paths{p});
    for k=2:numel(names)
        wire([names{k-1} '/1'],[names{k} '/1']);
    end
end
wire('Integral/1','Correction/2'); wire('Damping/1','Correction/3');
wire('Vo/1','Error/2'); wire('Vo/1','VL/2');
wire('Vo/1','Load_current/2'); wire('Load_current/1','IC/2');
set_param(mdl,'ZoomFactor','FitSystem');
file=fullfile(pwd,[mdl '.slx']);
assert(~isfile(file),'Choose a new model name.');
save_system(mdl,file);
fprintf('Saved %s\n',file);
figure('Name','Buck load step'); hold on
for enable=0:1
    cfg=Simulink.SimulationInput(mdl);
    cfg=cfg.setBlockParameter([mdl '/Enable'],'Gain',num2str(enable));
    out=sim(cfg);
    v=out.wave.Data; t=out.wave.Time;
    fprintf('Feedback %d: min %.4f V, max %.4f V, final %.4f V, min IL %.4f A\n',...
        enable,min(v),max(v),v(end),min(out.amps.Data));
    assert(min(out.amps.Data)>0 && abs(v(end)-12)<0.01,'Check CCM or settling.');
    plot(t*1000,v,'LineWidth',1.2);
end
grid on; xlabel('Time (ms)'); ylabel('Output voltage (V)');
legend('Open loop','PI + current damping','Location','best');
if usejava('desktop'), open_system(mdl); else, close_system(mdl,0); end
end
