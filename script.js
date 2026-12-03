 (function () {
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rid() { return "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- Sample survey (edit or replace) ----------
  var SAMPLE = {
    title: "Customer Happiness Survey",
    desc: "It takes about a minute and helps us improve. Thank you!",
    questions: [
      { id: "q1", type: "rating", text: "How would you rate your overall experience?", required: true },
      { id: "q2", type: "choice", text: "How did you hear about us?", options: ["A friend", "Social media", "Search engine", "An advert", "Somewhere else"], required: true },
      { id: "q3", type: "multi", text: "Which features do you use most?", options: ["Dashboard", "Reports", "Mobile app", "Support chat", "Integrations"], required: true },
      { id: "q4", type: "choice", text: "How often do you use it?", options: ["Every day", "Every week", "Every month", "Rarely"], required: true },
      { id: "q5", type: "nps", text: "How likely are you to recommend us to a friend?", required: true },
      { id: "q6", type: "text", text: "What is one thing we could do better?", required: false }
    ]
  };
  var TYPES = { choice: "Single choice", multi: "Multiple choice", rating: "Star rating (1–5)", nps: "Scale (0–10)", text: "Short text" };
  var COMMENTS = ["Faster loading would be great.", "Love the design, keep it up!", "More integrations please.", "Support has been wonderful.", "The mobile app needs dark mode.", "Simple and easy to use.", "Pricing could be clearer.", "Reports are super helpful."];

  // ---------- Storage ----------
  var survey = clone(SAMPLE), responses = [];
  try { var s = JSON.parse(localStorage.getItem("pollen-survey") || "null"); if (s && s.questions && s.questions.length) survey = s; } catch (e) {}
  try { var r = JSON.parse(localStorage.getItem("pollen-resp") || "[]"); if (Array.isArray(r)) responses = r; } catch (e) {}
  function saveAll() { try { localStorage.setItem("pollen-survey", JSON.stringify(survey)); localStorage.setItem("pollen-resp", JSON.stringify(responses)); } catch (e) {} }

  var step = 0, answers = {};

  // =============== TAKE THE SURVEY ===============
  function renderHead() { $("svTitle").textContent = survey.title; $("svDesc").textContent = survey.desc || ""; }

  function renderStep() {
    var q = survey.questions[step], n = survey.questions.length, box = $("qBox");
    box.innerHTML = ""; $("qErr").textContent = "";
    $("barFill").style.width = ((step + 1) / n * 100) + "%";
    $("progLabel").textContent = "Question " + (step + 1) + " of " + n;
    $("bBack").disabled = step === 0;
    $("bNext").textContent = step === n - 1 ? "Submit ✓" : "Next →";

    var h = el("h3", "", q.text);
    if (q.required) { var rq = el("span", "req", " *"); rq.setAttribute("aria-label", "required"); h.appendChild(rq); }
    box.appendChild(h);

    if (q.type === "choice" || q.type === "multi") {
      var wrap = el("div", "opts"), multi = q.type === "multi";
      (q.options || []).forEach(function (o) {
        var lab = el("label", "opt"), inp = document.createElement("input");
        inp.type = multi ? "checkbox" : "radio"; inp.name = "opt"; inp.value = o;
        var cur = answers[q.id];
        inp.checked = multi ? (cur || []).indexOf(o) > -1 : cur === o;
        inp.onchange = function () {
          if (multi) { var a = answers[q.id] || []; a = inp.checked ? a.concat(o) : a.filter(function (x) { return x !== o; }); answers[q.id] = a; }
          else answers[q.id] = o;
          $("qErr").textContent = "";
        };
        lab.appendChild(inp); lab.appendChild(el("span", "", o)); wrap.appendChild(lab);
      });
      box.appendChild(wrap);
    } else if (q.type === "rating") {
      var st = el("div", "stars"); st.setAttribute("role", "group"); st.setAttribute("aria-label", "Rating from 1 to 5 stars");
      function paint() { Array.prototype.forEach.call(st.children, function (b, i) { b.classList.toggle("on", i < (answers[q.id] || 0)); b.setAttribute("aria-pressed", (answers[q.id] || 0) === i + 1); }); }
      for (var i = 1; i <= 5; i++) (function (v) {
        var b = el("button", "star", "★"); b.type = "button"; b.setAttribute("aria-label", v + (v === 1 ? " star" : " stars"));
        b.onclick = function () { answers[q.id] = v; $("qErr").textContent = ""; paint(); };
        st.appendChild(b);
      })(i);
      box.appendChild(st); paint();
    } else if (q.type === "nps") {
      var sc = el("div", "scale"); sc.setAttribute("role", "group"); sc.setAttribute("aria-label", "Scale from 0 to 10");
      function paint2() { Array.prototype.forEach.call(sc.children, function (b, i) { b.classList.toggle("on", answers[q.id] === i); b.setAttribute("aria-pressed", answers[q.id] === i); }); }
      for (var k = 0; k <= 10; k++) (function (v) {
        var b = el("button", "sc", String(v)); b.type = "button";
        b.onclick = function () { answers[q.id] = v; $("qErr").textContent = ""; paint2(); };
        sc.appendChild(b);
      })(k);
      box.appendChild(sc); paint2();
      var lg = el("div", "legend"); lg.appendChild(el("span", "", "Not at all likely")); lg.appendChild(el("span", "", "Extremely likely")); box.appendChild(lg);
    } else {
      var ta = document.createElement("textarea"); ta.maxLength = 500; ta.placeholder = "Type your answer…"; ta.setAttribute("aria-label", q.text);
      ta.value = answers[q.id] || ""; ta.oninput = function () { answers[q.id] = ta.value; $("qErr").textContent = ""; };
      box.appendChild(ta);
    }
  }
  function answered(q) {
    var v = answers[q.id];
    if (q.type === "multi") return v && v.length > 0;
    if (q.type === "text") return v && v.trim().length > 0;
    return v !== undefined && v !== null && v !== "";
  }
  $("bBack").onclick = function () { if (step > 0) { step--; renderStep(); } };
  $("bNext").onclick = function () {
    var q = survey.questions[step];
    if (q.required && !answered(q)) { $("qErr").textContent = "Please answer this question to continue."; return; }
    if (step < survey.questions.length - 1) { step++; renderStep(); $("qBox").focus({ preventScroll: true }); return; }
    var a = {}; survey.questions.forEach(function (x) { if (answered(x)) a[x.id] = clone(answers[x.id]); });
    responses.push({ t: Date.now(), a: a }); saveAll();
    $("wizard").hidden = true; $("thanks").hidden = false; renderResults();
  };
  $("again").onclick = function () { answers = {}; step = 0; $("thanks").hidden = true; $("wizard").hidden = false; renderStep(); };
  function restartWizard() { answers = {}; step = 0; $("thanks").hidden = true; $("wizard").hidden = false; renderHead(); renderStep(); }

  // =============== RESULTS ===============
  function pct(n, d) { return d ? Math.round(n / d * 100) : 0; }
  function row(label, count, total, color) {
    var r = el("div", "row"), tr = el("div", "track"), f = el("span", "fill");
    f.style.width = pct(count, total) + "%"; if (color) f.style.background = color; tr.appendChild(f);
    r.appendChild(el("span", "lb", label)); r.appendChild(tr); r.appendChild(el("span", "n", count + " · " + pct(count, total) + "%"));
    return r;
  }
  function vals(q) { return responses.map(function (x) { return x.a[q.id]; }).filter(function (v) { return v !== undefined; }); }
  function avg(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0; }
  function npsOf(a) {
    var p = a.filter(function (v) { return v >= 9; }).length, d = a.filter(function (v) { return v <= 6; }).length;
    return { p: p, d: d, m: a.length - p - d, score: a.length ? Math.round((p - d) / a.length * 100) : 0 };
  }
  function tile(big, label) { var t = el("div", "tile"); t.appendChild(el("b", "", big)); t.appendChild(el("span", "", label)); return t; }

  function renderResults() {
    var n = responses.length, tiles = $("tiles"), charts = $("charts"); tiles.innerHTML = ""; charts.innerHTML = "";
    $("empty").hidden = n > 0; $("export").disabled = $("clear").disabled = n === 0;
    if (!n) return;
    var rq = survey.questions.filter(function (q) { return q.type === "rating"; })[0], nq = survey.questions.filter(function (q) { return q.type === "nps"; })[0];
    tiles.appendChild(tile(String(n), n === 1 ? "response" : "responses"));
    tiles.appendChild(tile(rq ? avg(vals(rq)).toFixed(1) + " ★" : "–", rq ? "average rating" : "no rating question"));
    tiles.appendChild(tile(nq ? (npsOf(vals(nq)).score > 0 ? "+" : "") + npsOf(vals(nq)).score : "–", nq ? "net promoter score" : "no scale question"));

    survey.questions.forEach(function (q) {
      var box = el("div", "ch"), v = vals(q);
      box.appendChild(el("h3", "", q.text)); box.appendChild(el("p", "sub", v.length + (v.length === 1 ? " answer" : " answers")));
      if (q.type === "choice" || q.type === "multi") {
        (q.options || []).forEach(function (o) {
          var c = v.filter(function (x) { return q.type === "multi" ? (x || []).indexOf(o) > -1 : x === o; }).length;
          box.appendChild(row(o, c, v.length));
        });
      } else if (q.type === "rating") {
        var b = el("div", "big", avg(v).toFixed(1)); b.appendChild(el("small", "", " / 5 average")); box.appendChild(b);
        for (var s = 5; s >= 1; s--) box.appendChild(row(s + " ★", v.filter(function (x) { return x === s; }).length, v.length, "linear-gradient(135deg,#ffd24d,#ff9f1c)"));
      } else if (q.type === "nps") {
        var m = npsOf(v), big = el("div", "big", (m.score > 0 ? "+" : "") + m.score); big.appendChild(el("small", "", " NPS · average " + avg(v).toFixed(1))); box.appendChild(big);
        var stack = el("div", "stack"); [[m.d, "#f43f5e"], [m.m, "#ffb020"], [m.p, "#10b981"]].forEach(function (x) { var i = document.createElement("i"); i.style.width = pct(x[0], v.length) + "%"; i.style.background = x[1]; stack.appendChild(i); });
        box.appendChild(stack);
        var lg = el("div", "leg");
        [["Detractors 0–6", m.d, "#f43f5e"], ["Passives 7–8", m.m, "#ffb020"], ["Promoters 9–10", m.p, "#10b981"]].forEach(function (x) { var sp = el("span", "", ""); var d = el("b", ""); d.style.background = x[2]; sp.appendChild(d); sp.appendChild(document.createTextNode(x[0] + ": " + x[1])); lg.appendChild(sp); });
        box.appendChild(lg);
      } else {
        var ul = el("ul", "quotes"), list = v.filter(function (x) { return x && x.trim(); }).slice(-5).reverse();
        if (!list.length) ul.appendChild(el("li", "", "No comments yet."));
        list.forEach(function (x) { ul.appendChild(el("li", "", "“" + x + "”")); });
        box.appendChild(ul);
      }
      charts.appendChild(box);
    });
  }

  $("demo").onclick = function () {
    for (var i = 0; i < 28; i++) {
      var a = {};
      survey.questions.forEach(function (q) {
        if (q.type === "choice") a[q.id] = rnd(q.options);
        else if (q.type === "multi") { var pool = q.options.slice().sort(function () { return Math.random() - .5; }); a[q.id] = pool.slice(0, 1 + Math.floor(Math.random() * 3)); }
        else if (q.type === "rating") a[q.id] = rnd([1, 2, 3, 3, 4, 4, 4, 5, 5, 5, 5]);
        else if (q.type === "nps") a[q.id] = rnd([3, 5, 6, 7, 7, 8, 8, 9, 9, 9, 10, 10]);
        else if (Math.random() < .55) a[q.id] = rnd(COMMENTS);
      });
      responses.push({ t: Date.now() - Math.floor(Math.random() * 6e5), a: a });
    }
    saveAll(); renderResults();
  };
  $("clear").onclick = function () { if (window.confirm("Delete all " + responses.length + " responses on this device?")) { responses = []; saveAll(); renderResults(); } };
  $("export").onclick = function () {
    function cell(v) { v = v == null ? "" : Array.isArray(v) ? v.join("; ") : String(v); return '"' + v.replace(/"/g, '""') + '"'; }
    var lines = [["Submitted at"].concat(survey.questions.map(function (q) { return q.text; })).map(cell).join(",")];
    responses.forEach(function (r) { lines.push([new Date(r.t).toISOString()].concat(survey.questions.map(function (q) { return r.a[q.id]; })).map(cell).join(",")); });
    var blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "survey-responses.csv"; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  // =============== BUILDER ===============
  var draft = clone(survey);
  function bmsg(t, err) { var m = $("bMsg"); m.textContent = t || ""; m.className = "msg" + (err ? " err" : ""); }
  function newQ(type) {
    var q = { id: rid(), type: type, text: "", required: true };
    if (type === "choice" || type === "multi") q.options = ["Option 1", "Option 2", "Option 3"];
    return q;
  }
  function renderBuilder() {
    $("bTitle").value = draft.title; $("bDesc").value = draft.desc || "";
    var box = $("qList"); box.innerHTML = "";
    draft.questions.forEach(function (q, i) {
      var qe = el("div", "qe"), top = el("div", "top"), sel = document.createElement("select"), txt = document.createElement("input");
      sel.setAttribute("aria-label", "Question " + (i + 1) + " type");
      Object.keys(TYPES).forEach(function (k) { var o = el("option", "", TYPES[k]); o.value = k; if (k === q.type) o.selected = true; sel.appendChild(o); });
      sel.onchange = function () { q.type = sel.value; if ((q.type === "choice" || q.type === "multi") && !q.options) q.options = ["Option 1", "Option 2", "Option 3"]; renderBuilder(); };
      txt.type = "text"; txt.value = q.text; txt.placeholder = "Question " + (i + 1); txt.maxLength = 140; txt.setAttribute("aria-label", "Question " + (i + 1) + " text");
      txt.oninput = function () { q.text = txt.value; };
      top.appendChild(sel); top.appendChild(txt); qe.appendChild(top);
      if (q.type === "choice" || q.type === "multi") {
        var ta = document.createElement("textarea"); ta.value = (q.options || []).join("\n"); ta.setAttribute("aria-label", "Options, one per line");
        ta.oninput = function () { q.options = ta.value.split("\n"); };
        qe.appendChild(ta); qe.appendChild(el("p", "hint", "One option per line."));
      }
      var bar = el("div", "bar2"), rl = el("label", ""), cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = !!q.required; cb.onchange = function () { q.required = cb.checked; }; rl.appendChild(cb); rl.appendChild(document.createTextNode("Required"));
      bar.appendChild(rl); bar.appendChild(el("span", "sp"));
      function mini(label, aria, cls, fn, disabled) { var b = el("button", "mini " + (cls || ""), label); b.type = "button"; b.setAttribute("aria-label", aria + " question " + (i + 1)); b.disabled = !!disabled; b.onclick = fn; return b; }
      bar.appendChild(mini("↑", "Move up", "", function () { draft.questions.splice(i - 1, 0, draft.questions.splice(i, 1)[0]); renderBuilder(); }, i === 0));
      bar.appendChild(mini("↓", "Move down", "", function () { draft.questions.splice(i + 1, 0, draft.questions.splice(i, 1)[0]); renderBuilder(); }, i === draft.questions.length - 1));
      bar.appendChild(mini("✕", "Delete", "del", function () { draft.questions.splice(i, 1); renderBuilder(); }));
      qe.appendChild(bar); box.appendChild(qe);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-add]"), function (b) {
    b.onclick = function () {
      draft.questions.push(newQ(b.getAttribute("data-add"))); renderBuilder();
      var inputs = $("qList").querySelectorAll('.qe input[type=text]'); if (inputs.length) inputs[inputs.length - 1].focus();
    };
  });
  $("bTitle").oninput = function (e) { draft.title = e.target.value; };
  $("bDesc").oninput = function (e) { draft.desc = e.target.value; };
  $("bSave").onclick = function () {
    var d = clone(draft); d.title = d.title.trim(); d.desc = (d.desc || "").trim();
    if (!d.title) { bmsg("Please give your survey a title.", true); return; }
    if (!d.questions.length) { bmsg("Add at least one question.", true); return; }
    for (var i = 0; i < d.questions.length; i++) {
      var q = d.questions[i]; q.text = q.text.trim();
      if (!q.text) { bmsg("Question " + (i + 1) + " needs some text.", true); return; }
      if (q.type === "choice" || q.type === "multi") {
        q.options = (q.options || []).map(function (o) { return o.trim(); }).filter(Boolean);
        if (q.options.length < 2) { bmsg("Question " + (i + 1) + " needs at least two options.", true); return; }
      } else delete q.options;
    }
    survey = d; draft = clone(d); saveAll(); restartWizard(); renderResults(); renderBuilder();
    bmsg("Saved! The survey above has been updated. Earlier responses stay saved; clear them if the questions changed a lot.");
  };
  $("bReset").onclick = function () {
    if (!window.confirm("Reset to the sample survey? This also deletes all saved responses.")) return;
    survey = clone(SAMPLE); draft = clone(SAMPLE); responses = []; saveAll(); restartWizard(); renderResults(); renderBuilder(); bmsg("Sample survey restored.");
  };

  // ---------- Start ----------
  renderHead(); renderStep(); renderResults(); renderBuilder();
})();