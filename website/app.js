import { inspect, replay } from "./engine.mjs";
const $ = (id) => document.getElementById(id);
let evidence,
  selected,
  witnessIndex = 0,
  checkpoint = 0,
  timer,
  page = 0,
  undo;
let notes = {},
  storageIssue = "";
try {
  notes = JSON.parse(localStorage.getItem("forwarding-desk-notes-v1") || "{}");
  if (!notes || Array.isArray(notes) || typeof notes !== "object") {
    notes = {};
    storageIssue =
      "Saved notes could not be read. New notes can still be exported.";
  }
} catch {
  notes = {};
  storageIssue =
    "Saved notes could not be read. New notes can still be exported.";
}
const eventName = (id) =>
  id < 0 ? `initial ${id === -1 ? "x" : "y"}=0` : `E${id}`;
const noteKey = () => `${selected.id}/${witnessIndex}`;
const witness = () => selected.witnesses[witnessIndex];
function describe(action) {
  const event = selected.events.find((e) => e.id === action.event),
    loc = event.location === 0 ? "x" : "y";
  if (action.action === "issue_write")
    return `Thread ${action.thread} issues E${event.id}: W ${loc} into its local buffer.`;
  if (action.action === "flush")
    return `Thread ${action.thread} flushes E${event.id} to shared ${loc}.`;
  return `Thread ${action.thread} reads E${event.id}: ${loc} from ${eventName(action.source)} ${action.from_buffer ? "in its own buffer" : "in shared memory"}.`;
}
function stop() {
  clearInterval(timer);
  timer = undefined;
  $("play").textContent = "Play witness";
}
function choose() {
  stop();
  selected = evidence.witnesses.find((r) => r.id === $("case").value);
  witnessIndex = 0;
  checkpoint = 0;
  $("witness").replaceChildren(
    ...selected.witnesses.map(
      (_, i) =>
        new Option(
          `Witness ${i + 1} of ${selected.witnesses.length}`,
          String(i),
        ),
    ),
  );
  render();
}
function render() {
  const w = witness(),
    state = replay(selected.events, w.actions, checkpoint),
    rule = $("rule").value,
    result = inspect(selected.events, w.graph, rule);
  for (let tid = 0; tid < 2; tid++) {
    $(`thread-${tid}`).replaceChildren(
      ...selected.events
        .filter((e) => e.thread === tid)
        .map((e) => {
          const li = document.createElement("li");
          li.textContent = `E${e.id} · ${e.kind === "W" ? "write" : "read"} ${e.location === 0 ? "x" : "y"}`;
          if (state.last?.event === e.id) li.className = "current";
          else if (state.issued.includes(e.id)) li.className = "issued";
          return li;
        }),
    );
    const buffer = $(`buffer-${tid}`);
    buffer.replaceChildren();
    if (!state.buffers[tid].length) buffer.textContent = "Empty";
    else
      for (const id of state.buffers[tid]) {
        const e = selected.events.find((e) => e.id === id),
          chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = `E${id} / ${e.location === 0 ? "x" : "y"}=${id + 1}`;
        buffer.append(chip);
      }
  }
  $("memory-values").textContent =
    `x ← ${eventName(state.memory[0])}     y ← ${eventName(state.memory[1])}`;
  $("action").textContent = state.last
    ? describe(state.last)
    : "No actions yet. Both buffers are empty; shared x and y hold zero.";
  $("scrub").max = w.actions.length;
  $("scrub").value = checkpoint;
  $("scrub").setAttribute(
    "aria-valuetext",
    `Action ${checkpoint} of ${w.actions.length}`,
  );
  $("checkpoint").value = `${checkpoint} / ${w.actions.length}`;
  $("step").disabled = checkpoint === w.actions.length;
  $("verdict").textContent = result.passes
    ? "This final graph passes this rule."
    : "This final graph is rejected by this rule.";
  $("rule-description").textContent =
    rule === "literal"
      ? "Global order includes every read-from edge, including internal forwarding."
      : rule === "external"
        ? "Global order includes external read-from edges. Internal forwarding is still checked locally."
        : "Global order preserves the full per-thread program order. This is an intentionally stronger control.";
  const edges = result.globalCycle || result.localCycle;
  $("cycle").replaceChildren();
  if (!edges) {
    $("cycle").textContent =
      "No forbidden cycle. The separate local check passes too.";
  } else {
    const list = document.createElement("ol");
    list.className = "cycle-list";
    list.setAttribute("aria-label", "Edges of a forbidden cycle");
    for (const edge of edges) {
      const li = document.createElement("li");
      const a = document.createElement("b");
      a.textContent = eventName(edge.from);
      const relation = document.createElement("span");
      relation.className = edge.label === "rfi" ? "internal" : "";
      relation.textContent = `${edge.label} → ${eventName(edge.to)}`;
      li.append(a, relation);
      list.append(li);
    }
    $("cycle").append(list);
  }
  $("relations").replaceChildren();
  for (const [label, group] of [
    ["Program order", result.relations.po],
    ["Preserved program order", result.relations.ppo],
    ["Read from", result.relations.readEdges],
    ["Coherence", result.relations.co],
    ["From read", result.relations.fr],
  ]) {
    const p = document.createElement("p");
    p.textContent = `${label}: ${group.map((e) => `${eventName(e.from)} → ${eventName(e.to)} (${e.label})`).join("; ") || "none"}`;
    $("relations").append(p);
  }
  $("action-list").replaceChildren(
    ...w.actions.map((action, i) => {
      const li = document.createElement("li");
      li.textContent = describe(action);
      if (i === checkpoint - 1) li.className = "current";
      return li;
    }),
  );
  $("note-preview").textContent =
    typeof notes[noteKey()] === "string" && notes[noteKey()]
      ? notes[noteKey()]
      : "No note saved for this witness.";
  $("undo").disabled = !undo || undo.key !== noteKey();
}
function census() {
  if (!evidence) return;
  const q = $("search").value.trim().toLowerCase();
  const matches = evidence.cases.filter((r) =>
    `${r.id} ${r.threads.map((t) => t.join(" ")).join(" / ")}`
      .toLowerCase()
      .includes(q),
  );
  const pages = Math.max(1, Math.ceil(matches.length / 40));
  page = Math.min(page, pages - 1);
  $("count").textContent =
    `${matches.length.toLocaleString()} program records · page ${page + 1} / ${pages}`;
  $("census-rows").replaceChildren(
    ...matches.slice(page * 40, page * 40 + 40).map((r) => {
      const tr = document.createElement("tr");
      [
        r.id,
        r.threads.map((t) => t.join(" ")).join(" / "),
        r.counts.operational,
        r.counts.literal,
        r.counts.external,
        r.counts.sc,
      ].forEach((value) => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      });
      return tr;
    }),
  );
  $("previous").disabled = page === 0;
  $("next").disabled = page === pages - 1;
}
function notice(message) {
  $("notice").textContent = message;
}
function persist() {
  try {
    localStorage.setItem("forwarding-desk-notes-v1", JSON.stringify(notes));
    storageIssue = "";
    return true;
  } catch {
    storageIssue =
      "Browser storage is unavailable. Your note remains in this tab for export.";
    notice(
      "Browser storage is unavailable. Your note remains in this tab for export.",
    );
    return false;
  }
}
$("case").onchange = choose;
$("witness").onchange = () => {
  stop();
  witnessIndex = Number($("witness").value);
  checkpoint = 0;
  render();
};
$("rule").onchange = () => {
  stop();
  render();
};
$("step").onclick = () => {
  stop();
  checkpoint = Math.min(witness().actions.length, checkpoint + 1);
  render();
};
$("reset").onclick = () => {
  stop();
  checkpoint = 0;
  render();
};
$("scrub").oninput = () => {
  stop();
  checkpoint = Number($("scrub").value);
  render();
};
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    checkpoint = Math.min(witness().actions.length, checkpoint + 1);
    render();
    notice("Reduced motion: advanced one static checkpoint.");
    return;
  }
  if (checkpoint === witness().actions.length) checkpoint = 0;
  $("play").textContent = "Pause witness";
  timer = setInterval(() => {
    checkpoint++;
    render();
    if (checkpoint === witness().actions.length) stop();
  }, 650);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((entries) => {
  if (entries.some((e) => !e.isIntersecting)) stop();
}).observe(document.querySelector(".stage"));
$("search").oninput = () => {
  page = 0;
  census();
};
$("previous").onclick = () => {
  page--;
  census();
};
$("next").onclick = () => {
  page++;
  census();
};
$("theme").onclick = () => {
  const light = document.body.classList.toggle("light");
  $("theme").setAttribute("aria-pressed", String(light));
  $("theme").textContent = light ? "Dark theme" : "Light theme";
};
$("edit").onclick = () => {
  if (!evidence || !selected) return;
  stop();
  $("storage-status").textContent = storageIssue;
  $("note").value =
    typeof notes[noteKey()] === "string" ? notes[noteKey()] : "";
  document.querySelector("dialog").showModal();
};
$("save").onclick = () => {
  undo = { key: noteKey(), old: notes[noteKey()] };
  notes[noteKey()] = $("note").value;
  const ok = persist();
  render();
  if (ok) notice("Note saved in this browser.");
};
$("undo").onclick = () => {
  if (!undo) return;
  if (undo.old === undefined) delete notes[undo.key];
  else notes[undo.key] = undo.old;
  undo = undefined;
  const ok = persist();
  render();
  if (ok) notice("Previous note restored.");
};
$("export").onclick = () => {
  stop();
  const record = {
    schema: "forwarding-desk-review-v1",
    program: selected,
    witness_index: witnessIndex,
    witness: witness(),
    checkpoint,
    state: replay(selected.events, witness().actions, checkpoint),
    rule: $("rule").value,
    inspection: inspect(selected.events, witness().graph, $("rule").value),
    note: typeof notes[noteKey()] === "string" ? notes[noteKey()] : "",
    scope: evidence.summary.scope,
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(record, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `forwarding-desk-${selected.id}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notice("Exported the exact witness, checkpoint, model check and note.");
};
function clearEvidence() {
  stop();
  evidence = undefined;
  selected = undefined;
  checkpoint = 0;
  witnessIndex = 0;
  page = 0;
  $("app").hidden = true;
  for (const id of [
    "case",
    "witness",
    "rule",
    "play",
    "step",
    "reset",
    "scrub",
    "search",
    "previous",
    "next",
    "edit",
    "undo",
    "export",
  ])
    $(id).disabled = true;
  for (const id of [
    "case",
    "witness",
    "thread-0",
    "thread-1",
    "buffer-0",
    "buffer-1",
    "cycle",
    "relations",
    "action-list",
    "census-rows",
  ])
    $(id).replaceChildren();
  for (const id of ["memory-values", "action", "verdict", "rule-description"])
    $(id).textContent = "";
  $("count").textContent =
    "Program records are unavailable. Use Retry evidence in the witness desk.";
  $("checkpoint").value = "—";
  $("scrub").value = 0;
  $("scrub").setAttribute("aria-valuetext", "No witness loaded");
}
function enableEvidence() {
  for (const id of [
    "case",
    "witness",
    "rule",
    "play",
    "reset",
    "scrub",
    "search",
    "edit",
    "export",
  ])
    $(id).disabled = false;
}
async function load() {
  clearEvidence();
  $("retry").hidden = true;
  $("load").textContent = "Loading saved witnesses…";
  try {
    const response = await fetch("evidence.json");
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data.cases?.length !== 7056 || data.witnesses?.length !== 46)
      throw Error("Unexpected evidence shape");
    evidence = data;
    $("case").replaceChildren(
      ...data.witnesses.map(
        (r) =>
          new Option(
            `${r.id} · ${r.threads.map((t) => t.join(" ")).join(" / ")}`,
            r.id,
          ),
      ),
    );
    choose();
    census();
    $("app").hidden = false;
    enableEvidence();
    $("load").textContent =
      "46 discrepancy programs · 58 retained operational witnesses · independently replayed";
  } catch (error) {
    clearEvidence();
    $("load").textContent =
      `Evidence could not be loaded (${error.message}). Retry when the file is available. No substitute witnesses are shown.`;
    $("retry").hidden = false;
  }
}
$("retry").onclick = load;
load();

matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (event) => {
    if (event.matches) stop();
  },
);
