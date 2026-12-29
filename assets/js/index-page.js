/* index-page.js — renders index.html from data/summary.json, data/scheme.json and data/copy.json ("index.*").
 * Same layout as the earlier round's overview. */
(async function () {
  const RZ = window.RZ, $ = (id) => document.getElementById(id), esc = RZ.esc;
  await RZ.boot({});
  RZ.fillCopy();
  document.querySelectorAll("p.note[data-copy], span[data-copy]").forEach((n) => { if (!RZ.has(n.getAttribute("data-copy"))) n.hidden = true; });
  const [summary, scheme] = await Promise.all([RZ.load("data/summary.json"), RZ.load("data/scheme.json")]);
  const cols = summary.columns, qcols = cols.filter((c) => c.key !== "verdict"), vcol = cols.find((c) => c.key === "verdict");

  $("conditions").innerHTML = (summary.conditions || []).map((c) => `<li>${RZ.inline(c)}</li>`).join("");
  const scoreCell = (r, c) => { const x = r.cells && r.cells[c.key]; return `<td data-h="${esc(c.title)}">${RZ.chip(x, { href: x && x.href })}${x && x.note ? `<span class="cell-note">${esc(x.note)}</span>` : ""}</td>`; };
  const verdictCell = (r) => { const v = r.cells && r.cells.verdict; return `<td data-h="${esc(vcol.title)}">${v ? RZ.chip(v, { href: v.href, noLabel: true }) + (v.label ? `<span class="cell-note">${esc(v.label)}</span>` : "") : ""}</td>`; };
  const head = `<thead><tr><th scope="col">Language</th>${cols.map((c) => `<th scope="col">${esc(c.title)}</th>`).join("")}</tr></thead>`;
  $("summary-table").innerHTML = `<table class="summary"><caption class="sr-only">Scores by language</caption>${head}<tbody>${summary.rows.map((r) =>
    `<tr><th scope="row"><a href="${esc(r.page)}">${esc(r.name)}</a></th>${qcols.map((c) => scoreCell(r, c)).join("")}${verdictCell(r)}</tr>`).join("")}</tbody></table>`;

  const pipe = (title, steps) => `<div class="card"><p class="subcard-title">${esc(title)}</p><ol class="pipeline">${steps.map((s, i) => `<li><span class="n">${i + 1}</span>${RZ.inline(s)}</li>`).join("")}</ol></div>`;
  $("pipelines").innerHTML = pipe("Curriculum page → lesson plan", RZ.raw("index.method.diagram_lp")) + pipe("Lesson recording → coaching report", RZ.raw("index.method.diagram_coach"));
  const leg = summary.legend || {};
  $("labels-key").innerHTML = [["measured", "measured"], ["proxy", "proxy"], ["AI-judged", "ai"], ["native ear pending", "pending"], ["verdict", "verdict"]].filter(([k]) => leg[k]).map(([k, cls]) =>
    `<div class="card"><span class="chip ${cls}" style="justify-self:start"><span class="l">${esc(k === "verdict" ? vcol.title : RZ.labelOf(k)[0])}</span></span><span class="note">${RZ.inline(leg[k])}</span></div>`).join("");

  $("lang-cards").innerHTML = summary.rows.map((r) => {
    const c = r.code;
    const chips = qcols.map((q) => RZ.chip(r.cells[q.key], { key: q.title, noLabel: true })).join(" ");
    return `<a class="card lang-card" href="${c}.html"><h3 lang="${c}">${esc(r.name)}</h3><p style="margin:0">${RZ.html(`index.languages.cards.${c}.line`).replace(/<\/?a[^>]*>/g, "")}</p><div class="chip-row">${chips}</div><span class="go">Open ${esc(r.name)} →</span></a>`;
  }).join("");

  if (scheme) {
    const shot = `<a href="${esc(scheme.sheet_url)}"><img src="${esc(scheme.screenshot)}" alt="The first rows of the term-plan sheet" style="border:1px solid var(--line);border-radius:10px;display:block"></a>`;
    $("scheme-host").innerHTML = `<div class="card">${shot}<p class="note" style="margin:10px 0">${esc(scheme.facts_line)}${RZ.cite(scheme.sources)}</p><div class="chip-row">
      <a class="btn primary" href="${esc(scheme.sheet_url)}">${esc(RZ.t("index.scheme.cta"))} ↓</a> <a class="btn small" href="${esc(scheme.results_url)}">${esc(RZ.t("index.scheme.results_cta"))} ↓</a></div></div>`;
  }
  const table = (colsKey, rowsKey) => { const cs = RZ.raw(colsKey), rs = RZ.raw(rowsKey);
    return `<table class="plain"><thead><tr>${cs.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${rs.map((r) => `<tr>${r.map((x) => `<td>${RZ.inline(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`; };
  $("ship-table").innerHTML = table("index.ship.columns", "index.ship.rows");
  $("cost-table").innerHTML = table("index.cost.columns", "index.cost.rows");
  RZ.renderFootnotes($("fn-host"));
  RZ.buildToc();
  RZ.settleHash();
})();
