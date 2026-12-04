/** Ported from IeltsBuddy assistant-ui/conversation-minimap (hover rail + step list). */
const MIN_PROMPTS = 2;
function promptSummary(node) {
  const text = (node.querySelector('.message-text')?.textContent || '发送了附件').replace(/\s+/g, ' ').trim();
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

function jumpTo(container, target) {
  if (!container || !target) return;
  const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 16;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  container.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
}

export function unmountConversationMinimap(pane) {
  pane?.__minimapCleanup?.();
  pane?.querySelector('.kb-conversation-minimap')?.remove();
  delete pane?.__minimapCleanup;
}

export function mountConversationMinimap(pane) {
  unmountConversationMinimap(pane);
  const prompts = [...pane.querySelectorAll('.message.user[data-minimap-id]')];
  if (prompts.length < MIN_PROMPTS) return;

  const nav = document.createElement('nav');
  nav.className = 'kb-conversation-minimap';
  nav.setAttribute('aria-label', '当前对话快速跳转');

  const rail = document.createElement('div');
  rail.className = 'kb-conversation-minimap-rail';
  rail.setAttribute('aria-label', '对话位置');

  const panel = document.createElement('div');
  panel.className = 'kb-conversation-minimap-panel';
  panel.id = `kb-minimap-${Math.random().toString(36).slice(2, 9)}`;

  const railBtns = [];
  const panelBtns = [];
  let activeIndex = 0;

  const setActive = (index) => {
    activeIndex = index;
    railBtns.forEach((b, j) => {
      b.classList.toggle('active', j === index);
      b.setAttribute('aria-current', j === index ? 'location' : 'false');
    });
    panelBtns.forEach((b, j) => {
      b.classList.toggle('active', j === index);
      b.setAttribute('aria-current', j === index ? 'location' : 'false');
    });
  };

  prompts.forEach((target, index) => {
    const summary = promptSummary(target);
    const go = () => {
      jumpTo(pane, target);
      setActive(index);
    };

    const railBtn = document.createElement('button');
    railBtn.type = 'button';
    railBtn.setAttribute('aria-label', `跳到第 ${index + 1} 个问题：${summary}`);
    railBtn.append(document.createElement('span'));
    railBtn.onclick = go;
    rail.append(railBtn);
    railBtns.push(railBtn);

    const row = document.createElement('button');
    row.type = 'button';
    row.title = summary;
    const num = document.createElement('span');
    num.className = 'kb-conversation-minimap-index';
    num.textContent = String(index + 1);
    const label = document.createElement('span');
    label.className = 'kb-conversation-minimap-summary';
    label.textContent = summary.length > 56 ? `${summary.slice(0, 56)}…` : summary;
    row.append(num, label);
    row.onclick = go;
    panel.append(row);
    panelBtns.push(row);
  });

  nav.append(rail, panel);
  pane.append(nav);

  const updateScrollSpy = () => {
    const bounds = pane.getBoundingClientRect();
    const readingLine = bounds.top + Math.min(48, bounds.height * 0.15);
    let current = 0;
    prompts.forEach((node, index) => {
      if (node.getBoundingClientRect().top <= readingLine) current = index;
    });
    setActive(current);
  };

  let frame = 0;
  const scheduleSpy = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(updateScrollSpy);
  };

  const onScroll = () => scheduleSpy();
  pane.addEventListener('scroll', onScroll, { passive: true });
  const ro = new ResizeObserver(scheduleSpy);
  ro.observe(pane);
  ro.observe(pane.querySelector('.detail-turns') || pane);
  scheduleSpy();
  setActive(0);

  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    railBtns[activeIndex]?.focus();
  });

  pane.__minimapCleanup = () => {
    cancelAnimationFrame(frame);
    pane.removeEventListener('scroll', onScroll);
    ro.disconnect();
  };
}