// Same controls on both Pages sites. Preserve the proxy preference of each site.
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const radar = !!el('projectRadarView');
  const key = radar ? 'project-radar-worker-url' : 'deepseek-proxy-url';
  const panel = el('settingsPanel'), trigger = el('settingsToggle');
  const field = el('proxyUrl'), status = el('keyStatus');
  const show = text => {status.textContent = text};
  field.value = OffddoAI.defaultProxy;
  try {
    const saved = localStorage.getItem(key);
    if (saved) field.value = OffddoAI.normalize(saved);
  } catch {show('已使用默认代理，请检查原有设置。')}
  trigger.onclick = () => {
    panel.showModal();
    trigger.setAttribute('aria-expanded','true');
  };
  el('closeSettingsPanelBtn').onclick = () => panel.close();
  panel.onclose = () => trigger.setAttribute('aria-expanded','false');
  el('saveProxyBtn').onclick = () => {
    try {
      field.value = OffddoAI.normalize(field.value.trim() || OffddoAI.defaultProxy);
      localStorage.setItem(key,field.value);
      show('已保存到当前浏览器。');
    } catch (e) {show('保存失败，' + e.message)}
  };
  el('clearKeyBtn').onclick = () => {
    try {
      localStorage.removeItem(key);
      field.value = OffddoAI.defaultProxy;
      show('已恢复默认代理。');
    } catch {show('无法更改存储设置。')}
  };
  el('testKeyBtn').onclick = async () => {
    const button = el('testKeyBtn');
    button.disabled = true;
    show('正在测试…');
    try {show(await OffddoAI.test(field.value.trim() || OffddoAI.defaultProxy,show))}
    catch (e) {show('测试失败，' + e.message)}
    finally {button.disabled = false}
  };

  function find() {
    let input;
    if (radar) {
      const tab=document.body.dataset.screen;
      if(tab==='learn' || tab==='me')document.querySelector('[data-screen-link="repos"]').click();
      input = el('projectRadarView').hidden ? el('q') : el('projectSearch');
    } else if (document.body.dataset.view === 'search') {
      if (el('searchPanel').hidden) el('editSearch').click();
      input = el('ghQuery');
    } else {
      input = el('searchBox');
      el('filter').hidden = false;
    }
    input.focus({preventScroll:true});
    input.scrollIntoView({block:'center'});
  }
  el('findInList').onclick = find;
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest('input,textarea,select,[contenteditable],dialog') || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    find();
  });
  const top = el(radar ? 'backToTop' : 'backTop');
  const update = () => {top.hidden = window.scrollY < 420};
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('pageshow',update);
  update();
  top.onclick = () => window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});

  let installPrompt;
  const install = el(radar?'pwaInstall':'installBtn');
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    install.hidden = false;
  });
  install.onclick = async () => {
    if (!installPrompt) {
      el('installHelp').showModal();
      return;
    }
    try {await installPrompt.prompt(); await installPrompt.userChoice}
    finally {installPrompt = null}
  };
  window.addEventListener('appinstalled', () => {install.hidden = true; if (el('myInstall')) el('myInstall').hidden=true});
})();
