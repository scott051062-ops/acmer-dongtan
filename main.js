/* ============================================================
   아크메르 애비뉴 — 상가 랜딩페이지 스크립트
   ------------------------------------------------------------
   ▶ 상담 접수 연동 방법 (둘 중 하나만 채우면 됩니다)
     1) LEAD_ENDPOINT : 폼스프리·구글앱스크립트 등 웹훅 주소
        예) 'https://formspree.io/f/abcdwxyz'
     2) LEAD_EMAIL    : 접수 내용을 메일로도 받고 싶을 때 주소
        예) 'sales@example.com'
   둘 다 비어 있으면 "화면 확인 모달 + 문자 전송"으로 동작합니다.
   ============================================================ */
(function () {
  'use strict';

  var LEAD_ENDPOINT = ''; // 웹훅 주소 (없으면 빈 문자열)
  var LEAD_EMAIL = '';    // 메일 주소 (없으면 빈 문자열)
  var PAGE_NAME = '아크메르 동탄(아파트)';
  var TEL_MAIN = '1555-2160';
  var TEL_SMS = '01052837354';

  var d = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 헤더 스크롤 상태 ---------- */
  var site = d.getElementById('site');
  var onScroll = function () {
    if (!site) return;
    site.classList.toggle('is-solid', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 등장 애니메이션 ---------- */
  var reveals = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 숫자 카운트업 ---------- */
  var counters = d.querySelectorAll('[data-count]');
  var fmt = function (n) { return n.toLocaleString('ko-KR'); };
  var runCount = function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    if (reduce) { el.textContent = fmt(target); return; }
    var start = null, dur = 1400;
    var step = function (t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = fmt(parseInt(el.getAttribute('data-count'), 10)); });
  }

  /* ---------- 개인정보 자세히 보기 ---------- */
  var pToggle = d.getElementById('policyToggle');
  var policy = d.getElementById('policy');
  if (pToggle && policy) {
    pToggle.addEventListener('click', function () {
      var open = policy.classList.toggle('open');
      pToggle.textContent = open ? '접기' : '자세히 보기';
    });
  }

  /* ---------- 모달 ---------- */
  var modal = d.getElementById('modal');
  if (modal) {
    modal.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', closeModal);
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }
  var lastFocus = null;
  function openModal(rows, payload) {
    if (!modal) return;
    var sum = d.getElementById('modalSum');
    sum.innerHTML = '';
    rows.forEach(function (r) {
      var div = d.createElement('div');
      var dt = d.createElement('dt'); dt.textContent = r[0];
      var dd = d.createElement('dd'); dd.textContent = r[1] || '-';
      div.appendChild(dt); div.appendChild(dd);
      sum.appendChild(div);
    });
    var sms = d.getElementById('smsSend');
    if (sms) sms.href = 'sms:' + TEL_SMS + '?&body=' + encodeURIComponent(buildSms(payload));
    var mail = d.getElementById('mailSend');
    if (mail) {
      if (LEAD_EMAIL) {
        mail.href = 'mailto:' + LEAD_EMAIL + '?subject=' + encodeURIComponent('[' + PAGE_NAME + '] 상담 신청') +
                    '&body=' + encodeURIComponent(buildSms(payload));
      } else {
        mail.hidden = true;
      }
    }
    lastFocus = d.activeElement;
    modal.hidden = false;
    d.body.style.overflow = 'hidden';
    var card = modal.querySelector('.modal__card');
    if (card) card.focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    d.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function buildSms(p) {
    var line = ['[' + PAGE_NAME + ' 상담 신청]',
      '성함 : ' + p.name,
      '연락처 : ' + p.tel,
      '문의유형 : ' + p.type];
    if (p.msg) line.push('남기실 말씀 : ' + p.msg);
    return line.join('\n');
  }

  /* ---------- 폼 검증 & 전송 ---------- */
  var form = d.getElementById('leadForm');
  if (!form) return;

  var fields = {
    name: d.getElementById('f-name'),
    tel: d.getElementById('f-tel'),
    type: d.getElementById('f-type'),
    msg: d.getElementById('f-msg')
  };
  var agree = d.getElementById('f-agree');
  var consentWrap = d.getElementById('consentWrap');
  var submitBtn = d.getElementById('submitBtn');

  function setBad(el, bad) {
    var f = el.closest('.field');
    if (f) f.classList.toggle('is-bad', bad);
  }
  function onlyDigits(s) { return (s || '').replace(/[^0-9]/g, ''); }

  function validate() {
    var ok = true;
    if (!fields.name.value.trim()) { setBad(fields.name, true); ok = false; } else setBad(fields.name, false);
    var digits = onlyDigits(fields.tel.value);
    if (digits.length < 9 || digits.length > 11) { setBad(fields.tel, true); ok = false; } else setBad(fields.tel, false);
    if (!fields.type.value) { setBad(fields.type, true); ok = false; } else setBad(fields.type, false);
    var agreed = !!agree.checked;
    consentWrap.classList.toggle('is-bad', !agreed);
    if (!agreed) ok = false;
    return ok;
  }

  [fields.name, fields.tel, fields.type].forEach(function (el) {
    el.addEventListener('input', function () { setBad(el, false); });
    el.addEventListener('change', function () { setBad(el, false); });
  });
  agree.addEventListener('change', function () {
    if (agree.checked) consentWrap.classList.remove('is-bad');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) {
      var first = form.querySelector('.field.is-bad input, .field.is-bad select');
      if (first) first.focus();
      else if (!agree.checked) agree.focus();
      return;
    }
    var payload = {
      name: fields.name.value.trim(),
      tel: fields.tel.value.trim(),
      type: fields.type.value,
      msg: fields.msg.value.trim(),
      page: PAGE_NAME,
      url: location.href,
      ts: new Date().toISOString()
    };

    var done = function (offline) {
      var rows = [['성함', payload.name], ['연락처', payload.tel], ['문의유형', payload.type]];
      if (payload.msg) rows.push(['남기실 말씀', payload.msg]);
      openModal(rows, payload);
      form.reset();
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<svg aria-hidden="true"><use href="#i-form"></use></svg>상담 신청하기';
      if (offline && LEAD_ENDPOINT) {
        var note = d.querySelector('.modal__note');
        if (note) note.textContent = '접수 내용은 화면에 확인되었습니다. 자동 전송이 지연될 수 있으니, 급하시면 전화 또는 문자로도 알려 주세요.';
      }
    };

    submitBtn.disabled = true;
    submitBtn.textContent = '접수 중…';

    if (LEAD_ENDPOINT) {
      fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () { done(false); })
        .catch(function () { done(true); });
    } else {
      setTimeout(function () { done(false); }, 400);
    }
  });

  /* ---------- 앵커 이동 (플로팅 바에 가리지 않게) ---------- */
  d.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var t = d.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var hdr = d.querySelector('.site__in');
      var off = (hdr ? hdr.getBoundingClientRect().height : 74) + 8;
      var top = t.getBoundingClientRect().top + window.scrollY - off;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
