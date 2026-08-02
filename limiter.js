// WeWe RSS 手动刷新限流脚本
// 目标：把管理后台的「更新全部」按钮限制为每天 1 次，防止误操作耗尽微信读书小黑屋额度。
(function () {
  'use strict';

  const STORAGE_KEY = 'wewe-rss-last-refresh-date';
  const TARGET_TEXT = '更新全部';
  const LOADING_TEXT = '更新中...';

  function getToday() {
    return new Date().toISOString().slice(0, 10);
  }

  function getLastRefreshDate() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function setLastRefreshDate() {
    try {
      localStorage.setItem(STORAGE_KEY, getToday());
    } catch (e) {
      // 浏览器隐私模式可能写不了 localStorage，忽略即可
    }
  }

  function showNotice(message, type) {
    const id = 'wewe-rss-limit-notice';
    const existing = document.getElementById(id);
    if (existing) existing.remove();

    const bg = type === 'error' ? '#fef2f2' : '#f0fdf4';
    const color = type === 'error' ? '#991b1b' : '#166534';
    const border = type === 'error' ? '#fecaca' : '#bbf7d0';

    const div = document.createElement('div');
    div.id = id;
    div.style.cssText = [
      'position:fixed',
      'top:20px',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:99999',
      'background:' + bg,
      'color:' + color,
      'border:1px solid ' + border,
      'padding:12px 20px',
      'border-radius:8px',
      'font-size:14px',
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',
      'box-shadow:0 4px 12px rgba(0,0,0,0.15)',
      'max-width:90vw',
      'line-height:1.5',
      'transition:opacity 0.5s',
    ].join(';');
    div.textContent = message;
    document.body.appendChild(div);

    setTimeout(function () {
      div.style.opacity = '0';
      setTimeout(function () {
        div.remove();
      }, 500);
    }, 4500);
  }

  function disableElement(el) {
    el.style.opacity = '0.45';
    el.style.pointerEvents = 'none';
    el.style.cursor = 'not-allowed';
    el.style.filter = 'grayscale(80%)';
    el.setAttribute('aria-disabled', 'true');
    el.setAttribute('data-refresh-limited', 'true');
    el.setAttribute('title', '今日手动刷新次数已用完，请明天再试');
  }

  function isTargetButton(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const text = (el.textContent || '').trim();
    return text === TARGET_TEXT;
  }

  function applyLimiter() {
    const today = getToday();
    const lastDate = getLastRefreshDate();
    const alreadyUsed = lastDate === today;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: function (node) {
          if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      },
      false,
    );

    let node;
    while ((node = walker.nextNode())) {
      if (isTargetButton(node) && !node.hasAttribute('data-refresh-watched')) {
        node.setAttribute('data-refresh-watched', 'true');
        if (alreadyUsed) {
          disableElement(node);
        }
      }
    }
  }

  // 捕获阶段监听点击，优先于 React 事件处理
  document.addEventListener(
    'click',
    function (e) {
      let el = null;
      if (e.target && e.target.closest) {
        el = e.target.closest('a, button');
      }
      if (!el) el = e.target;
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;

      const limited = el.getAttribute('data-refresh-limited') === 'true';
      const isTarget = isTargetButton(el);

      if (!limited && !isTarget) return;

      if (limited) {
        e.preventDefault();
        e.stopPropagation();
        showNotice(
          '今日手动刷新次数已用完（每天限1次），请明天再试。自动任务每天 6:05 会正常抓取。',
          'error',
        );
        return;
      }

      if (isTarget) {
        // 记录日期并立即置灰，随后让原按钮逻辑继续执行
        setLastRefreshDate();
        disableElement(el);
        showNotice(
          '手动刷新已触发，今日不再可用。文章将在几分钟后出现在列表中。',
          'success',
        );
      }
    },
    true,
  );

  // 页面加载完成后立即执行一次，后续通过 MutationObserver 处理动态渲染的按钮
  const observer = new MutationObserver(function () {
    applyLimiter();
  });

  function start() {
    applyLimiter();
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
