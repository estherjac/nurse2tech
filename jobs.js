// Job posts from employers are emailed here via FormSubmit (same inbox as the join form).
const JOB_POST_ENDPOINT = "https://formsubmit.co/ajax/connect@nurse2tech.com";

// Scoped in a block so names don't clash with script.js
{
  const CATEGORY_LABELS = {
    informatics: "Clinical Informatics",
    product: "Product Management",
    ux: "UX Research / Design",
    implementation: "Clinical Implementation",
    success: "Clinical Success",
    ai: "Clinical AI / Content",
    sales: "Clinical Sales",
    data: "Data & Analytics",
    operations: "Clinical Operations",
  };

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // Featured jobs from jobs.json
  const list = document.getElementById("job-list");
  const empty = document.getElementById("job-empty");
  const chips = document.querySelectorAll("[data-jfilter]");
  let jobs = [];
  let cat = "all";
  let where = "all";
  let entryOnly = false;
  let showAllClosed = false;
  const CLOSED_PREVIEW = 3;
  const WHERE = {
    remote: (j) => /remote/i.test((j.work_setting || "") + " " + (j.location || "")),
    hybrid: (j) => /hybrid/i.test(j.work_setting || ""),
    onsite: (j) => /on-?site/i.test(j.work_setting || ""),
  };
  const whereSelect = document.getElementById("where-select");

  const isNew = (d) => (Date.now() - new Date(d + "T00:00:00")) / 86400000 <= 7;

  function daysAgo(dateStr) {
    const d = Math.floor((Date.now() - new Date(dateStr + "T00:00:00")) / 86400000);
    if (isNaN(d)) return "";
    if (d <= 0) return "Today";
    if (d === 1) return "1 day ago";
    if (d < 14) return `${d} days ago`;
    if (d < 60) return `${Math.round(d / 7)} weeks ago`;
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  const card = (j, closed) => `
      <article class="job${closed ? " job-closed" : ""}">
        <div class="job-main">
          <div class="res-tags">
            ${!closed && isNew(j.posted) ? `<span class="tag tag-new">New</span>` : ""}
            <span class="tag">${esc(CATEGORY_LABELS[j.category] || j.category)}</span>
            ${j.work_setting ? `<span class="tag tag-paid">${esc(j.work_setting)}</span>` : ""}
            ${j.part_time ? `<span class="tag tag-parttime">Part-time</span>` : ""}
            ${j.entry_level ? `<span class="tag tag-entry">Entry-level</span>` : ""}
          </div>
          <h3>${esc(j.title)}</h3>
          <p class="job-co">${esc(j.company)} · <svg><use href="#i-pin"/></svg> ${esc(j.location)}</p>
          ${j.description ? `<p class="job-desc">${esc(j.description)}</p><button type="button" class="job-more" aria-expanded="false">More</button>` : ""}
        </div>
        <div class="job-side">
          <span class="job-date">${closed ? (j.closed_date ? "Closed " + esc(new Date(j.closed_date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })) : "Closed") : esc(daysAgo(j.posted))}</span>
          ${closed ? "" : `<a class="btn btn-sm" href="${esc(j.url)}" target="_blank" rel="noopener">Apply <svg class="ico-sm"><use href="#i-ext"/></svg></a>`}
        </div>
      </article>`;

  function renderJobs() {
    const inCat = jobs.filter((j) => (cat === "all" || j.category === cat) && (where === "all" || WHERE[where](j)) && (!entryOnly || j.entry_level));
    const open = inCat.filter((j) => !j.closed);
    // Most recently closed first; a job with no known close date sorts by when it was posted
    const closedOn = (j) => String(j.closed_date || j.posted);
    const closed = inCat.filter((j) => j.closed).sort((a, b) => closedOn(b).localeCompare(closedOn(a)));
    list.innerHTML = open.map((j) => card(j, false)).join("");
    const closedWrap = document.getElementById("closed-wrap");
    const shown = showAllClosed ? closed : closed.slice(0, CLOSED_PREVIEW);
    document.getElementById("closed-list").innerHTML = shown.map((j) => card(j, true)).join("");
    closedWrap.hidden = closed.length === 0;
    const more = document.getElementById("closed-more");
    more.hidden = showAllClosed || closed.length <= CLOSED_PREVIEW;
    more.textContent = `Show all ${closed.length} closed roles`;
    const count = document.getElementById("job-count");
    count.textContent = open.length === 1 ? "1 open role" : `${open.length} open roles`;
    count.hidden = !jobs.length;
    document.getElementById("job-alert").hidden = open.length === 0;
    requestAnimationFrame(markLongDescriptions);
    empty.hidden = open.length > 0;
    if (!open.length) {
      empty.querySelector("h3").textContent = jobs.length ? "No open roles in this category right now" : "New featured roles are on the way";
    }
  }


  // "More" only on descriptions that are longer than two lines
  function markLongDescriptions() {
    document.querySelectorAll(".job-desc").forEach((p) => {
      const btn = p.nextElementSibling;
      if (!btn || !btn.classList.contains("job-more")) return;
      btn.hidden = p.scrollHeight <= p.clientHeight + 2 && !p.classList.contains("open");
    });
  }
  window.addEventListener("resize", markLongDescriptions);

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".job-more");
    if (!btn) return;
    const open = btn.previousElementSibling.classList.toggle("open");
    btn.textContent = open ? "Less" : "More";
    btn.setAttribute("aria-expanded", open);
  });

  document.getElementById("closed-more").addEventListener("click", () => {
    showAllClosed = true;
    renderJobs();
  });

  const entryToggle = document.getElementById("entry-toggle");
  entryToggle.addEventListener("click", () => {
    entryOnly = !entryOnly;
    entryToggle.classList.toggle("active", entryOnly);
    entryToggle.setAttribute("aria-pressed", entryOnly);
    renderJobs();
  });

  whereSelect.addEventListener("change", () => {
    where = whereSelect.value;
    renderJobs();
  });

  chips.forEach((c) => c.addEventListener("click", () => {
    cat = c.dataset.jfilter;
    chips.forEach((x) => x.classList.toggle("active", x === c));
    renderJobs();
  }));

  fetch("jobs.json", { cache: "no-store" })
    .then((r) => r.json())
    .then((d) => {
      jobs = (d.jobs || []).sort((a, b) => String(b.posted).localeCompare(String(a.posted)));
      document.getElementById("job-filters").hidden = jobs.length === 0;
      // only show filters that have at least one job
      chips.forEach((c) => {
        const f = c.dataset.jfilter;
        if (f !== "all" && !jobs.some((x) => x.category === f)) c.hidden = true;
      });
      document.getElementById("where-filters").hidden = jobs.length === 0;
      entryToggle.hidden = !jobs.some((x) => x.entry_level && !x.closed);
      const want = new URLSearchParams(location.search).get("cat");
      const chip = want && [...chips].find((c) => c.dataset.jfilter === want && !c.hidden);
      if (chip) {
        cat = want;
        chips.forEach((c) => c.classList.toggle("active", c === chip));
      }
      renderJobs();
    })
    .catch(() => {
      document.getElementById("job-filters").hidden = true;
      renderJobs();
    });

  // Employer "post a job" form
  const form = document.getElementById("post-form");
  const note = form.querySelector(".form-note");
  const btn = form.querySelector('button[type="submit"]');

  form.addEventListener("input", (e) => e.target.classList?.remove("invalid"));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let firstBad = null;
    form.querySelectorAll("[required]").forEach((el) => {
      const v = el.value.trim();
      const bad = !v || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) || (el.type === "url" && !/^https?:\/\/\S+\.\S+/.test(v));
      el.classList.toggle("invalid", bad);
      if (bad) firstBad ??= el;
    });
    if (firstBad) {
      note.style.color = "#e0475b";
      note.textContent = "Please fill in the highlighted fields.";
      firstBad.focus();
      return;
    }

    const data = new FormData(form);
    data.set("category", CATEGORY_LABELS[data.get("category")] || data.get("category"));
    data.set("_subject", `New job post: ${data.get("job_title")} at ${data.get("company")}`);
    data.set("_replyto", data.get("email"));
    data.set("_template", "table");
    data.set("_captcha", "false");

    btn.disabled = true;
    btn.textContent = "Submitting…";
    note.textContent = "";
    try {
      const res = await fetch(JOB_POST_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || String(json.success) !== "true") throw new Error(json.message || "Submission failed.");
      form.hidden = true;
      document.getElementById("post-success").hidden = false;
    } catch (err) {
      note.style.color = "#e0475b";
      note.textContent = `Sorry, something went wrong: ${err.message} Please try again in a moment.`;
      btn.disabled = false;
      btn.innerHTML = 'Submit job <svg class="ico-sm"><use href="#i-arrow"/></svg>';
    }
  });
}
