# Prospective finite store-forwarding consistency audit

Frozen before executing the main enumerations or inspecting outcomes. The suspected all-rf versus external-rf discrepancy was identified by paper reading before this protocol; this is targeted validation, not blinded discovery.

Inputs: all ordered pairs of nonempty instruction words of length1,2or3over [Rx,Ry,Wx,Wy].84words/thread,7056programs. Two threads, fixed locationsx/y initialized0. Each static write carries a unique positive value/event identifier. Read values are unused; no branches, dependencies, fences, locks, RMW, mixed-size access or hardware. Full programs terminate and all buffers are flushed. Input order is increasing word length, then the fixed alphabet, then Cartesian pair order. Keep controls with no writes and no reads.

Primary operational oracle: an exhaustive FIFO store-buffer abstract machine following the load/store fragment of Owens/Sarkar/Sewell. Per-thread instructions issue in program order; writes append to that thread's buffer; reads take the newest same-address pending write if present, otherwise shared memory; at any time a thread's oldest pending write may flush to shared memory. Enumerate all reachable states including exact read-from IDs and per-location flush/coherence order; completed states require all instructions issued and empty buffers. Record all distinct completed graphs and at least one concrete action trace for each of up to four lexicographically first discrepancy graphs per program.

Graph candidates: enumerate all per-location permutations of writes (initialwrite first) and every matching read-from assignment, including the initial write. Construct full program order, rf, co and fr=rf^-1;co, including initialization vertices. Compare:
- literal: acyclic(po-loc ∪ rf ∪ fr ∪ co) and acyclic(ppo ∪ rf ∪ fr ∪ co).
- external-rf: same local assertion, globalacyclic(ppo ∪ rfe ∪ fr ∪ co).
- SC: acyclic(po ∪ rf ∪ fr ∪ co).
Here ppo includes read→read, read→write and write→write program-order pairs; rfe requires different issuing threads (initialwrites count external). This is an explicit lock-free transcription/variant comparison, not executing authors' code or refuting their algorithms.

Primary endpoints: per-program and aggregate exact graph false rejects and false accepts versus the operational oracle for each predicate, allgraph counts, mismatch programs, and minimal retained discrepancy certificate. No confidence intervals: designed finite census. Do not treat rejecting more graphs as improved soundness. Measure no physical prevalence or performance improvement.

Controls before main run: single-thread own-write→read always forwards; classic two-thread store-buffering permits both cross reads initial; SC forbids that outcome; read-read order is preserved. Controls are declared semantic checks, not primary-grid result selection. A failure stops the run and is preserved; fix only implementation errors in a separately committed amendment before continuing.

Independent validation: no imports from primary machine or graph checker. Enumerate linear memory-action orders, respecting read→memory and write→write program orders; for each read choose the coherence-maximal preceding matching write among writes before it in memory order or local program order, else initial. Derive complete graph sets and compare every program against the oracle. Independently compute relation closures and check per-predicate counts/digests and certificates. This is a second finite implementation, not a machine-checked proof. Fresh rerun to a new output, compare numerical/graph content, keep original first output.

Resource guard: max1000000unique machine states per program, max1000000candidategraphs per program; on hitting a guard record incomplete and stop. No partial completion claim or silent bound reduction. Single CPU execution; no model/GPU load. Deterministic outputs, append-only JSONL, refuse overwrite, no random seed or statistical tuning.

Application: forwarding witness desk with source-bound graph selector, explicit literal/external/SC model comparison, step-through FIFO action trace and cycle explanation. Unknown/unsupported inputs must be labeled. Personal notes/export must keep scientific records unchanged. Scope/limits/paper source visible. Test browser controls, responsive layout, accessibility, export, recovery, publication artifact and hosted bytes before marking complete. No email or Gmail use.
