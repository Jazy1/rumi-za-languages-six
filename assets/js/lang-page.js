/* lang-page.js — renders ss.html / ts.html / nr.html. Same layout and components as the earlier round's language pages.
 * Data: data/summary.json and data/<lang>/{vision,lp,tts,recordings}.json. A language can have several recordings: a row of
 * buttons above the player swaps the recording, its transcript and its coaching report together. */
(async function () {
  const RZ = window.RZ, lang = document.body.dataset.lang, $ = (id) => document.getElementById(id), esc = RZ.esc;
  await RZ.boot({ lang });
  const name = RZ.langName(lang);
  RZ.fillCopy();
  document.querySelectorAll("p.note[data-copy], .vmaterial[data-copy]").forEach((n) => { if (!RZ.has(n.getAttribute("data-copy"))) n.hidden = true; });
  let [summary, vision, lp, tts, recs] = await Promise.all(["data/summary.json", `data/${lang}/vision.json`, `data/${lang}/lp.json`, `data/${lang}/tts.json`, `data/${lang}/recordings.json`].map(RZ.load));
  recs = recs || [];
  if (lp && lp.voice_note) lp.voice_note.words = await RZ.words(lp.voice_note.words);
  if (tts) for (const m of tts.conversation || []) if (m.words) m.words = await RZ.words(m.words);

  const row = summary && (summary.rows || []).find((r) => (r.code || r.lang) === lang);
  const Q = [["Q1", "#lesson-plans", "Lesson plans"], ["Q2", "#listening", "Listening"], ["Q3", "#coaching", "Coaching"], ["Q4", "#speaking", "Speaking"]];
  const cells = (row && row.cells) || {};
  $("verdict-chips").innerHTML = Q.map(([k, href, f]) => RZ.chip(cells[k], { key: RZ.t("verdict.chips." + k) || f, href })).join(" ") +
    (cells.verdict ? " " + RZ.chip(cells.verdict, { noLabel: true }) : "");

  /* 1. lesson plans */
  if (vision) VisionDiff.mount($("vision-host"), vision, { left: RZ.html("vision.caption_left"), right: RZ.t("vision.caption_right"), chips: RZ.raw("vision.chips"), hasNote: RZ.has("vision.note") });
  if (lp) {
    LPViewer.mount($("lp-host"), lp, { pdf: RZ.t("lp_sample.pdf"), reviewer: RZ.t("lp_sample.reviewer_pdf"), btHeading: RZ.t("lp_sample.backtranslation_heading"), btCols: RZ.raw("lp_sample.backtranslation_columns") });
    const vn = lp.voice_note || {};
    if (vn.mp3) Karaoke.mount($("voicenote-host"), { mp3: vn.mp3, words: vn.words, text: vn.script, en: vn.en, lang, label: RZ.t("voice_note.heading") || "Voice note" });
  }

  /* 2 + 3. listening and coaching: one recording at a time */
  let player = null;
  async function show(i) {
    const rec = recs[i];
    if (player && player.destroy) player.destroy();
    $("sync-host").innerHTML = ""; $("report-host").innerHTML = "";
    document.querySelectorAll("#rec-picker button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    const stt = rec.stt;
    player = new SyncPlayer($("sync-host"), Object.assign({}, stt, { lang }), { key: lang, english: RZ.t("listening.english_toggle") || undefined });
    $("playing-line").innerHTML = RZ.inline(rec.playing_line || "");
    $("stt-score").innerHTML = (stt.score ? `<div class="score-line">${RZ.chip(stt.score, { key: RZ.t("verdict.chips.Q2") || "Listening" })} <span class="note">${RZ.html("listening.score_line")}</span></div>` : "") +
      (stt.agreement ? `<div class="score-line">${RZ.chip(Object.assign({}, stt.agreement, { label: "engine agreement (proxy)" }), { key: RZ.ui("stt_disagree", "Engines disagree on"), kind: "pct-up" })} <span class="note">${esc(stt.agreement.line || "")}${RZ.cite(stt.sources)}</span></div>` : "");
    if (rec.coach) {
      if (rec.coach.voice) rec.coach.voice.words = await RZ.words(rec.coach.voice.words);
      Report.mount($("report-host"), rec.coach, lang, { accuracyHeading: RZ.t("coaching.accuracy_heading"), accuracyNote: RZ.html("coaching.accuracy_note"), debriefHeading: RZ.t("coaching.debrief_heading"),
        debriefNote: RZ.has("coaching.debrief_note") ? RZ.html("coaching.debrief_note") : "" });
    } else $("report-host").innerHTML = `<div class="card"><p style="margin:0">${RZ.html("coaching.none")}</p></div>`;
    RZ.renderFootnotes($("fn-host"));
  }
  if (recs.length) {
    if (recs.length > 1) {
      $("rec-picker").innerHTML = `<span class="note">${esc(RZ.ui("pick_recording", "Recording:"))}</span> ` + recs.map((r, i) => `<button class="btn small" type="button" aria-pressed="false" data-i="${i}">${esc(r.label)}</button>`).join(" ");
      $("rec-picker").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.i))));
      // the same row of buttons above the coaching report, so the report can be swapped without scrolling back up
      const c2 = $("rec-picker-2");
      c2.innerHTML = `<span class="note">${esc(RZ.ui("report_on", "Report on:"))}</span> ` + recs.filter((r) => r.coach).map((r) => `<button class="btn small" type="button" data-i="${recs.indexOf(r)}">${esc(r.label)}</button>`).join(" ");
      c2.querySelectorAll("button").forEach((b) => b.addEventListener("click", async () => { await show(Number(b.dataset.i)); $("coaching").scrollIntoView({ block: "start" }); }));
    }
    await show(0);
  }

  /* 4. speaking */
  if (tts) {
    Chat.mount($("chat-host"), tts);
    const s = RZ.score(tts.score);
    $("tts-score").innerHTML = `<div class="score-line">${RZ.chip(s, { key: RZ.t("verdict.chips.Q4") || "Speaking" })} <span class="note">${RZ.html("speaking.score_line")}</span></div>`;
    const trials = tts.voice_trials || [];
    if (trials.length) {
      const pct = (x) => (Math.ceil(x * 1000 - 1e-9) / 10).toFixed(1) + "%";
      const items = trials.map((t) => `<li><span class="trial-label">${esc(t.label || "")}</span><audio controls preload="none" src="${esc(t.mp3 || "")}"></audio><span class="note">${
        t.cer != null ? `${pct(t.cer)} lost on the round trip (measured)` : ""}</span></li>`).join("");
      const box = document.createElement("div");
      box.className = "card trials";
      box.innerHTML = `<p class="subcard-title">${esc(RZ.t("speaking.trials_heading") || "Other voices we tried, reading the same sentence")}</p><ul class="trial-list">${items}</ul>`;
      (document.querySelector('[data-copy="speaking.note"]') || $("tts-score")).after(box);
    }
  }
  const sl = $("speak-link");
  if (sl && RZ.has("speaking.review_line")) { sl.innerHTML = RZ.html("speaking.review_line"); sl.hidden = false; }

  RZ.renderFootnotes($("fn-host"));
  RZ.buildToc();
  RZ.settleHash();
})();
