/* 엘리프 시흥 더프라임 랜딩 스크립트 — 헤더 · 등장 · 평면도 탭 · 관심고객 등록 폼 · 앵커 이동 */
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

  /* ---------- 관심고객 등록 폼 (#inquiry) ----------
     성함 · 연락처(010 자동하이픈) · 관심타입(84A/84B/둘 다) → 문자 앱에 내용 자동 채워 열기 + 복사 보조 */
  var inqForm = d.getElementById('inqForm');
  if (inqForm) {
    var SMS_TEL = '010-2010-8563';
    var inqName = d.getElementById('inq-name');
    var inqTel = d.getElementById('inq-tel');
    var inqSend = d.getElementById('inq-send');
    var inqCopy = d.getElementById('inq-copy');
    var inqErr = d.getElementById('inq-err');
    var inqToast = d.getElementById('inq-toast');
    var inqTypes = [].slice.call(inqForm.querySelectorAll('input[name="type"]'));
    var INQ_BASE = '엘리프 시흥 더프라임 분양 상담 문의드립니다';

    var onlyDigits = function (s) { return (s || '').replace(/[^0-9]/g, ''); };

    /* 010 자동하이픈: 010-1234-5678 (11자리) / 010-123-4567 (10자리) */
    var formatTel = function (v) {
      var x = onlyDigits(v).slice(0, 11);
      if (x.length <= 3) return x;
      if (x.length <= 7) return x.slice(0, 3) + '-' + x.slice(3);
      if (x.length <= 10) return x.slice(0, 3) + '-' + x.slice(3, 6) + '-' + x.slice(6);
      return x.slice(0, 3) + '-' + x.slice(3, 7) + '-' + x.slice(7);
    };

    var inqType = function () {
      for (var i = 0; i < inqTypes.length; i++) if (inqTypes[i].checked) return inqTypes[i].value;
      return '';
    };

    var buildInqMsg = function () {
      var lines = ['[엘리프 시흥 더프라임 관심고객 등록]',
        '성함 : ' + inqName.value.trim(),
        '연락처 : ' + formatTel(inqTel.value),
        '관심 타입 : ' + inqType()];
      return lines.join('\n');
    };

    var smsHref = function (msg) {
      return 'sms:' + SMS_TEL + '?body=' + encodeURIComponent(msg);
    };

    var inqCheck = function () {
      var name = inqName.value.trim();
      var dg = onlyDigits(inqTel.value);
      if (!name) return { ok: false, field: inqName, msg: '성함을 입력해 주세요.' };
      if (dg.length < 10 || dg.length > 11) return { ok: false, field: inqTel, msg: '연락처를 정확히 입력해 주세요 (예: 010-1234-5678).' };
      if (!inqType()) return { ok: false, field: inqTypes[0], msg: '관심 타입을 선택해 주세요.' };
      return { ok: true };
    };

    var inqFail = function (r) {
      inqErr.textContent = r.msg;
      inqErr.hidden = false;
      if (inqToast) inqToast.textContent = '';
      if (r.field && r.field.focus) r.field.focus();
    };

    /* 입력값이 바뀌면 문자 링크를 항상 최신 내용으로 맞춰 둔다 */
    var refreshInqHref = function () {
      var r = inqCheck();
      inqSend.setAttribute('href', smsHref(r.ok ? buildInqMsg() : INQ_BASE));
    };

    inqName.addEventListener('input', function () { inqErr.hidden = true; refreshInqHref(); });
    inqTypes.forEach(function (t) { t.addEventListener('change', function () { inqErr.hidden = true; refreshInqHref(); }); });

    inqTel.addEventListener('input', function () {
      var caret = inqTel.selectionStart;
      var digitsBefore = onlyDigits(inqTel.value.slice(0, caret)).length;
      var out = formatTel(inqTel.value);
      inqTel.value = out;
      if (d.activeElement === inqTel && typeof caret === 'number') {
        var n = 0, pos = out.length;
        for (var i = 0; i < out.length; i++) {
          if (/[0-9]/.test(out[i])) n++;
          if (n === digitsBefore) { pos = i + 1; break; }
          if (n === 0 && digitsBefore === 0) { pos = 0; break; }
        }
        try { inqTel.setSelectionRange(pos, pos); } catch (err) {}
      }
      inqErr.hidden = true;
      refreshInqHref();
    });

    /* 관심고객 등록 문자 보내기 — 유효할 때만 sms: 링크로 이동(문자 앱 열기) */
    inqSend.addEventListener('click', function (e) {
      var r = inqCheck();
      if (!r.ok) {
        e.preventDefault();
        inqFail(r);
        return;
      }
      inqErr.hidden = true;
      inqSend.setAttribute('href', smsHref(buildInqMsg()));
      if (inqToast) inqToast.textContent = '문자 앱이 열리지 않으면 아래 [문자 내용 복사하기]를 눌러 010-2010-8563으로 붙여 넣어 주세요.';
    });

    /* 문자 내용 복사 보조 (클립보드 API → 실패 시 execCommand 대체) */
    var legacyCopy = function (txt) {
      return new Promise(function (resolve, reject) {
        var ta = d.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        d.body.appendChild(ta);
        ta.focus();
        ta.select();
        try {
          var ok = d.execCommand('copy');
          d.body.removeChild(ta);
          if (ok) resolve(); else reject(new Error('copy failed'));
        } catch (err) { d.body.removeChild(ta); reject(err); }
      });
    };
    var copyText = function (txt) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(txt).catch(function () { return legacyCopy(txt); });
      }
      return legacyCopy(txt);
    };

    inqCopy.addEventListener('click', function () {
      var r = inqCheck();
      if (!r.ok) { inqFail(r); return; }
      inqErr.hidden = true;
      var msg = buildInqMsg();
      copyText(msg).then(function () {
        if (inqToast) inqToast.textContent = '문자 내용이 복사되었습니다. 010-2010-8563으로 붙여 넣어 보내주세요.\n' + msg;
      }).catch(function () {
        if (inqToast) inqToast.textContent = '복사가 어려우면 아래 내용을 그대로 문자로 보내주세요.\n' + msg;
      });
    });

    refreshInqHref();
  }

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
