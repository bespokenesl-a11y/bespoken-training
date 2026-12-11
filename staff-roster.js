/*
 * Bespoken English — shared staff roster.
 *
 * Used by admin.html (mode "admin": every student, plus admin-only columns
 * and controls) and trainer.html (mode "trainer": only the trainer's own
 * students, view + assign/unassign sounds + notes).
 *
 * Each student row has:
 *   - a name link that opens their signup information;
 *   - three track links (Language Clarity, B-ESL, Vocabulary), each opening
 *     that student's objectives, training status, pre/post-test results and
 *     notes under the row.
 *
 * Only the admin starts or approves rounds and records results. Row-level
 * security enforces the same rules server-side; the UI just doesn't offer
 * controls a trainer can't use.
 *
 * Database names are unchanged: the B-ESL track is still "grammar" in the
 * database (grammar_diagnostic_results, progress_log.track_id = 'grammar').
 */
(function(){
"use strict";

var TRACKS = [
  { key: "lc",    label: "Language Clarity", noteTrack: "language_clarity" },
  { key: "besl",  label: "B-ESL",            noteTrack: "grammar" },
  { key: "vocab", label: "Vocabulary",       noteTrack: "vocabulary" }
];
var NOTE_TRACK_LABEL = { language_clarity: "Language Clarity", grammar: "B-ESL", vocabulary: "Vocabulary" };

var VOCAB_CATEGORIES = { con: "Consulting", fin: "Finance", gre: "GRE", med: "Medical", sat: "SAT" };
var VOCAB_ORDER = ["sat", "gre", "con", "fin", "med"];
var VOCAB_ROUND_SIZE = 10;

var PROFILE_FIELDS = "id,full_name,email,company,student_type,country_of_origin,primary_language,education,birthday,home_address,cell_phone,trainer_id,created_at";

// ---------- styles (shared by both pages) ----------
var CSS = [
".sr-table{width:100%; border-collapse:collapse; font-size:14px;}",
".sr-scroll{overflow-x:auto;}",
".sr-table > tbody > tr > td{vertical-align:top;}",
".sr-link{background:none; border:none; padding:0; color:var(--ice); font:inherit; cursor:pointer; text-decoration:underline; text-align:left;}",
".sr-name{font-weight:700;}",
".sr-tracks{display:flex; flex-wrap:wrap; gap:6px;}",
".sr-track{background:transparent; color:var(--ice); border:1px solid var(--line); border-radius:999px; padding:4px 10px; font-size:12px; cursor:pointer; white-space:nowrap;}",
".sr-track.on, .sr-link.on{background:var(--ice); color:var(--navy); border-color:var(--ice); text-decoration:none;}",
".sr-link.on{border-radius:4px; padding:0 4px;}",
".sr-table > tbody > tr.sr-detail > td{padding:0 0 14px; border-bottom:1px solid var(--line);}",
".sr-panel{background:#0f1440; border:1px solid var(--line); border-radius:10px; padding:14px 16px; margin-top:4px;}",
".sr-panel h3{margin:0 0 10px; font-size:16px;}",
".sr-panel h4{margin:16px 0 6px; font-size:13px; text-transform:uppercase; letter-spacing:.04em; color:var(--gray);}",
".sr-panel h4:first-of-type{margin-top:4px;}",
".sr-info{display:grid; grid-template-columns:minmax(130px,max-content) 1fr; gap:6px 16px; font-size:14px; margin:0;}",
".sr-info dt{color:var(--gray);}",
".sr-info dd{margin:0; word-break:break-word;}",
".sr-np{color:var(--gray); font-style:italic;}",
".sr-sub{width:100%; border-collapse:collapse; font-size:13px; margin:4px 0;}",
".sr-sub th{font-size:11px; padding:4px 8px;}",
".sr-sub td{padding:6px 8px; border-bottom:1px solid var(--line);}",
".sr-card{border:1px solid var(--line); border-radius:8px; padding:10px 12px; margin-top:8px; background:var(--navy2);}",
".sr-card-top{display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;}",
".sr-sound{display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 0; border-top:1px solid var(--line);}",
".sr-sound:first-of-type{border-top:none;}",
".sr-sound .sr-sound-main{flex:1 1 220px; min-width:0;}",
".sr-sound .sr-sound-actions{display:flex; gap:6px; flex-wrap:wrap; align-items:center; flex:1 1 260px;}",
".sr-sound .sr-sound-actions input{flex:1; min-width:120px;}",
".sr-muted{color:var(--gray); font-size:12px;}",
".sr-line{font-size:13px; color:var(--ice); margin:4px 0;}",
".sr-note{background:var(--navy2); border:1px solid var(--line); border-radius:8px; padding:8px 10px; margin-bottom:6px; font-size:13px;}",
".sr-note .sr-muted{margin-bottom:2px;}",
".sr-form{display:flex; flex-wrap:wrap; gap:8px; align-items:flex-end; margin-top:8px;}",
".sr-form textarea{flex:1 1 100%; min-height:56px; width:100%;}",
".sr-soon{border:1px dashed var(--line); border-radius:8px; padding:10px 12px; color:var(--gray); font-size:13px;}",
".sr-msg{font-size:12px; margin-top:4px;}",
".sr-score{display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-top:6px;}",
".sr-score input[type=number]{width:72px;}",
".sr-result{margin-top:4px;}",
"@media (max-width:720px){",
"  .sr-scroll{overflow-x:visible;}",
"  .sr-table > thead{display:none;}",
"  .sr-table, .sr-table > tbody, .sr-table > tbody > tr, .sr-table > tbody > tr > td{display:block; width:100%;}",
"  .sr-table > tbody > tr.sr-row{border:1px solid var(--line); border-radius:10px; margin-top:12px; padding:4px 0;}",
"  .sr-table > tbody > tr.sr-row > td{border:none; padding:5px 12px;}",
"  .sr-table > tbody > tr.sr-row > td[data-label]::before{content:attr(data-label); display:block; font-size:11px; color:var(--gray); text-transform:uppercase; letter-spacing:.03em;}",
"  .sr-table > tbody > tr.sr-detail > td{border:none; padding:0;}",
"  .sr-panel{padding:12px;}",
"  .sr-info{grid-template-columns:1fr; gap:2px;}",
"  .sr-info dd{margin-bottom:8px;}",
"  .sr-sub{display:block; overflow-x:auto;}",
"}"
].join("\n");

function injectCss(){
  if (document.getElementById("sr-style")) return;
  var s = document.createElement("style");
  s.id = "sr-style";
  s.textContent = CSS;
  document.head.appendChild(s);
}

// ---------- small helpers ----------
function el(tag, attrs, children){
  var n = document.createElement(tag);
  if (attrs){
    Object.keys(attrs).forEach(function(k){
      if (k === "text") n.textContent = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
  }
  (children || []).forEach(function(c){ if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
  return n;
}
function esc(s){
  var d = document.createElement("div");
  d.textContent = (s === null || s === undefined) ? "" : String(s);
  return d.innerHTML;
}
function fmtDate(iso){
  if (!iso) return "—";
  // Plain dates (YYYY-MM-DD) are shown as written, without a timezone shift.
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
function todayStr(){
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function isBlank(v){ return v === null || v === undefined || String(v).trim() === ""; }
function studentTypeLabel(t){
  if (t === "corporate_sponsor") return "Corporate sponsored";
  if (t === "private") return "Private";
  return t || "";
}
function pctText(p){ return (p === null || p === undefined || isNaN(p)) ? "—" : Math.round(p) + "%"; }
function msgEl(){ return el("div", { class: "sr-msg" }); }
function setMsg(m, text, ok){ m.style.color = ok ? "var(--ok)" : "var(--bad)"; m.textContent = text || ""; }

// ---------- vocabulary logic (single copy, used by both pages) ----------
function vocabPoolFromResults(results){
  var byCategory = {};
  if (!results) return byCategory;
  Object.keys(results).forEach(function(cat){
    var c = results[cat];
    if (!c) return;
    byCategory[cat] = { pct: c.pct, score: c.score, total: c.total || 0, missed: (c.missed || []).slice() };
  });
  return byCategory;
}

// Per-category training state from the pre-test's missed words plus that
// category's rounds. A word gets at most 2 passes (initial + 1 retry).
function computeCategoryState(categoryResult, rounds){
  var missedWords = (categoryResult && categoryResult.missed) || [];
  var attempts = {}, lastStatus = {}, inOpenRound = {};
  var sorted = (rounds || []).slice().sort(function(a, b){ return a.round_number - b.round_number; });
  sorted.forEach(function(r){
    (r.words || []).forEach(function(w){
      attempts[w.word] = (attempts[w.word] || 0) + 1;
      if (r.status === "assigned"){ inOpenRound[w.word] = true; }
      else { lastStatus[w.word] = w.status; inOpenRound[w.word] = false; }
    });
  });
  var untrainedPool = [], retryPool = [], inProgress = [], masteredCount = 0;
  missedWords.forEach(function(word){
    var n = attempts[word] || 0;
    if (n === 0){ untrainedPool.push(word); return; }
    if (inOpenRound[word]){ inProgress.push(word); return; }
    var status = lastStatus[word];
    if (n === 1 && status !== "correct"){ retryPool.push(word); return; }
    if (status === "correct") masteredCount++;
  });
  var resolvedCount = missedWords.length - untrainedPool.length - retryPool.length - inProgress.length;
  var openRound = sorted.filter(function(r){ return r.status === "assigned"; })[0] || null;
  var lastRound = sorted.length ? sorted[sorted.length - 1] : null;
  var trainingComplete = (untrainedPool.length === 0 && retryPool.length === 0 && inProgress.length === 0 && sorted.length > 0);
  return {
    totalMissed: missedWords.length,
    untrainedPool: untrainedPool, retryPool: retryPool, inProgress: inProgress,
    masteredCount: masteredCount, resolvedCount: resolvedCount,
    openRound: openRound, lastRound: lastRound, rounds: sorted,
    trainingComplete: trainingComplete,
    readyForPostTest: trainingComplete && lastRound && lastRound.status === "ready_for_post_test" && !lastRound.post_test_result_id,
    postTestTaken: trainingComplete && lastRound && !!lastRound.post_test_result_id
  };
}
function nextVocabBatch(state){
  var batch = [];
  state.retryPool.forEach(function(w){ if (batch.length < VOCAB_ROUND_SIZE) batch.push(w); });
  state.untrainedPool.forEach(function(w){ if (batch.length < VOCAB_ROUND_SIZE) batch.push(w); });
  return batch;
}
function vocabBadgeHtml(state){
  if (state.postTestTaken){
    var pct = state.lastRound.post_test_pct;
    return '<span class="badge ' + (pct >= 90 ? "pass" : "fail") + '">Post-test: ' + (pct != null ? Math.round(pct) + "%" : "recorded") + '</span>';
  }
  if (state.readyForPostTest) return '<span class="badge ready">Ready for post-test</span>';
  if (state.openRound) return '<span class="badge training">Round ' + state.openRound.round_number + ' in training</span>';
  if (state.untrainedPool.length + state.retryPool.length > 0) return '<span class="badge idle">' + (state.rounds.length ? "Between rounds" : "Not started") + '</span>';
  return "";
}

// ---------- the roster ----------
// ---------- Language Clarity post-test scores ----------
// 90 or higher meets the objective. Progress counts come only from scores.
var LC_GOAL = 90;
function lcScoreState(o){
  if (o.post_test_pct === null || o.post_test_pct === undefined) return "untested";
  return o.post_test_pct >= LC_GOAL ? "met" : "continue";
}
function lcResultHtml(o){
  var st = lcScoreState(o);
  if (st === "untested") return '<span class="badge idle">Not yet tested</span>';
  var when = o.post_test_date ? ' <span class="sr-muted">post-test ' + esc(fmtDate(o.post_test_date)) + '</span>' : "";
  if (st === "met") return '<span class="badge pass">Objective met</span> <span class="sr-muted">' + esc(o.post_test_pct) + '</span>' + when;
  return '<span class="badge training">' + esc(o.post_test_pct) + ' · Continue training</span>' + when;
}
function lcProgress(objectives){
  var assigned = objectives.filter(function(o){ return o.status !== "available"; });
  return {
    total: objectives.length,
    assigned: assigned.length,
    tested: assigned.filter(function(o){ return lcScoreState(o) !== "untested"; }).length,
    met: assigned.filter(function(o){ return lcScoreState(o) === "met"; }).length
  };
}

function mount(opts){
  injectCss();
  var api = opts.authFetch;
  var isAdmin = opts.mode === "admin";
  var container = opts.container;
  var extraHeaders = opts.extraHeaders || [];
  var renderExtraCells = opts.renderExtraCells || function(){};
  var onDataChanged = opts.onDataChanged || function(){};

  function getJson(path){
    return api(path).then(function(r){ if (!r.ok) throw new Error("load"); return r.json(); });
  }
  // Writes ask for the changed rows back, so a write that row-level security
  // silently filtered out is reported instead of looking saved.
  function write(method, path, body){
    return api(path, { method: method, headers: { "Prefer": "return=representation" }, body: JSON.stringify(body) })
      .then(function(r){
        return r.json().catch(function(){ return null; }).then(function(data){
          if (!r.ok) throw new Error((data && data.message) || "Couldn't save that.");
          if (Array.isArray(data) && data.length === 0) throw new Error("Not saved — you may not have permission to change this.");
          return data;
        });
      });
  }

  var students = [];
  var colCount = 5 + extraHeaders.length;

  function render(){
    container.innerHTML = "";
    if (!students.length){
      container.appendChild(el("div", { class: "empty", text: isAdmin ? "No student accounts yet." : "No students are assigned to you yet — ask the admin to assign you some." }));
      return;
    }
    var headRow = el("tr", null, ["Name", "Email", "Company", "Type", "Training"].concat(extraHeaders).map(function(h){ return el("th", { text: h }); }));
    var tbody = el("tbody");
    var table = el("table", { class: "sr-table", id: "rosterTable" }, [el("thead", null, [headRow]), tbody]);
    students.forEach(function(p){ renderStudent(tbody, p); });
    container.appendChild(el("div", { class: "sr-scroll" }, [table]));
  }

  function renderStudent(tbody, p){
    var tr = el("tr", { class: "sr-row" });
    var detailTr = el("tr", { class: "sr-detail hidden" });
    var detailTd = el("td", { colspan: String(colCount) });
    detailTr.appendChild(detailTd);
    var openKey = null;
    var buttons = {};

    function open(key){
      Object.keys(buttons).forEach(function(k){
        var on = k === key && openKey !== key;
        buttons[k].classList.toggle("on", on);
        buttons[k].setAttribute("aria-expanded", on ? "true" : "false");
      });
      if (openKey === key){ openKey = null; detailTr.classList.add("hidden"); detailTd.innerHTML = ""; return; }
      openKey = key;
      detailTr.classList.remove("hidden");
      detailTd.innerHTML = "";
      var panel = el("div", { class: "sr-panel" });
      detailTd.appendChild(panel);
      if (key === "info") renderInfo(panel, p);
      else if (key === "lc") renderLc(panel, p);
      else if (key === "besl") renderBesl(panel, p);
      else if (key === "vocab") renderVocab(panel, p);
    }

    buttons.info = el("button", { class: "sr-link sr-name", type: "button", text: p.full_name || p.email || "(no name)", "aria-label": (p.full_name || p.email || "Student") + " — signup information", onclick: function(){ open("info"); } });
    tr.appendChild(el("td", { "data-label": "Name" }, [buttons.info]));
    tr.appendChild(el("td", { "data-label": "Email", text: p.email || "—" }));
    tr.appendChild(el("td", { "data-label": "Company", text: p.company || "—" }));
    tr.appendChild(el("td", { "data-label": "Type", text: studentTypeLabel(p.student_type) || "—" }));
    var trackWrap = el("div", { class: "sr-tracks" });
    TRACKS.forEach(function(t){
      buttons[t.key] = el("button", { class: "sr-track", type: "button", text: t.label, onclick: function(){ open(t.key); } });
      trackWrap.appendChild(buttons[t.key]);
    });
    tr.appendChild(el("td", { "data-label": "Training" }, [trackWrap]));
    renderExtraCells(tr, p);
    tbody.appendChild(tr);
    tbody.appendChild(detailTr);
  }

  // ----- signup information -----
  function renderInfo(panel, p){
    panel.appendChild(el("h3", { text: "Signup information" }));
    var rows = [
      ["Name", p.full_name], ["Email", p.email], ["Company", p.company],
      ["Student type", studentTypeLabel(p.student_type)],
      ["Country of origin", p.country_of_origin], ["Primary language", p.primary_language],
      ["Education", p.education], ["Birthday", p.birthday ? fmtDate(p.birthday) : ""],
      ["Home address", p.home_address], ["Cell phone", p.cell_phone]
    ];
    var dl = el("dl", { class: "sr-info" });
    rows.forEach(function(r){
      dl.appendChild(el("dt", { text: r[0] }));
      dl.appendChild(isBlank(r[1]) ? el("dd", { class: "sr-np", text: "Not provided" }) : el("dd", { text: r[1] }));
    });
    panel.appendChild(dl);
  }

  // ----- notes (progress_log), one track at a time -----
  function renderNotes(box, p, noteTrack){
    box.innerHTML = "";
    box.appendChild(el("div", { class: "empty", text: "Loading notes…" }));
    getJson("/rest/v1/progress_log?user_id=eq." + encodeURIComponent(p.id) + "&track_id=eq." + noteTrack + "&select=id,session_date,objective_key,notes,created_at&order=session_date.desc,created_at.desc")
      .then(function(rows){
        box.innerHTML = "";
        if (!rows.length) box.appendChild(el("div", { class: "empty", text: "No notes yet." }));
        rows.forEach(function(n){
          var meta = fmtDate(n.session_date) + (n.objective_key ? " · " + n.objective_key : "");
          box.appendChild(el("div", { class: "sr-note" }, [el("div", { class: "sr-muted", text: meta }), el("div", { text: n.notes || "" })]));
        });
        var date = el("input", { type: "date" }); date.value = todayStr();
        var obj = el("input", { type: "text", placeholder: "Objective (optional)" });
        var text = el("textarea", { placeholder: "Add a " + NOTE_TRACK_LABEL[noteTrack] + " note" });
        var m = msgEl();
        var btn = el("button", { class: "btn", type: "button", text: "Add note" });
        btn.addEventListener("click", function(){
          var t = text.value.trim();
          if (!t){ setMsg(m, "Write a note first."); return; }
          btn.disabled = true; btn.textContent = "Saving…";
          write("POST", "/rest/v1/progress_log", { user_id: p.id, session_date: date.value || todayStr(), track_id: noteTrack, objective_key: obj.value.trim() || null, notes: t })
            .then(function(){ renderNotes(box, p, noteTrack); })
            .catch(function(e){ btn.disabled = false; btn.textContent = "Add note"; setMsg(m, e.message); });
        });
        box.appendChild(el("div", { class: "sr-form" }, [el("label", { class: "field" }, ["Date", date]), el("label", { class: "field" }, ["Objective", obj]), text, btn]));
        box.appendChild(m);
      })
      .catch(function(){ box.innerHTML = ""; box.appendChild(el("div", { class: "empty", text: "Couldn't load notes." })); });
  }

  function section(panel, title){
    panel.appendChild(el("h4", { text: title }));
    var box = el("div");
    panel.appendChild(box);
    return box;
  }
  function loading(panel){ panel.appendChild(el("div", { class: "empty", text: "Loading…" })); }

  function signedUrl(path){
    return api("/storage/v1/object/sign/recordings/" + path, { method: "POST", body: JSON.stringify({ expiresIn: 3600 }) })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){ return d && d.signedURL ? opts.supabaseUrl + "/storage/v1" + d.signedURL : null; })
      .catch(function(){ return null; });
  }

  // =========== Language Clarity ===========
  function renderLc(panel, p){
    panel.innerHTML = "";
    panel.appendChild(el("div", { class: "sr-card-top" }, [
      el("h3", { text: "Language Clarity" }),
      el("a", { class: "mini-btn", href: "clarity-focus.html?student=" + encodeURIComponent(p.id), target: "_blank", rel: "noopener", text: "View as this student" })
    ]));
    loading(panel);
    Promise.all([
      getJson("/rest/v1/language_clarity_sound_objectives?user_id=eq." + encodeURIComponent(p.id) + "&select=id,round,position,phoneme,category,gloss,heard,freq_label,example_word,status,assigned_note,pending_sri_migration,post_test_pct,post_test_date&order=round.desc,category.asc"),
      getJson("/rest/v1/language_clarity_rounds?user_id=eq." + encodeURIComponent(p.id) + "&select=id,user_id,round_number,participant_type,status,requested_at,approved_at,declined_at,completed_at,pre_test_result_id,post_test_result_id&order=round_number.asc"),
      getJson("/rest/v1/language_clarity_results?user_id=eq." + encodeURIComponent(p.id) + "&select=id,test_type,round,session_date,created_at,recording_path&order=created_at.asc")
    ]).then(function(d){
      panel.removeChild(panel.lastChild);
      var objectives = d[0], rounds = d[1], results = d[2];
      var reload = function(){ renderLc(panel, p); onDataChanged("lc"); };

      var prog = lcProgress(objectives);
      var objBox = section(panel, "Objectives — " + prog.assigned + " of " + prog.total + " sounds assigned");
      if (prog.assigned){
        objBox.appendChild(el("div", { class: "sr-line", html: "<b>" + prog.met + " of " + prog.assigned + "</b> assigned sounds met (post-test " + LC_GOAL + " or higher) · " + prog.tested + " tested so far" }));
      }
      renderLcObjectives(objBox, objectives, reload);
      renderLcStatus(section(panel, "Training status"), p, rounds, results, reload);
      renderLcResults(section(panel, "Pre-test and post-test results"), rounds, results);
      renderNotes(section(panel, "Notes"), p, "language_clarity");
    }).catch(function(){
      panel.removeChild(panel.lastChild);
      panel.appendChild(el("div", { class: "empty", text: "Couldn't load Language Clarity data." }));
    });
  }

  function renderLcObjectives(box, objectives, reload){
    if (!objectives.length){
      box.appendChild(el("div", { class: "empty", text: "No sounds yet. They appear here once the student's PSA is generated." }));
      return;
    }
    var byRound = {};
    objectives.forEach(function(o){ (byRound[o.round] = byRound[o.round] || []).push(o); });
    Object.keys(byRound).map(Number).sort(function(a, b){ return b - a; }).forEach(function(rn){
      box.appendChild(el("div", { class: "sr-line", html: "<b>Round " + esc(rn) + "</b>" }));
      var byCat = {};
      byRound[rn].forEach(function(o){ (byCat[o.category] = byCat[o.category] || []).push(o); });
      var order = (window.LCTaxonomy && window.LCTaxonomy.CATEGORY_ORDER) || [];
      var cats = order.filter(function(c){ return byCat[c]; });
      Object.keys(byCat).forEach(function(c){ if (cats.indexOf(c) === -1) cats.push(c); });
      cats.forEach(function(cat){
        var card = el("div", { class: "sr-card" }, [el("div", { html: "<b>" + esc(cat) + "</b>" + (byCat[cat][0].pending_sri_migration ? ' <span class="badge idle">pending S.R.I. migration</span>' : "") })]);
        byCat[cat].forEach(function(o){ card.appendChild(renderSound(o, reload)); });
        box.appendChild(card);
      });
    });
  }

  // One Assign/Unassign toggle (status is "assigned" or "available"). A met
  // sound stays assigned and open for practice until someone unassigns it.
  function renderSound(o, reload){
    var isAssigned = o.status === "assigned";
    var label = (window.LCTaxonomy && window.LCTaxonomy.soundLabel) ? window.LCTaxonomy.soundLabel(o.position, o.phoneme, o.gloss) : ("/" + o.phoneme + "/");
    var main = el("div", { class: "sr-sound-main", html:
      esc(label) + ' <span class="badge ' + (isAssigned ? "ready" : "idle") + '">' + (isAssigned ? "Assigned" : "Available") + '</span>' +
      '<div class="sr-muted">heard /' + esc(o.heard || "") + '/' + (o.freq_label ? " · " + esc(o.freq_label) : "") + (o.example_word ? " · " + esc(o.example_word) : "") + '</div>' +
      ((isAssigned || lcScoreState(o) !== "untested") ? '<div class="sr-result">' + lcResultHtml(o) + '</div>' : "") });
    if (isAdmin && (isAssigned || lcScoreState(o) !== "untested")) main.appendChild(renderScoreControl(o, reload));
    var m = msgEl();
    var toggle = el("button", { class: "mini-btn", type: "button", text: isAssigned ? "Unassign" : "Assign", "aria-pressed": isAssigned ? "true" : "false" });
    toggle.addEventListener("click", function(){
      toggle.disabled = true;
      var body = isAssigned ? { status: "available", assigned_at: null } : { status: "assigned", assigned_at: new Date().toISOString() };
      write("PATCH", "/rest/v1/language_clarity_sound_objectives?id=eq." + encodeURIComponent(o.id), body)
        .then(reload)
        .catch(function(e){ toggle.disabled = false; setMsg(m, e.message); });
    });
    var note = el("input", { type: "text", placeholder: "Note — what was covered / observed" });
    note.value = o.assigned_note || "";
    var save = el("button", { class: "mini-btn", type: "button", text: "Save note" });
    save.addEventListener("click", function(){
      save.disabled = true;
      write("PATCH", "/rest/v1/language_clarity_sound_objectives?id=eq." + encodeURIComponent(o.id), { assigned_note: note.value })
        .then(function(){ save.disabled = false; setMsg(m, "Note saved.", true); setTimeout(function(){ m.textContent = ""; }, 1500); })
        .catch(function(e){ save.disabled = false; setMsg(m, e.message); });
    });
    return el("div", { class: "sr-sound" }, [main, el("div", { class: "sr-sound-actions" }, [toggle, note, save]), m]);
  }

  // Admin only (the database refuses anyone else): post-test score and date.
  function renderScoreControl(o, reload){
    var scored = lcScoreState(o) !== "untested";
    var pct = el("input", { type: "number", min: "0", max: "100", step: "1", placeholder: "0–100", "aria-label": "Post-test score (0 to 100)" });
    if (scored) pct.value = o.post_test_pct;
    var date = el("input", { type: "date", "aria-label": "Post-test date" });
    date.value = o.post_test_date || todayStr();
    var save = el("button", { class: "mini-btn", type: "button", text: scored ? "Update score" : "Save score" });
    var m = msgEl();
    var url = "/rest/v1/language_clarity_sound_objectives?id=eq." + encodeURIComponent(o.id);
    save.addEventListener("click", function(){
      var v = pct.value.trim();
      var n = Number(v);
      if (v === "" || !/^\d+$/.test(v) || n < 0 || n > 100){ setMsg(m, "Enter a whole number from 0 to 100."); return; }
      if (!date.value){ setMsg(m, "Pick the post-test date."); return; }
      save.disabled = true;
      write("PATCH", url, { post_test_pct: n, post_test_date: date.value })
        .then(reload)
        .catch(function(e){ save.disabled = false; setMsg(m, e.message); });
    });
    var kids = [el("span", { class: "sr-muted", text: "Post-test score" }), pct, date, save];
    if (scored){
      var clear = el("button", { class: "mini-btn", type: "button", text: "Clear" });
      clear.addEventListener("click", function(){
        if (!confirm("Clear this sound's post-test score?")) return;
        clear.disabled = true;
        write("PATCH", url, { post_test_pct: null, post_test_date: null })
          .then(reload)
          .catch(function(e){ clear.disabled = false; setMsg(m, e.message); });
      });
      kids.push(clear);
    }
    return el("div", {}, [el("div", { class: "sr-score" }, kids), m]);
  }

  var LC_ROUND_LABEL = { pending_approval: "Pending approval", active: "Active", complete: "Complete", declined: "Declined" };

  function renderLcStatus(box, p, rounds, results, reload){
    if (!rounds.length){
      box.appendChild(el("div", { class: "sr-line", text: "No training round started yet." }));
      if (isAdmin){
        var typeSel = el("select", null, [el("option", { value: "private", text: "Private" }), el("option", { value: "corporate", text: "Corporate sponsor" })]);
        var m = msgEl();
        var start = el("button", { class: "mini-btn", type: "button", text: "Start Round 1" });
        start.addEventListener("click", function(){
          start.disabled = true;
          var ptype = typeSel.value, now = new Date().toISOString();
          write("POST", "/rest/v1/language_clarity_rounds", {
            user_id: p.id, round_number: 1, participant_type: ptype,
            status: ptype === "corporate" ? "pending_approval" : "active",
            requested_at: now, approved_at: ptype === "corporate" ? null : now
          }).then(reload).catch(function(e){ start.disabled = false; setMsg(m, e.message); });
        });
        box.appendChild(el("div", { class: "sr-form" }, [typeSel, start]));
        box.appendChild(m);
      }
      return;
    }
    rounds.forEach(function(r){ box.appendChild(renderLcRound(r, results, reload)); });
  }

  function renderLcRound(r, results, reload){
    var pill = r.status === "active" ? "active" : (r.status === "pending_approval" ? "pending" : "none");
    var card = el("div", { class: "sr-card" });
    card.appendChild(el("div", { class: "sr-card-top", html:
      '<div><b>Round ' + esc(r.round_number) + '</b> <span class="sr-muted">' + esc(r.participant_type === "corporate" ? "Corporate sponsor" : "Private") + '</span></div>' +
      '<span class="pill ' + pill + '">' + esc(LC_ROUND_LABEL[r.status] || r.status) + '</span>' }));
    var bits = [];
    if (r.requested_at) bits.push("requested " + fmtDate(r.requested_at));
    if (r.approved_at) bits.push("approved " + fmtDate(r.approved_at));
    if (r.declined_at) bits.push("declined " + fmtDate(r.declined_at));
    if (r.completed_at) bits.push("closed " + fmtDate(r.completed_at));
    if (bits.length) card.appendChild(el("div", { class: "sr-muted", text: bits.join(" · ") }));
    if (!isAdmin) return card;

    var m = msgEl();
    var actions = el("div", { class: "sr-form" });
    function patchRound(fields, btn){
      btn.disabled = true;
      write("PATCH", "/rest/v1/language_clarity_rounds?id=eq." + encodeURIComponent(r.id), fields)
        .then(reload).catch(function(e){ btn.disabled = false; setMsg(m, e.message); });
    }
    function button(text, fn){ var b = el("button", { class: "mini-btn", type: "button", text: text }); b.addEventListener("click", function(){ fn(b); }); actions.appendChild(b); return b; }

    if (r.status === "pending_approval"){
      button("Approve", function(b){ patchRound({ status: "active", approved_at: new Date().toISOString() }, b); });
      button("Decline (mark complete)", function(b){
        if (!confirm("Decline this extension request? This marks the participant complete — no further tracking.")) return;
        var now = new Date().toISOString();
        patchRound({ status: "declined", declined_at: now, completed_at: now }, b);
      });
    }
    if (r.status === "active" && !r.post_test_result_id){
      // Only untagged or 'post' recordings that aren't this round's own pre-test.
      var candidates = results.filter(function(x){
        return x.id !== r.pre_test_result_id && (!x.test_type || x.test_type === "post") && (!x.round || x.round === r.round_number);
      });
      if (candidates.length){
        var sel = el("select", null, [el("option", { value: "", text: "Link a recording as this round's post-test…" })].concat(candidates.map(function(x){
          return el("option", { value: x.id, text: fmtDate(x.session_date || x.created_at) + (x.test_type ? " (" + x.test_type + ")" : "") });
        })));
        actions.appendChild(sel);
        button("Link", function(b){
          if (!sel.value) return;
          b.disabled = true;
          write("PATCH", "/rest/v1/language_clarity_results?id=eq." + encodeURIComponent(sel.value), { test_type: "post", round: r.round_number })
            .then(function(){ patchRound({ post_test_result_id: sel.value }, b); })
            .catch(function(e){ b.disabled = false; setMsg(m, e.message); });
        });
      } else {
        actions.appendChild(el("span", { class: "sr-muted", text: "Waiting on a post-test recording." }));
      }
    }
    if (r.status === "active" && r.post_test_result_id){
      button("Start Round " + (r.round_number + 1), function(b){
        b.disabled = true;
        var now = new Date().toISOString(), corp = r.participant_type === "corporate";
        write("POST", "/rest/v1/language_clarity_rounds", {
          user_id: r.user_id, round_number: r.round_number + 1, participant_type: r.participant_type,
          pre_test_result_id: r.post_test_result_id,
          status: corp ? "pending_approval" : "active", requested_at: now, approved_at: corp ? null : now
        }).then(reload).catch(function(e){ b.disabled = false; setMsg(m, e.message); });
      });
      button("Mark complete (no more rounds)", function(b){ patchRound({ status: "complete", completed_at: new Date().toISOString() }, b); });
    }
    if (actions.childNodes.length){ card.appendChild(actions); card.appendChild(m); }
    return card;
  }

  function renderLcResults(box, rounds, results){
    if (!results.length){ box.appendChild(el("div", { class: "empty", text: "No recordings yet." })); return; }
    var preIds = {}, postIds = {};
    rounds.forEach(function(r){
      if (r.pre_test_result_id) preIds[r.pre_test_result_id] = r.round_number;
      if (r.post_test_result_id) postIds[r.post_test_result_id] = r.round_number;
    });
    var tbody = el("tbody");
    results.forEach(function(x, i){
      var kind;
      if (postIds[x.id] !== undefined) kind = "Post-test, round " + postIds[x.id];
      else if (preIds[x.id] !== undefined) kind = "Pre-test, round " + (preIds[x.id]);
      else if (x.test_type === "post") kind = "Post-test" + (x.round ? ", round " + x.round : "");
      else if (x.test_type === "pre" || i === 0) kind = "Pre-test" + (x.round ? ", round " + x.round : "");
      else kind = "Recording";
      var linkCell = el("td");
      if (x.recording_path){
        var b = el("button", { class: "mini-btn", type: "button", text: "Get link" });
        b.addEventListener("click", function(){
          b.disabled = true; b.textContent = "Signing…";
          signedUrl(x.recording_path).then(function(url){
            b.disabled = false; b.textContent = "Get link";
            if (url) window.open(url, "_blank"); else alert("Couldn't get a link.");
          });
        });
        linkCell.appendChild(b);
      } else { linkCell.textContent = "—"; }
      tbody.appendChild(el("tr", null, [el("td", { text: fmtDate(x.session_date || x.created_at) }), el("td", { text: kind }), linkCell]));
    });
    box.appendChild(el("table", { class: "sr-sub" }, [el("thead", null, [el("tr", null, [el("th", { text: "Date" }), el("th", { text: "Type" }), el("th", { text: "Recording" })])]), tbody]));
  }

  // =========== B-ESL (database: grammar_*) ===========
  var beslObjectivesPromise = null;
  function loadBeslObjectives(){
    if (!beslObjectivesPromise){
      beslObjectivesPromise = Promise.all([
        getJson("/rest/v1/grammar_objectives?select=key,label&order=label.asc"),
        getJson("/rest/v1/grammar_objective_questions?select=objective_key,question_id")
      ]).catch(function(e){ beslObjectivesPromise = null; throw e; });
    }
    return beslObjectivesPromise;
  }

  function beslByObjective(result, objectives, mapping){
    var missed = {};
    Object.keys(result || {}).forEach(function(cat){ ((result[cat] && result[cat].missed) || []).forEach(function(q){ missed[String(q)] = true; }); });
    var qsByObj = {};
    mapping.forEach(function(m){ (qsByObj[m.objective_key] = qsByObj[m.objective_key] || []).push(String(m.question_id)); });
    return objectives.map(function(o){
      var qs = qsByObj[o.key] || [];
      var wrong = qs.filter(function(q){ return missed[q]; }).length;
      return { label: o.label, total: qs.length, correct: qs.length - wrong, pct: qs.length ? Math.round((qs.length - wrong) / qs.length * 100) : null };
    }).filter(function(r){ return r.total > 0; })
      .sort(function(a, b){ return a.pct - b.pct || a.label.localeCompare(b.label); });
  }

  function renderBesl(panel, p){
    panel.innerHTML = "";
    panel.appendChild(el("h3", { text: "B-ESL — Business English as a Second Language" }));
    loading(panel);
    Promise.all([
      getJson("/rest/v1/grammar_diagnostic_results?user_id=eq." + encodeURIComponent(p.id) + "&select=id,test_type,overall_pct,results,created_at&order=created_at.asc"),
      loadBeslObjectives()
    ]).then(function(d){
      panel.removeChild(panel.lastChild);
      var rows = d[0], objectives = d[1][0], mapping = d[1][1];
      var pre = rows.filter(function(r){ return r.test_type !== "post"; })[0] || null; // baseline = earliest pre-test
      var posts = rows.filter(function(r){ return r.test_type === "post"; });

      var objBox = section(panel, "Objectives — pre-test results");
      if (!pre){
        objBox.appendChild(el("div", { class: "empty", text: "No B-ESL pre-test yet." }));
      } else {
        objBox.appendChild(el("div", { class: "sr-line", text: "Pre-test taken " + fmtDate(pre.created_at) + " · overall " + pctText(pre.overall_pct) + (rows.filter(function(r){ return r.test_type !== "post"; }).length > 1 ? " (earliest attempt; retakes don't count as progress)" : "") }));
        var tbody = el("tbody");
        beslByObjective(pre.results, objectives, mapping).forEach(function(r){
          tbody.appendChild(el("tr", null, [
            el("td", { text: r.label }),
            el("td", { text: r.correct + " / " + r.total }),
            el("td", { html: '<span class="badge ' + (r.pct >= 90 ? "pass" : (r.pct >= 60 ? "training" : "fail")) + '">' + r.pct + '%</span>' })
          ]));
        });
        objBox.appendChild(el("table", { class: "sr-sub" }, [el("thead", null, [el("tr", null, [el("th", { text: "Objective" }), el("th", { text: "Correct" }), el("th", { text: "Score" })])]), tbody]));
      }

      section(panel, "Training status").appendChild(el("div", { class: "sr-soon", text: "Training not available yet." }));

      var postBox = section(panel, "Post-test results");
      if (!posts.length) postBox.appendChild(el("div", { class: "empty", text: "No post-test yet." }));
      posts.forEach(function(r){ postBox.appendChild(el("div", { class: "sr-line", text: fmtDate(r.created_at) + " · overall " + pctText(r.overall_pct) })); });

      renderNotes(section(panel, "Notes"), p, "grammar");
    }).catch(function(){
      panel.removeChild(panel.lastChild);
      panel.appendChild(el("div", { class: "empty", text: "Couldn't load B-ESL data." }));
    });
  }

  // =========== Vocabulary ===========
  function renderVocab(panel, p){
    panel.innerHTML = "";
    panel.appendChild(el("h3", { text: "Vocabulary" }));
    loading(panel);
    Promise.all([
      getJson("/rest/v1/placement_results?user_id=eq." + encodeURIComponent(p.id) + "&select=id,test_type,results,created_at&order=created_at.asc"),
      getJson("/rest/v1/vocab_training_groups?user_id=eq." + encodeURIComponent(p.id) + "&select=*&order=round_number.asc")
    ]).then(function(d){
      panel.removeChild(panel.lastChild);
      var rows = d[0], groups = d[1];
      var pre = rows.filter(function(r){ return r.test_type === "pre"; })[0] || null; // baseline = earliest pre-test
      var posts = rows.filter(function(r){ return r.test_type === "post"; });
      var reload = function(){ renderVocab(panel, p); onDataChanged("vocab"); };

      var objBox = section(panel, "Objectives and training status");
      if (!pre){
        objBox.appendChild(el("div", { class: "empty", text: "No vocabulary pre-test yet." }));
      } else {
        objBox.appendChild(el("div", { class: "sr-line", text: "Pre-test taken " + fmtDate(pre.created_at) + ". Each category's missed words are its training objectives; the 90% goal is measured on the post-test." }));
        var byCat = vocabPoolFromResults(pre.results);
        var groupsByCat = {};
        groups.forEach(function(g){ (groupsByCat[g.category] = groupsByCat[g.category] || []).push(g); });
        var cats = VOCAB_ORDER.filter(function(c){ return byCat[c]; });
        Object.keys(byCat).forEach(function(c){ if (cats.indexOf(c) === -1) cats.push(c); });
        cats.forEach(function(cat){ objBox.appendChild(renderVocabCategory(p, cat, byCat[cat], groupsByCat[cat] || [], reload)); });
      }

      var resBox = section(panel, "Pre-test and post-test results");
      if (!pre && !posts.length) resBox.appendChild(el("div", { class: "empty", text: "No results yet." }));
      if (pre){
        var tbody = el("tbody");
        var byCat2 = vocabPoolFromResults(pre.results);
        Object.keys(byCat2).forEach(function(cat){
          var c = byCat2[cat];
          var postPct = null;
          posts.forEach(function(r){ if (r.results && r.results[cat] && r.results[cat].pct != null) postPct = r.results[cat].pct; });
          tbody.appendChild(el("tr", null, [
            el("td", { text: VOCAB_CATEGORIES[cat] || cat }),
            el("td", { text: pctText(c.pct) + (c.total ? " (" + (c.score != null ? c.score : c.total - c.missed.length) + " / " + c.total + ")" : "") }),
            el("td", { text: String(c.missed.length) }),
            el("td", { html: postPct == null ? '<span class="sr-muted">—</span>' : '<span class="badge ' + (postPct >= 90 ? "pass" : "fail") + '">' + Math.round(postPct) + '%</span>' })
          ]));
        });
        resBox.appendChild(el("table", { class: "sr-sub" }, [el("thead", null, [el("tr", null, [el("th", { text: "Category" }), el("th", { text: "Pre-test" }), el("th", { text: "Missed words" }), el("th", { text: "Post-test" })])]), tbody]));
      }

      renderNotes(section(panel, "Notes"), p, "vocabulary");
    }).catch(function(){
      panel.removeChild(panel.lastChild);
      panel.appendChild(el("div", { class: "empty", text: "Couldn't load vocabulary data." }));
    });
  }

  function renderVocabCategory(p, cat, categoryResult, rounds, reload){
    var state = computeCategoryState(categoryResult, rounds);
    var name = VOCAB_CATEGORIES[cat] || cat.toUpperCase();
    var card = el("div", { class: "sr-card" });
    card.appendChild(el("div", { class: "sr-card-top", html:
      "<div><b>" + esc(name) + "</b> · " + (state.totalMissed ? state.resolvedCount + " / " + state.totalMissed + " words resolved in training (" + state.masteredCount + " mastered)" : "no missed words") + "</div><div>" + vocabBadgeHtml(state) + "</div>" }));
    if (rounds.length){
      card.appendChild(el("div", { class: "sr-muted", text: "Rounds: " + state.rounds.map(function(r){ return "#" + r.round_number + " (" + r.status.replace(/_/g, " ") + ")"; }).join(", ") }));
    }
    if (!isAdmin || !state.totalMissed) return card;

    if (state.openRound) card.appendChild(vocabOpenRound(p, cat, state, categoryResult, rounds, reload));
    else if (state.readyForPostTest) card.appendChild(vocabPostTest(p, cat, state, reload));
    else if (state.untrainedPool.length + state.retryPool.length > 0) card.appendChild(vocabStartRound(p, cat, state, rounds, reload));
    return card;
  }

  function vocabStartRound(p, cat, state, rounds, reload){
    var batch = nextVocabBatch(state);
    var next = rounds.reduce(function(mx, r){ return Math.max(mx, r.round_number); }, 0) + 1;
    var retries = Math.min(state.retryPool.length, batch.length);
    var wrap = el("div");
    wrap.appendChild(el("div", { class: "sr-line", text: "Next round: " + batch.length + " word" + (batch.length === 1 ? "" : "s") + (retries ? " (" + retries + " on retry)" : "") + " — " + batch.join(", ") }));
    var est = el("input", { type: "text", placeholder: "Time sold, e.g. 3 hours over 2 weeks" });
    var label = "Start round " + next + " for " + (VOCAB_CATEGORIES[cat] || cat);
    var btn = el("button", { class: "btn", type: "button", text: label });
    var m = msgEl();
    btn.addEventListener("click", function(){
      btn.disabled = true; btn.textContent = "Creating…";
      write("POST", "/rest/v1/vocab_training_groups", {
        user_id: p.id, category: cat, round_number: next,
        words: batch.map(function(w){ return { word: w, status: null }; }),
        time_estimate: est.value.trim() || null, status: "assigned"
      }).then(reload).catch(function(e){ btn.disabled = false; btn.textContent = label; setMsg(m, e.message); });
    });
    wrap.appendChild(el("div", { class: "sr-form" }, [est, btn]));
    wrap.appendChild(m);
    return wrap;
  }

  function vocabOpenRound(p, cat, state, categoryResult, rounds, reload){
    var round = state.openRound;
    var wrap = el("div");
    wrap.appendChild(el("div", { class: "sr-line", text: "Round " + round.round_number + " is in training (" + (round.words || []).length + " words" + (round.time_estimate ? ", sold: " + round.time_estimate : "") + "). Record outcomes when the student finishes:" }));
    var selects = {};
    var list = el("div", { class: "word-pool" });
    (round.words || []).forEach(function(w){
      var sel = el("select", null, ["correct", "missed", "skipped"].map(function(o){ var op = el("option", { value: o, text: o }); if (w.status === o) op.selected = true; return op; }));
      selects[w.word] = sel;
      list.appendChild(el("div", { class: "word-chip" }, [el("span", { text: w.word }), sel]));
    });
    wrap.appendChild(list);
    var btn = el("button", { class: "btn", type: "button", text: "Save round results" });
    var m = msgEl();
    btn.addEventListener("click", function(){
      var words = (round.words || []).map(function(w){ return { word: w.word, status: selects[w.word].value }; });
      var simulated = computeCategoryState(categoryResult, rounds.map(function(r){
        return r.id !== round.id ? r : { id: r.id, round_number: r.round_number, words: words, status: "completed", post_test_result_id: r.post_test_result_id, post_test_pct: r.post_test_pct };
      }));
      var status = simulated.trainingComplete ? "ready_for_post_test" : "completed";
      var body = { words: words, status: status, completed_at: new Date().toISOString() };
      if (status === "ready_for_post_test") body.ready_at = body.completed_at;
      btn.disabled = true; btn.textContent = "Saving…";
      write("PATCH", "/rest/v1/vocab_training_groups?id=eq." + encodeURIComponent(round.id), body)
        .then(reload).catch(function(e){ btn.disabled = false; btn.textContent = "Save round results"; setMsg(m, e.message); });
    });
    wrap.appendChild(btn);
    wrap.appendChild(m);
    return wrap;
  }

  function vocabPostTest(p, cat, state, reload){
    var wrap = el("div");
    wrap.appendChild(el("div", { class: "sr-muted", text: "Every word in this category has been through training. Record the post-test score once the student has taken it." }));
    var score = el("input", { type: "number", min: "0", max: "100", step: "1", placeholder: "Score %", style: "width:110px;" });
    var btn = el("button", { class: "btn", type: "button", text: "Record post-test result" });
    var m = msgEl();
    btn.addEventListener("click", function(){
      var pct = parseFloat(score.value);
      if (isNaN(pct) || pct < 0 || pct > 100){ setMsg(m, "Enter a score between 0 and 100."); return; }
      btn.disabled = true; btn.textContent = "Saving…";
      var results = {}; results[cat] = { pct: pct };
      write("POST", "/rest/v1/placement_results", { username: p.full_name || p.email || p.id, user_id: p.id, test_type: "post", results: results })
        .then(function(rows){
          var row = Array.isArray(rows) ? rows[0] : rows;
          return write("PATCH", "/rest/v1/vocab_training_groups?id=eq." + encodeURIComponent(state.lastRound.id), {
            post_test_pct: pct, post_test_result_id: row && row.id ? row.id : null, status: "completed", completed_at: new Date().toISOString()
          }).catch(function(){ throw new Error("The score was saved but the round couldn't be updated."); });
        })
        .then(reload)
        .catch(function(e){ btn.disabled = false; btn.textContent = "Record post-test result"; setMsg(m, e.message); });
    });
    wrap.appendChild(el("div", { class: "sr-form" }, [score, btn]));
    wrap.appendChild(m);
    return wrap;
  }

  // ----- load -----
  function reload(){
    container.innerHTML = '<div class="empty">Loading…</div>';
    return Promise.resolve(opts.loadStudents(PROFILE_FIELDS)).then(function(list){
      students = list || [];
      render();
    }).catch(function(){
      container.innerHTML = '<div class="empty">Couldn\'t load the roster. Please refresh.</div>';
    });
  }

  reload();
  return { reload: reload };
}

window.StaffRoster = {
  mount: mount,
  PROFILE_FIELDS: PROFILE_FIELDS,
  VOCAB_CATEGORIES: VOCAB_CATEGORIES,
  vocabPoolFromResults: vocabPoolFromResults,
  computeCategoryState: computeCategoryState,
  vocabBadgeHtml: vocabBadgeHtml,
  fmtDate: fmtDate
};
})();
