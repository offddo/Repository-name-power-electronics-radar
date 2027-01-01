/* Public course index. Exercises and reference outputs are local to this site. */
const Lab = (() => {
  const mit = 'https://ocw.mit.edu/courses/6-622-power-electronics-spring-2023/';
  const video = mit+'video_galleries/video-lectures/';
  const nuaa = 'https://ruanxb.nuaa.edu.cn/_upload/tpl/09/32/2354/template2354/homefiles/';
  const cu = 'https://www.colorado.edu/ecee/online-masters/curriculum/power-electronics/';
  const brief = mit+'mit6_622_s23_designproj.pdf';
  const library = {
    basics:['阮新波 · 南航','六种基本直流变换器','PDF',nuaa+'Six_Basic.pdf','画出 Buck 开通和关断时的电流路径，再独立推导电压比。'],
    derived:['阮新波 · 南航','Buck 类变换器','PDF',nuaa+'Buck_Derived_Converters.pdf','标出不同拓扑中承担续流和隔离的器件。'],
    intro:['Robert Erickson · CU Boulder','开关变换器基础与仿真','大纲',cu+'ecea-5700-introduction-power-electronics','从稳态等效电路入手，把器件损耗纳入效率估算。'],
    dc:['David Perreault · MIT','第 5–8 讲 · DC-DC','视频',video,'暂停视频，先预测每个区间的电感电流斜率，再核对。'],
    hw:['David Perreault · MIT','习题和解答 · 第 2 套','习题',mit+'lists/problem-sets/','独立完成 2.1，比较电源内阻对 Boost 工作点的影响。'],
    ti:['TI · SLVA477','Buck 功率级参数计算','应用笔记','https://www.ti.com/lit/an/slva477b/slva477b.pdf','用手册公式复核电感、峰值电流与电容的取值。'],
    loop:['Robert Erickson · CU Boulder','变换器控制 · 第 7–9 章','大纲',cu+'ecea-5702-converter-control','按小信号建模、传递函数、补偿器设计的顺序完成一张推导纸。'],
    course:['Robert Erickson · Coursera','Converter Control','课程','https://www.coursera.org/learn/converter-control/','配合课程大纲学习闭环设计。部分内容可能需要登录或付费。'],
    basso:['Christophe Basso · APEC','电压型 Buck 的 Type III 补偿','PDF','https://powersimtof.com/Downloads/PPTs/Chris%20Basso%20APEC%20seminar%202017.pdf#page=63','从第 63 页附近读起。先求自己的功率级频响，再选交越频率和相位提升量。'],
    ctrl:['David Perreault · MIT','第 24–27 讲 · 反馈与电流模式','视频',video,'比较电压环与电流模式控制框图，说明传感器测量的量。'],
    linear:['MathWorks','平均开关模型线性化','示例','https://www.mathworks.com/help/simscape-electrical/ug/linearize-models-with-converters-using-averaged-switch.html','比较解析传递函数和线性化模型。先核对所需工具箱。'],
    spice:['Analog Devices','LTspice 仿真与入门资料','工具','https://www.analog.com/en/resources/design-tools-and-calculators/LTspice-simulator.html','打开本页网表，查看稳态周期与测量日志。'],
    digital:['ST · AN5497','数字 Buck 电流模式控制','应用笔记','https://www.st.com/resource/en/application_note/an5497-buck-current-mode-with-the-bg474edpow1-discovery-kit-stmicroelectronics.pdf','从开发板示例找出采样、控制计算与占空比更新的时间关系。'],
    mag:['David Perreault · MIT','第 9–12、15–16 讲 · 磁件与热','视频',video,'核对磁通密度、铜损和温升，再对照第 28–30 讲学习 EMI 滤波。'],
    magnet:['Robert Erickson · CU Boulder','功率变换器磁性元件设计','大纲',cu+'ecea-5703-magnetics-power-converters','用有效值计算绕组损耗，用峰值核对饱和裕量。'],
    resonance:['阮新波 · 南航','谐振变换器','PDF',nuaa+'PE-tutorial4_ResonantConverters.pdf','画出谐振回路，辨认哪些元件参与每一段谐振。'],
    zvs:['David Perreault · MIT','第 13–14、33–37 讲 · 隔离与软开关','视频',video,'比较硬开关、零电压开关和谐振换流。'],
    llc:['Infineon','3.3 kW LLC 设计指南','应用笔记','https://www.infineon.com/assets/row/public/documents/24/42/infineon-llc-design-guide-3300w-converter-applicationnotes-en.pdf','对照增益范围与变压器变比，记录实物设计多考虑的约束。'],
    bridge:['David Perreault · MIT','第 17–19、21–23 讲 · 三相逆变','视频',video,'先画桥臂开关状态，推导相电压与线电压的关系。'],
    feed:['阮新波 · 南航','课件 12 · 并网电压前馈','讲义目录','https://ruanxb.nuaa.edu.cn/','标出电网扰动进入电流环的位置，说明前馈路径的作用。'],
    droop:['MathWorks','孤岛微电网下垂控制','示例','https://www.mathworks.com/help/slcontrol/ug/islanded-microgrid-using-droop-control.html','比较不同模型精度下的频率与功率响应，区分孤岛和并网工况。']
  };
  // Resource keys, file, command, procedure, reference, deliverable.
  const work = {
    buck:[['basics','dc','intro','derived','ti','hw'],'buck_ccm.m','buck_ccm',
      '先手算稳态，再运行脚本。5 ms 时占空比由 0.50 增至 0.51。取整周期均值，比较两种模型。',
      '初始 12 V、0.60 A，阶跃后约 12.24 V。平均模型无法给出逐周期开关纹波。',
      '两张等效电路图、状态方程和两种模型的电压对照图。'],
    control:[['loop','ctrl','basso','course','linear'],'buck_feedback.m','buck_feedback',
      '在可写目录运行脚本，自动生成独立的 .slx 模型。5 ms 时负载从 20 Ω 降至 10 Ω。比较开环和 PI 加电感电流阻尼的响应。',
      '开环最低约 11.05 V，闭环约 11.29 V。两者最终均为 12 V。该理想平均模型未计入延时、ESR 和开关纹波。',
      '开环 Bode 图、控制律和负载阶跃响应。标出最大跌落、恢复时间及判定带。'],
    pwm:[['ti','spice','digital'],'buck_pwm.cir','LTspice → Run → SPICE Error Log',
      '在 LTspice 打开网表。用 9.8–10 ms 的 20 个周期测量电感纹波，再将最大步长从 50 ns 改成 25 ns 比较。',
      '平均输出约 12 V，电感电流峰峰值约 0.182 A，输出纹波约 2.37 mV。简化同步开关未计死区和电容 ESR。',
      '稳态局部波形、两种步长的测量表和误差解释。'],
    loss:[['mag','magnet','ti'],'power_studies.m',"power_studies('loss')",
      '假设绕组直流电阻 120 mΩ、电容 ESR 50 mΩ。比较三种频率的峰值电流、绕组铜损和电容损耗。',
      '100 kHz 时峰值约 0.691 A，铜损约 43.5 mW。缺少磁芯及开关损耗，不能据此估算整机效率。',
      '损耗预算表、器件数据来源和仍需测量的参数。'],
    llc:[['resonance','zvs','llc'],'power_studies.m',"power_studies('llc')",
      '画出谐振腔交流增益。分别令交流等效负载为 10、30 和 100 Ω，检查三条曲线的交点。',
      '串联谐振频率约 100.26 kHz，空载谐振频率约 40.93 kHz。增益曲线不能单独证明 ZVS。',
      '标注两个频率的增益曲线和验证 ZVS 所需的开关波形清单。'],
    grid:[['bridge','feed','droop'],'power_studies.m',"power_studies('grid')",
      '对单位幅值、50 Hz 的平衡三相电压作等幅 Park 变换。让参考角超前 30°，观察 d、q 分量。',
      '同步时 (1, 0)，超前 30° 时约 (0.866, −0.5)。此处 q 轴取负正弦，参考角已知，未模拟 PLL。',
      '注明坐标变换约定的波形图，以及跟网和构网控制框图。']
  };
  // Each number represents the worst observed result across the tested cases.
  const specs=[
    ['dc','稳态最大绝对偏差','V',0.42,'≤'],
    ['transient','负载阶跃最大绝对偏差','V',2.8,'≤'],
    ['vpp','输出纹波峰峰值','mV',100,'≤'],
    ['ipp','理想源输入电流纹波峰峰值','mA',50,'≤'],
    ['eta','最低效率','%',90,'≥']
  ];
  function judge(spec,raw){
    if(raw==null || String(raw).trim()==='')return '待填';
    if(!/^(?:\d+\.?\d*|\.\d+)$/.test(String(raw).trim()))return '检查输入';
    const v=Number(raw);
    if(!Number.isFinite(v)||v<0||(spec[0]==='eta'&&v>100))return '检查输入';
    return (spec[4]==='≤'?v<=spec[3]:v>=spec[3])?'达标':'超限';
  }
  function ris(id){
    const lines=[];
    const urls=new Set();
    for(const key of work[id][0]){
      const [author,title,,url]=library[key];
      if(urls.has(url))continue;
      urls.add(url);
      lines.push('TY  - ELEC','TI  - '+(url===video?'MIT 6.622 · Power Electronics · Video Lectures':title),
        'AU  - '+author.split(' · ')[0],'UR  - '+url,'N1  - '+library[key][4],'ER  - ','');
    }
    return lines.join('\r\n');
  }
  function report(stages,progress,notes,values){
    const out=['# 变换器与控制 · 实验记录','', '导出日期 '+Study.day()+'（北京时间）',''];
    for(const s of stages){
      const [keys,file,cmd,,,deliverable]=work[s.id];
      out.push('## '+s.name,'',s.intro,'',...s.steps.map((v,i)=>'- ['+(progress[s.id+i]===true?'x':' ')+'] '+v),
        '', '实验文件 '+file+' · '+cmd,'', '提交内容 · '+deliverable,'',
        notes[s.id]||'尚未记录。','', ...keys.map(k=>'- ['+library[k][1]+']('+library[k][3]+')'),'');
    }
    out.push('## MIT 6.622 · 14 V 独立综合设计','',brief,'','| 指标 | 要求 | 记录 | 核对 |','|---|---|---|---|');
    for(const spec of specs){
      const [k,title,unit,limit,op]=spec;
      const result=judge(spec,values[k]);
      const value=result==='待填'||result==='检查输入'?'—':Number(values[k])+' '+unit;
      out.push('| '+title+' | '+op+' '+limit+' '+unit+' | '+value+' | '+result+' |');
    }
    out.push('','仅核对已录入数值，未验证全工况覆盖、稳定性、温升和瞬态耐受。','',notes.mit||'尚未记录工况。');
    return out.join('\n');
  }
  return {library,work,brief,specs,judge,ris,report};
})();
if(typeof module!=='undefined')module.exports=Lab;
