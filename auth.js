/* VOID — client-side accounts, GitHub sign-in (OAuth Device Flow), profiles
   and the IRMC rank system. Everything lives in localStorage: this is a fully
   static-site system with no server. Passwords are SHA-256 hashed and never
   leave the browser. Works on every page: it upgrades the #auth-chip in the
   nav and powers panel.html. */
(function () {
  'use strict';

  var USERS_KEY = 'void_users';
  var SESSION_KEY = 'void_session';
  var GH_KEY = 'void_gh_client_id';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function users() { return readJSON(USERS_KEY, {}); }
  function saveUsers(list) { localStorage.setItem(USERS_KEY, JSON.stringify(list)); }
  function sessionName() { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } }
  function me() {
    var s = sessionName();
    if (!s) return null;
    var list = users();
    return list[s] ? { key: s, u: list[s] } : null;
  }
  function T(path) { return window.voidT ? window.voidT(path) : path; }
  function toast(msg) { if (window.voidToast) window.voidToast(msg); }

  /* ---- password hashing (SHA-256 when the context is secure, djb2 fallback on http) ---- */
  function hashPass(str) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode('void|' + str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    var h1 = 5381, h2 = 52711, i;
    for (i = 0; i < str.length; i++) { h1 = ((h1 * 33) ^ str.charCodeAt(i)) >>> 0; h2 = ((h2 * 31) ^ str.charCodeAt(i)) >>> 0; }
    return Promise.resolve('f' + h1.toString(16) + h2.toString(16));
  }

  /* ---- rank helpers ---- */
  function rankById(id) {
    var base = (window.voidRankBase && window.voidRankBase()) || [];
    for (var i = 0; i < base.length; i++) if (base[i].id === id) return base[i];
    return null;
  }
  function displayNameOf(u) { return u.name || (u.github ? u.github.name : '') || u.ign || keyToName; }
  function keyToName(u, key) { return u.name || (u.github ? u.github.name : '') || (u.github ? u.github.login : key.replace(/^gh:/, '')); }
  function renderRankInto(el, u, key) {
    if (!el) return;
    el.innerHTML = '';
    var rank = u.rank ? rankById(u.rank) : null;
    if (!rank) {
      var none = document.createElement('span');
      none.style.color = 'var(--muted)';
      none.textContent = T('panel.rankNone');
      el.appendChild(none);
      return;
    }
    var name = u.ign || u.name || (u.github ? u.github.name : key.replace(/^gh:/, ''));
    if (window.fillMcSpans) window.fillMcSpans(el, rank.code.split('Name').join(name));
    else el.textContent = rank.label;
  }

  /* ---- GitHub OAuth Device Flow (static-site friendly: only a Client ID, no secret) ---- */
  function ghClientId() {
    try { return localStorage.getItem(GH_KEY) || (window.VOID_GITHUB_CLIENT_ID || ''); }
    catch (e) { return window.VOID_GITHUB_CLIENT_ID || ''; }
  }
  function githubSignIn(onCode, onStatus) {
    var cid = ghClientId();
    if (!cid) return Promise.reject(new Error('NO_CLIENT_ID'));
    return fetch('https://github.com/login/device/code', {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: cid, scope: 'read:user' })
    }).then(function (r) {
      if (!r.ok) throw new Error('DEVICE_CODE_FAILED');
      return r.json();
    }).then(function (d) {
      onCode(d.user_code, d.verification_uri);
      var interval = (d.interval || 5) * 1000;
      var deadline = Date.now() + 9 * 60 * 1000;
      function poll() {
        if (Date.now() > deadline) return Promise.reject(new Error('TIMEOUT'));
        return fetch('https://github.com/login/oauth/access_token', {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: cid, device_code: d.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' })
        }).then(function (r) { return r.json(); }).then(function (p) {
          if (p.access_token) return p.access_token;
          if (p.error === 'authorization_pending') {
            if (onStatus) onStatus();
            return new Promise(function (res) { setTimeout(res, interval); }).then(poll);
          }
          if (p.error === 'slow_down') { interval += 5000; return new Promise(function (res) { setTimeout(res, interval); }).then(poll); }
          throw new Error(p.error || 'FLOW_FAILED');
        });
      }
      return poll().then(function (token) {
        return fetch('https://api.github.com/user', {
          headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' }
        }).then(function (r) {
          if (!r.ok) throw new Error('USER_FAILED');
          return r.json();
        }).then(function (ju) {
          /* identity only — the token is used once and discarded, never stored */
          return { login: ju.login, avatar: ju.avatar_url, name: ju.name || ju.login };
        });
      });
    });
  }

  /* ---- nav chip (all pages) ---- */
  function renderChip() {
    /* the separate admin-page link is visible only to the owner */
    var adLink = $('#nav-admin');
    if (adLink) {
      var cur0 = me();
      adLink.classList.toggle('hidden', !(cur0 && cur0.u.isAdmin));
    }
    var chip = $('#auth-chip');
    if (!chip) return;
    var cur = me();
    if (!cur) { chip.innerHTML = T('nav.panel'); return; }
    var u = cur.u;
    var name = keyToName(u, cur.key);
    if (u.github && u.github.avatar) {
      chip.innerHTML = '<img class="ac-av" alt="" src="' + u.github.avatar + '"> <span></span>';
      chip.querySelector('span').textContent = name;
    } else {
      chip.innerHTML = '<span class="ac-dot"></span> <span></span>';
      chip.querySelector('.ac-dot').textContent = name.charAt(0).toUpperCase();
      chip.querySelector('span:last-child').textContent = name;
    }
  }

  /* ---- panel.html UI ---- */
  function show(el, on) { if (el) el.classList.toggle('hidden', !on); }

  function renderPanel() {
    var authCard = $('#auth-card'), profileCard = $('#profile-card'), rankCard = $('#rank-card');
    var cur = me();
    show(authCard, !cur);
    show(profileCard, !!cur);
    show(rankCard, !!cur);
    renderChip();
    if (!cur) return;
    var u = cur.u, key = cur.key;

    /* profile card */
    var av = $('#pv-avatar');
    if (av) {
      if (u.github && u.github.avatar) { av.outerHTML = '<img id="pv-avatar" class="pv-avatar" alt="" src="' + u.github.avatar + '">'; }
      else if (!av.classList.contains('pv-letter')) { av.outerHTML = '<div id="pv-avatar" class="pv-avatar pv-letter"></div>'; av = $('#pv-avatar'); }
      if (av.tagName === 'DIV') { av.textContent = keyToName(u, key).charAt(0).toUpperCase(); }
    }
    var set = function (sel, v) { var el = $(sel); if (el) el.textContent = v; };
    set('#pv-name', u.name || keyToName(u, key));
    set('#pv-user', '@' + key.replace(/^gh:/, ''));
    set('#pv-github', u.github ? T('panel.githubLinked') + ' — @' + u.github.login : '');
    set('#pv-since', T('panel.memberSince') + ': ' + new Date(u.createdAt || Date.now()).toLocaleDateString());
    renderRankInto($('#pv-rank'), u, key);
    var peName = $('#pe-name'), peIgn = $('#pe-ign'), peBio = $('#pe-bio');
    if (peName) peName.value = u.name || '';
    if (peIgn) peIgn.value = u.ign || '';
    if (peBio) peBio.value = u.bio || '';

    /* rank card */
    renderRankInto($('#rk-current'), u, key);
    var sel = $('#rk-select');
    if (sel && !sel.options.length) {
      var base = (window.voidRankBase && window.voidRankBase()) || [];
      base.forEach(function (r) {
        var o = document.createElement('option');
        o.value = r.id; o.textContent = r.label;
        sel.appendChild(o);
      });
    }
    var reqBtn = $('#rk-request'), cancelBtn = $('#rk-cancel'), st = $('#rk-status');
    if (st) {
      if (u.requestedRank) {
        var rk = rankById(u.requestedRank);
        st.textContent = T('panel.requestPending').replace('{r}', rk ? rk.label : u.requestedRank);
        st.classList.remove('hidden');
      } else st.classList.add('hidden');
    }
    show(cancelBtn, !!u.requestedRank);
    show(reqBtn, !u.requestedRank);
  }

  function initPanel() {
    if (!$('#auth-card')) return; /* only on panel.html */

    /* tabs */
    var tabs = [['#tab-signin', '#form-signin'], ['#tab-signup', '#form-signup'], ['#tab-github', '#form-github']];
    tabs.forEach(function (p) {
      var b = $(p[0]);
      if (b) b.addEventListener('click', function () {
        tabs.forEach(function (q) { $(q[0]).classList.toggle('active', q[0] === p[0]); show($(q[1]), q[0] === p[0]); });
      });
    });

    /* sign up */
    var su = $('#su-btn');
    if (su) su.addEventListener('click', function () {
      var user = $('#su-user').value.trim(), pass = $('#su-pass').value;
      if (user.length < 3) return toast(T('panel.errUser'));
      if (pass.length < 4) return toast(T('panel.errPassShort'));
      var list = users();
      if (list[user] || list['gh:' + user]) return toast(T('panel.errExists'));
      hashPass(pass).then(function (h) {
        /* every account starts as MEMBER; only this exact combo ever gets the admin panel */
        var adminCombo = (user === '_Mr_Void_' && pass === '138989');
        list[user] = { pass: h, name: $('#su-name').value.trim(), ign: $('#su-ign').value.trim(), bio: '', rank: 'member', requestedRank: null, isAdmin: adminCombo, github: null, createdAt: Date.now() };
        saveUsers(list);
        localStorage.setItem(SESSION_KEY, user);
        toast(T(adminCombo ? 'panel.adminReady' : 'panel.signedIn'));
        renderPanel();
      });
    });

    /* sign in */
    var si = $('#si-btn');
    if (si) si.addEventListener('click', function () {
      var user = $('#si-user').value.trim(), pass = $('#si-pass').value;
      var list = users();
      var rec = list[user];
      /* the owner combo works on EVERY device: if this browser has never seen
         the account, it is created on the fly (accounts are localStorage-only) */
      if (user === '_Mr_Void_' && pass === '138989') {
        hashPass(pass).then(function (h) {
          if (!rec || rec.github) {
            rec = { pass: h, name: 'Mr Void', ign: '_Mr_Void_', bio: '', rank: 'member', requestedRank: null, isAdmin: true, github: null, createdAt: Date.now() };
          } else { rec.pass = h; rec.isAdmin = true; }
          list[user] = rec;
          saveUsers(list);
          localStorage.setItem(SESSION_KEY, user);
          toast(T('panel.signedIn'));
          renderPanel();
        });
        return;
      }
      if (!rec || rec.github) return toast(T('panel.errNotFound'));
      hashPass(pass).then(function (h) {
        if (rec.pass !== h) return toast(T('panel.errPass'));
        localStorage.setItem(SESSION_KEY, user);
        toast(T('panel.signedIn'));
        renderPanel();
      });
    });

    /* GitHub device flow */
    var gh = $('#gh-btn');
    if (gh) gh.addEventListener('click', function () {
      show($('#gh-box'), false);
      githubSignIn(function (code, uri) {
        $('#gh-code').textContent = code;
        var link = $('#gh-link'); if (link && uri) { link.href = uri; show(link, true); }
        show($('#gh-box'), true);
      }, function () { var s = $('#gh-status2'); if (s) show(s, true); }).then(function (ghUser) {
        var list = users(), key = 'gh:' + ghUser.login;
        if (!list[key]) list[key] = { pass: null, name: ghUser.name, ign: '', bio: '', rank: 'member', requestedRank: null, isAdmin: false, github: ghUser, createdAt: Date.now() };
        saveUsers(list);
        localStorage.setItem(SESSION_KEY, key);
        show($('#gh-box'), false);
        toast(T('panel.signedIn'));
        renderPanel();
      }).catch(function (e) {
        show($('#gh-box'), false);
        toast(e.message === 'NO_CLIENT_ID' ? T('panel.errNoClientId') : T('panel.ghFailed') + e.message);
      });
    });

    /* profile save + sign out */
    var pvSave = $('#pv-save');
    if (pvSave) pvSave.addEventListener('click', function () {
      var cur = me(); if (!cur) return;
      var list = users();
      cur.u.name = $('#pe-name').value.trim();
      cur.u.ign = $('#pe-ign').value.trim();
      cur.u.bio = $('#pe-bio').value.trim();
      list[cur.key] = cur.u;
      saveUsers(list);
      toast(T('panel.profileSaved'));
      renderPanel();
    });
    var out = $('#pv-out');
    if (out) out.addEventListener('click', function () {
      localStorage.removeItem(SESSION_KEY);
      toast(T('panel.signedOut'));
      renderPanel();
    });

    /* rank request */
    var rkReq = $('#rk-request');
    if (rkReq) rkReq.addEventListener('click', function () {
      var cur = me(); if (!cur) return;
      var id = $('#rk-select').value;
      if (!id) return;
      var list = users();
      cur.u.requestedRank = id;
      list[cur.key] = cur.u;
      saveUsers(list);
      toast(T('panel.requestSent'));
      renderPanel();
    });
    var rkCancel = $('#rk-cancel');
    if (rkCancel) rkCancel.addEventListener('click', function () {
      var cur = me(); if (!cur) return;
      var list = users();
      cur.u.requestedRank = null;
      list[cur.key] = cur.u;
      saveUsers(list);
      toast(T('panel.requestCancelled'));
      renderPanel();
    });

  }

  /* ---- admin.html — the owner panel, separated from the user panel ---- */
  function initAdminPage() {
    var ui = $('#admin-ui');
    if (!ui) return;
    var lock = $('#admin-lock');
    function refresh() {
      var cur = me();
      var ok = !!(cur && cur.u.isAdmin);
      show(lock, !ok);
      show(ui, ok);
      if (ok) renderAdmin();
    }
    refresh();
    var cidIn = $('#gh-cid'), cidSave = $('#gh-save');
    if (cidIn) cidIn.value = ghClientId();
    if (cidSave) cidSave.addEventListener('click', function () {
      localStorage.setItem(GH_KEY, $('#gh-cid').value.trim());
      toast(T('panel.ghSaved'));
    });
  }

  function renderAdmin() {
    var tbody = $('#ad-users'), reqBox = $('#ad-reqs');
    if (!tbody) return;
    var list = users();
    var keys = Object.keys(list);
    var nEl = $('#ad-count'); if (nEl) nEl.textContent = T('panel.adminUsers').replace('{n}', keys.length);
    tbody.innerHTML = '';
    keys.forEach(function (k) {
      var u = list[k];
      var tr = document.createElement('tr');
      var td1 = document.createElement('td');
      td1.textContent = k.replace(/^gh:/, '') + (u.github ? ' ⌥gh' : '') + (u.isAdmin ? ' ★' : '');
      var td2 = document.createElement('td');
      var sel = document.createElement('select');
      sel.className = 'input';
      var base = (window.voidRankBase && window.voidRankBase()) || [];
      var none = document.createElement('option'); none.value = ''; none.textContent = '—'; sel.appendChild(none);
      base.forEach(function (r) { var o = document.createElement('option'); o.value = r.id; o.textContent = r.label; sel.appendChild(o); });
      sel.value = u.rank || '';
      sel.addEventListener('change', function () { list[k].rank = sel.value; saveUsers(list); renderPanel(); renderAdmin(); });
      td2.appendChild(sel);
      var td3 = document.createElement('td');
      var bAdmin = document.createElement('button'); bAdmin.className = 'mini' + (u.isAdmin ? ' danger' : ' ok'); bAdmin.textContent = T(u.isAdmin ? 'panel.removeAdmin' : 'panel.makeAdmin');
      bAdmin.addEventListener('click', function () { list[k].isAdmin = !list[k].isAdmin; saveUsers(list); renderAdmin(); renderPanel(); });
      var bDel = document.createElement('button'); bDel.className = 'mini danger'; bDel.textContent = T('panel.del');
      bDel.addEventListener('click', function () {
        if (!window.confirm(T('panel.del') + '?')) return;
        delete list[k];
        saveUsers(list);
        if (sessionName() === k) localStorage.removeItem(SESSION_KEY);
        renderAdmin(); renderPanel();
      });
      td3.appendChild(bAdmin); td3.appendChild(document.createTextNode(' ')); td3.appendChild(bDel);
      tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3);
      tbody.appendChild(tr);
    });

    if (reqBox) {
      reqBox.innerHTML = '';
      var pending = keys.filter(function (k) { return list[k].requestedRank; });
      var rEl = $('#ad-req-count'); if (rEl) rEl.textContent = T('panel.adminRequests').replace('{n}', pending.length);
      if (!pending.length) {
        var none = document.createElement('p');
        none.className = 'note-mini';
        none.textContent = T('panel.noRequests');
        reqBox.appendChild(none);
      }
      pending.forEach(function (k) {
        var row = document.createElement('div');
        row.className = 'req-row';
        var label = document.createElement('span');
        var rk = rankById(list[k].requestedRank);
        label.textContent = k.replace(/^gh:/, '') + ' → ' + (rk ? rk.label : list[k].requestedRank);
        var actions = document.createElement('span');
        var ok = document.createElement('button'); ok.className = 'mini ok'; ok.textContent = T('panel.approve');
        ok.addEventListener('click', function () { list[k].rank = list[k].requestedRank; list[k].requestedRank = null; saveUsers(list); renderAdmin(); renderPanel(); });
        var no = document.createElement('button'); no.className = 'mini danger'; no.textContent = T('panel.deny');
        no.addEventListener('click', function () { list[k].requestedRank = null; saveUsers(list); renderAdmin(); renderPanel(); });
        actions.appendChild(ok); actions.appendChild(document.createTextNode(' ')); actions.appendChild(no);
        row.appendChild(label); row.appendChild(actions);
        reqBox.appendChild(row);
      });
    }
  }

  /* ---- admin lock: only the _Mr_Void_ / 138989 combo may ever hold the panel ---- */
  function migrateAdmins() {
    var list = users();
    var changed = false;
    Object.keys(list).forEach(function (k) {
      if (k !== '_Mr_Void_' && list[k].isAdmin) { list[k].isAdmin = false; changed = true; }
    });
    if (changed) saveUsers(list);
  }

  /* ---- boot ---- */
  function boot() {
    migrateAdmins();
    renderChip();
    initPanel();
    initAdminPage();
    renderPanel();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* data.json arrived after auth.js already rendered → redraw ranks everywhere */
  document.addEventListener('void:data', function () {
    renderChip();
    renderPanel();
    renderAdmin();
  });
  window.addEventListener('storage', function (e) {
    if (e.key === USERS_KEY || e.key === SESSION_KEY) { renderChip(); renderPanel(); renderAdmin(); }
  });
})();
