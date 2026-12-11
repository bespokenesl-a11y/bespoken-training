/*
 * staff-session.js — fetch helper for the staff pages (admin.html, trainer.html).
 *
 * Supabase access tokens last about an hour. The refresh token saved in
 * bt-session lets us get a new one without asking the person to sign in again.
 *
 *   var authFetch = StaffSession.createAuthFetch({ url, anonKey, storageKey, loginUrl });
 *   authFetch("/rest/v1/...", { method: "PATCH", body: ... })  // returns a fetch Promise<Response>
 *
 * Before a request: if the access token expires within 60 seconds, refresh first.
 * After a request: on 401, or an expired-JWT error, refresh once and retry once.
 * If the refresh fails: clear the session and go to the login page with
 * ?expired=1 so it can say "Your session expired — please sign in again."
 *
 * Never log tokens.
 */
(function(){
  "use strict";

  var EARLY_REFRESH_SECONDS = 60;
  var EXPIRED_BODY = /JWT expired|token is expired|bad_jwt/i;

  function decodeExp(token){
    try {
      var part = String(token).split(".")[1];
      if (!part) return null;
      part = part.replace(/-/g, "+").replace(/_/g, "/");
      while (part.length % 4) part += "=";
      var payload = JSON.parse(atob(part));
      return typeof payload.exp === "number" ? payload.exp : null;
    } catch(e){ return null; }
  }

  function createAuthFetch(cfg){
    var SUPABASE_URL = cfg.url;
    var ANON_KEY = cfg.anonKey;
    var STORAGE_KEY = cfg.storageKey || "bt-session";
    var LOGIN_URL = cfg.loginUrl || "staff-login.html";

    var refreshing = null;   // one refresh at a time, shared by parallel requests
    var redirecting = false;

    function loadSession(){
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
      catch(e){ return null; }
    }

    function expiresSoon(session){
      var exp = session && decodeExp(session.access_token);
      if (!exp) return false;  // unknown: let the server decide
      return exp - Date.now() / 1000 < EARLY_REFRESH_SECONDS;
    }

    // Resolves to the new session, or null if the refresh failed.
    function refreshSession(){
      if (refreshing) return refreshing;
      var before = loadSession();
      refreshing = (function(){
        if (!before || !before.refresh_token) return Promise.resolve(null);
        return fetch(SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: { "apikey": ANON_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: before.refresh_token })
        }).then(function(res){
          if (!res.ok) {
            // Another tab may have refreshed with this same token already.
            var now = loadSession();
            if (now && now.access_token && now.access_token !== before.access_token && !expiresSoon(now)) return now;
            return null;
          }
          return res.json().then(function(data){
            if (!data || !data.access_token) return null;
            var next = {};
            for (var k in before) next[k] = before[k];
            next.access_token = data.access_token;
            next.refresh_token = data.refresh_token || before.refresh_token;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            return next;
          });
        }).catch(function(){ return null; });
      })();
      refreshing.then(function(){ refreshing = null; });
      return refreshing;
    }

    function sessionExpired(){
      if (redirecting) return;
      redirecting = true;
      localStorage.removeItem(STORAGE_KEY);
      location.href = LOGIN_URL + (LOGIN_URL.indexOf("?") === -1 ? "?" : "&") + "expired=1";
    }

    function send(path, opts, session){
      var headers = {
        "apikey": ANON_KEY,
        "Authorization": "Bearer " + ((session && session.access_token) || ""),
        "Content-Type": "application/json"
      };
      if (opts.headers){ for (var k in opts.headers){ headers[k] = opts.headers[k]; } }
      var init = {};
      for (var o in opts){ if (o !== "headers") init[o] = opts[o]; }
      init.headers = headers;
      return fetch(SUPABASE_URL + path, init);
    }

    function looksExpired(res){
      if (res.ok) return Promise.resolve(false);
      if (res.status === 401) return Promise.resolve(true);
      return res.clone().text().then(function(t){ return EXPIRED_BODY.test(t || ""); })
        .catch(function(){ return false; });
    }

    // A promise that never settles, so callers don't flash errors while the page leaves.
    function hold(){ return new Promise(function(){}); }

    return function authFetch(path, opts){
      opts = opts || {};
      var session = loadSession();
      var hasSession = !!(session && session.access_token);
      var refreshed = null;  // result of this request's one refresh attempt
      var ready = (hasSession && expiresSoon(session))
        ? refreshSession().then(function(next){ refreshed = next || false; return next || session; })
        : Promise.resolve(session);

      return ready.then(function(current){
        return send(path, opts, current).then(function(res){
          if (!hasSession) return res;  // nothing to renew
          return looksExpired(res).then(function(expired){
            if (!expired) return res;
            if (refreshed){ return res; }                          // already renewed: don't loop
            if (refreshed === false){ sessionExpired(); return hold(); }  // renewal already failed
            return refreshSession().then(function(next){
              if (!next){ sessionExpired(); return hold(); }
              return send(path, opts, next);
            });
          });
        });
      });
    };
  }

  window.StaffSession = { createAuthFetch: createAuthFetch, _decodeExp: decodeExp };
})();
