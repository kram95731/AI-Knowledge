(function () {
  'use strict';

  let tipEl = null;

  function getTip() {
    if (tipEl && document.body.contains(tipEl)) return tipEl;
    tipEl = document.createElement('div');
    tipEl.className = 'turn-tip';
    tipEl.setAttribute('role', 'tooltip');
    tipEl.innerHTML = '<b></b><span></span>';
    document.body.appendChild(tipEl);
    return tipEl;
  }

  function hideTip() {
    if (tipEl) tipEl.classList.remove('is-visible');
  }

  function moveTip(event) {
    const tip = getTip();
    const pad = 12;
    const rect = tip.getBoundingClientRect();
    let left = event.clientX + 14;
    let top = event.clientY + 14;
    if (left + rect.width + pad > window.innerWidth) left = event.clientX - rect.width - 14;
    if (top + rect.height + pad > window.innerHeight) top = event.clientY - rect.height - 14;
    tip.style.left = Math.max(pad, left) + 'px';
    tip.style.top = Math.max(pad, top) + 'px';
  }

  function showTip(target, event) {
    const tip = getTip();
    const title = target.dataset.tipTitle || '';
    const body = target.dataset.tip || '';
    if (!title && !body) return;
    tip.querySelector('b').textContent = title;
    tip.querySelector('span').textContent = body;
    tip.classList.add('is-visible');
    moveTip(event);
  }

  function initTurnLab(lab) {
    if (!lab || lab.dataset.turnReady === '1') return;
    const player = lab.querySelector('[data-turn-player]');
    if (!player) return;
    lab.dataset.turnReady = '1';

    const steps = Array.from(player.querySelectorAll('[data-turn-step]'));
    const panels = Array.from(player.querySelectorAll('[data-turn-panel]'));
    const svg = lab.querySelector('.turn-svg');
    const elements = svg ? Array.from(svg.querySelectorAll('.turn-el')) : [];
    const annotations = Array.from(lab.querySelectorAll('[data-change-step]'));
    const counter = player.querySelector('[data-turn-counter]');
    const prev = player.querySelector('[data-turn-prev]');
    const next = player.querySelector('[data-turn-next]');
    const play = player.querySelector('[data-turn-play]');
    const speedSelect = player.querySelector('[data-turn-speed]');
    const maxBtn = lab.querySelector('[data-turn-max]');
    const total = steps.length;
    let index = 0;
    let timer = null;
    let speed = speedSelect ? Number(speedSelect.value) || 1 : 1;

    function stopPlay() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (play) {
        play.textContent = '▶ 自动播放';
        play.classList.remove('is-playing');
      }
    }

    function render() {
      if (!steps.length) return;
      const num = Number(steps[index].dataset.turnStep);
      steps.forEach((button) => {
        const on = button === steps[index];
        button.classList.toggle('is-active', on);
        button.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      panels.forEach((panel) => {
        panel.hidden = Number(panel.dataset.turnPanel) !== num;
      });
      if (counter) counter.textContent = `${index + 1} / ${total}`;
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === total - 1;
      if (svg) {
        svg.classList.add('has-active');
        elements.forEach((element) => {
          const stepList = (element.dataset.step || '').split(/\s+/).filter(Boolean).map(Number);
          element.classList.toggle('is-active', stepList.includes(num));
        });
      }
      annotations.forEach((annotation) => {
        const stepList = (annotation.dataset.changeStep || '').split(/\s+/).filter(Boolean);
        annotation.classList.toggle('is-active', stepList.includes(String(num)));
      });
    }

    function go(nextIndex) {
      index = Math.max(0, Math.min(total - 1, nextIndex));
      render();
    }

    function armTimer() {
      if (timer) clearInterval(timer);
      const safeSpeed = speed > 0 ? speed : 1;
      timer = setInterval(() => {
        if (index >= total - 1) {
          stopPlay();
          render();
          return;
        }
        index += 1;
        render();
      }, 2600 / safeSpeed);
    }

    function startPlay() {
      if (timer) {
        stopPlay();
        return;
      }
      if (index === total - 1) index = 0;
      render();
      if (play) {
        play.textContent = '⏸ 暂停';
        play.classList.add('is-playing');
      }
      armTimer();
    }

    function setMaximized(on) {
      lab.classList.toggle('is-maximized', on);
      if (on) document.body.classList.add('turn-max-open');
      else if (!document.querySelector('.turn-lab.is-maximized')) document.body.classList.remove('turn-max-open');
      if (maxBtn) {
        maxBtn.textContent = on ? '⤡ 还原' : '⤢ 最大化';
        maxBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
      }
    }
    lab.__closeMax = () => setMaximized(false);

    steps.forEach((button, i) => {
      button.addEventListener('click', () => {
        stopPlay();
        go(i);
      });
    });
    if (prev) prev.addEventListener('click', () => { stopPlay(); go(index - 1); });
    if (next) next.addEventListener('click', () => { stopPlay(); go(index + 1); });
    if (play) play.addEventListener('click', startPlay);
    if (speedSelect) speedSelect.addEventListener('change', () => {
      speed = Number(speedSelect.value) || 1;
      if (timer) armTimer();
    });
    if (maxBtn) maxBtn.addEventListener('click', () => setMaximized(!lab.classList.contains('is-maximized')));
    lab.querySelectorAll('[data-tip-title]').forEach((target) => {
      target.addEventListener('mouseenter', (event) => showTip(target, event));
      target.addEventListener('mousemove', (event) => moveTip(event));
      target.addEventListener('mouseleave', hideTip);
    });
    render();
  }

  function initProtoLab(lab) {
    if (!lab || lab.dataset.protoReady === '1') return;
    const code = lab.querySelector('.proto-code');
    const points = Array.from(lab.querySelectorAll('[data-proto-point]'));
    if (!code || !points.length) return;
    lab.dataset.protoReady = '1';
    const lines = Array.from(code.querySelectorAll('[data-proto-line]'));
    let pinned = null;

    function lineNumbers(point) {
      const numbers = new Set();
      String(point.dataset.lines || '').split(',').forEach((part) => {
        const [start, end] = part.trim().split('-').map(Number);
        if (!Number.isFinite(start)) return;
        if (Number.isFinite(end)) {
          for (let i = start; i <= end; i += 1) numbers.add(i);
        } else {
          numbers.add(start);
        }
      });
      return numbers;
    }

    function apply(point) {
      const numbers = point ? lineNumbers(point) : new Set();
      lines.forEach((line) => line.classList.toggle('is-lit', numbers.has(Number(line.dataset.protoLine))));
      points.forEach((item) => item.classList.toggle('is-active', item === point));
    }

    points.forEach((point) => {
      point.addEventListener('mouseenter', () => {
        if (!pinned) apply(point);
      });
      point.addEventListener('mouseleave', () => {
        if (!pinned) apply(null);
      });
      const ref = point.querySelector('[data-proto-jump]');
      if (ref) {
        ref.addEventListener('click', () => {
          if (pinned === point) {
            pinned = null;
            apply(null);
            return;
          }
          pinned = point;
          apply(point);
          code.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    });
  }

  function initDocInteractives(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('[data-turn-lab]').forEach(initTurnLab);
    scope.querySelectorAll('[data-proto-lab]').forEach(initProtoLab);
  }

  window.initDocInteractives = initDocInteractives;
  window.closeTurnMax = function () {
    document.querySelectorAll('.turn-lab.is-maximized').forEach((lab) => {
      if (lab.__closeMax) lab.__closeMax();
      else lab.classList.remove('is-maximized');
    });
    document.body.classList.remove('turn-max-open');
  };
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      window.closeTurnMax();
      hideTip();
    }
  });
  document.addEventListener('scroll', hideTip, true);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initDocInteractives());
  } else {
    initDocInteractives();
  }
})();
