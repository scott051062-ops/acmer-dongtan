/* 엘리프 시흥 더프라임 랜딩 스크립트 — 헤더 · 등장 · 평면도 탭 · 앵커 이동 */
(function () {
  'use strict';
  var d = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 헤더 스크롤 상태 */
  var site = d.getElementById('site');
  var onScroll = function () {
    if (site) site.classList.toggle('is-solid', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 등장 애니메이션 */
  var reveals = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 평면도 탭 */
  var tabs = [].slice.call(d.querySelectorAll('.tab[role="tab"]'));
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = d.getElementById(t.getAttribute('data-panel'));
      if (panel) panel.hidden = !on;
    });
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'Home' && k !== 'End') return;
      e.preventDefault();
      var next = i;
      if (k === 'ArrowRight') next = (i + 1) % tabs.length;
      if (k === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (k === 'Home') next = 0;
      if (k === 'End') next = tabs.length - 1;
      tabs[next].focus();
      selectTab(tabs[next]);
    });
  });

  /* 앵커 이동 — 고정 헤더에 가리지 않게 */
  d.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var t = d.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var hdr = d.querySelector('.site__in');
      var off = (hdr ? hdr.getBoundingClientRect().height : 64) + 10;
      var top = t.getBoundingClientRect().top + window.scrollY - off;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
