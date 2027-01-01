/* The same pure matching functions run in the browser and in regression tests. */
const Study = (() => {
  const lab = 'mohammadrezwankhan/matlab-simulink-energy-lab';
  const stages = [
    {
      id:'buck', name:'Buck 平均模型', title:'从 24 V 到 12 V，先算出稳态工作点',
      intro:'理想 Buck，连续导通。取 D = 0.5、L = 330 μH、C = 100 μF、R = 20 Ω。先手算，再用 MATLAB 和 Simulink 对照。',
      steps:[
        '推导 L·diL/dt = D·Vin − vo 和 C·dvo/dt = iL − vo/R。',
        '用两个积分器搭建平均模型，核对稳态 12 V、0.60 A。',
        '保存模型和波形，解释占空比增加 0.01 后电压为何增加 0.24 V。'
      ],
      pattern:/\bbuck\b|降压/i, topic:'Buck', example:'converter-simulink-model', entry:'生成 Simulink 平均模型',
      picks:{
        [lab]:'对照平均模型的状态方程与 Simulink 实现。',
        'LeVoileuxFaucher/convertisseurs-dc-dc':'用 Python 开关波形对照平均值。脚本对负电流做了限幅。',
        'MouaadO/synchronous-buck-converter':'拓展阅读，比较同步 Buck 的驱动与采样电路。'
      }
    },
    {
      id:'control', name:'小信号与闭环', title:'从占空比扰动到电压闭环',
      intro:'沿用上一阶段的工作点。先忽略寄生参数，用 Control System Toolbox 画出功率级频响，再设计电压环。',
      steps:[
        '推导 Gvd(s) = Vin / (LCs² + Ls/R + 1)，核对直流增益 24。',
        '选择补偿器，对开环传递函数作 Bode 图，标出交越频率和相位裕度。',
        '在 Simulink 将负载从 20 Ω 改为 10 Ω，比较开闭环电压跌落与恢复时间。'
      ],
      pattern:/small.signal|closed.loop|loop.stability|compensator|bode|闭环|小信号/i,
      topic:'环路控制', example:'converter-closed-loop-model', entry:'比较闭环控制策略',
      picks:{
        [lab]:'对照开环、PI 和滤波 PID 的阶跃响应，注意限幅条件。',
        'sawmacharles/ngspice_augmentation-src':'拓展阅读，比较 SPICE 环路稳定性分析与解析频响。'
      }
    },
    {
      id:'pwm', name:'开关与纹波', title:'平均值相同，瞬时波形差多少？',
      intro:'把平均电压源换成 100 kHz PWM，沿用 24 V 输入与 20 Ω 负载。在稳态取完整开关周期，比较均值和峰峰值。',
      steps:[
        '用 ΔiL = (Vin − Vo)D / (Lfs) 估算电感纹波，预期约 0.182 A 峰峰值。',
        '对比平均与开关模型，确认电感电流谷值大于零。',
        '把步长减半再仿真，记录纹波变化，区分数值误差和模型差异。'
      ],
      pattern:/\bpwm\b|switching|synchronous.buck|开关模型|纹波/i,
      topic:'PWM', example:'converter-switching-model', entry:'检查逐周期 PWM 波形',
      picks:{
        [lab]:'比较理想开关的瞬时波形与平均模型的纹波估算。',
        'LeVoileuxFaucher/convertisseurs-dc-dc':'打开 simulation_buck.py，对照相同参数下的逐步积分结果。',
        'MouaadO/synchronous-buck-converter':'结合 LTspice 和原理图，找出理想开关模型省略的驱动环节。'
      }
    },
    {
      id:'loss', name:'磁件与损耗', title:'把频率翻倍，电感能缩小多少？',
      intro:'保持 Buck 工作点不变，比较 50、100 和 200 kHz。先固定电感观察纹波，再固定纹波反推电感。分开记录铜损、磁芯损耗和开关损耗。',
      steps:[
        '在三种频率下计算电流峰值和有效值，用数据手册核对饱和电流。',
        '加入绕组直流电阻和电容 ESR，列出损耗分项及尚缺的参数。',
        '用器件数据手册估算开关损耗和温升，说明频率选择依据。'
      ],
      pattern:/magnetics|inductor|switching.loss|core.loss|thermal|磁件|损耗/i, topic:'磁件或损耗',
      picks:{
        'MouaadO/synchronous-buck-converter':'从电路和器件清单提取电感及开关参数，再核对自己的损耗预算。',
        [lab]:'对照热模型和开关损耗示例，区分器件损耗与整机效率。'
      }
    },
    {
      id:'llc', name:'隔离与谐振', title:'从全桥的换流过程读懂 LLC 增益曲线',
      intro:'先标出隔离变换器的能量路径，再用基波近似研究 LLC。取 Lr = 40 μH、Cr = 63 nF、Lm = 200 μH，比较不同等效负载下的增益。',
      steps:[
        '画出全桥换流路径，对比移相全桥和 LLC 的调压方式。',
        '计算串联谐振频率，在三种等效负载下复现增益曲线。',
        '用开关模型检查换流时的电流方向和器件电压，说明基波近似的局限。'
      ],
      pattern:/\b(?:llc|cllc|dab|psfb)\b|dual.active.bridge|resonant.converter|谐振变换/i, topic:'隔离与谐振',
      picks:{
        'KSKelvin-Github/Qspice':'仿真工具参考。用交流扫频复核谐振网络，需自行搭建 LLC 电路。'
      }
    },
    {
      id:'grid', name:'并网与构网', title:'从三相坐标变换到并网电流环',
      intro:'先在仿真中验证同步与电流跟踪，再比较跟网和构网控制。将控制框图与代码逐项对应。',
      steps:[
        '给定平衡三相正弦输入，检查同步旋转坐标系下 d、q 分量是否恒定。',
        '让 d 轴参考电流阶跃，记录跟踪误差和 q 轴耦合量。',
        '对照两种控制框图，标出相角来源、电流限制和扰动工况。'
      ],
      pattern:/grid.forming|grid.following|microgrid|inverter|\bpll\b|构网|逆变/i, topic:'并网控制',
      picks:{
        'owntech-foundation/three_phase_inverter':'从 PLL、dq 变换读到电流环，对照跟网和构网逻辑。',
        'XiangYyang/SOGI-PLL':'单相同步补充练习，比较 SOGI 与三相坐标变换的输入。',
        'Paesee/microgrid':'阅读下垂控制实现。原项目使用 Typhoon HIL 402，复现前先核对平台。',
        [lab]:'对照储能系统的跟网与构网示例。'
      }
    }
  ];
  function fit(repo, stage, status) {
    if (status === 'ignore' || repo.archived || repo.disabled) return {rank:-1};
    const name = repo.full_name;
    const picks = Object.keys(stage.picks);
    const index = picks.indexOf(name);
    if (index >= 0) return {
      rank:100-index,
      reason:stage.picks[name] + (name===lab?' 作者测试于 R2026a，旧版兼容性待核对。':''),
      url:name===lab && stage.example ? 'https://github.com/'+lab+'/tree/main/examples/'+stage.example : null
    };
    const hay = [name,repo.description,...(repo.topics||[])].join(' ').replace(/_/g,' ');
    const power = /\b(?:llc|cllc|dab|psfb)\b|resonant.converter|\bdc.?dc\b|\bbuck\b|power.electronics|inverter|grid.forming|microgrid|power.converter|逆变|变换器|电力电子/i.test(hay);
    if (!power || !stage.pattern.test(hay)) return {rank:0};
    const matlab = repo.language==='MATLAB' || /matlab|simulink/i.test(hay);
    return {rank:matlab?20:10,reason:'元数据匹配 '+stage.topic+(matlab?' 和 MATLAB / Simulink':'')+'，需核对示例和依赖。'};
  }
  function day(offset=0, now=Date.now()) {
    return new Date(now + 8*3600000 + offset*86400000).toISOString().slice(0,10);
  }
  function link(value) {
    try {
      const url = new URL(value);
      if (/^https?:$/.test(url.protocol)) return url.href;
    } catch {}
    return '#';
  }
  return {stages,fit,day,link};
})();
if (typeof module !== 'undefined') module.exports = Study;
