# Store forwarding and a global read-from edge

In a finite census of **7,056 small programs**, the literal lock-free transcription of the main-text consistency rule rejected **58 operationally valid graphs across 46 programs**. The Appendix H-style external-read-from variant agreed with the independent FIFO store-buffer oracle on all **33,902 complete graphs**; it had no false acceptances or rejections within this fragment. This is an executable interpretation audit, **not a refutation of the paper's soundness theorems or a new TSO model**.

## Evidence and scope

The paper is *Soundness of Predictive Concurrency Analyses* (Liu, Lea and Palsberg, OOPSLA 2025). All 44 pages / 2,333 layout lines, including appendices A–I, were read. The supporting 17-page TPHOLs 2009 x86-TSO paper by Owens, Sarkar and Sewell was also read in full. Rendered main-text pages 15/16 and Appendix H/page43were visually checked: the global constraint uses all `rf` through `com` in Definition 9, but external `rfe` in Appendix H. We investigate that literal difference rather than attributing an untested implementation or intention to the authors.

Protocol 810377b, engine/analyzer 2de60a5, complete freeze 760f2ac all preceded the main enumeration. Four declared controls passed before it: own-buffer forwarding, classic store buffering allowed, SC forbidding that outcome, and read-read order preservation. No setup or control failure occurred. The first outputs and first analysis remain sealed.

Each thread contains 1–3 operations from Rx,Ry,Wx,Wy, all 84 words, all 84² ordered pairs. Locations x/y are fixed; stores have unique constant values; load values are unused. No branches, dependent stores, locks, fences, RMW, ARMv8 or physical processor execution. Completed executions flush all buffers.

The primary operational explorer issues each thread in program order, buffers stores FIFO, forwards from the newest same-location buffered store, otherwise reads shared memory, and permits oldest-store flushes. It visited 428,824 states and produced 33,902 distinct complete execution graphs. Candidate enumeration considered 220,666 read-from/coherence graph assignments. These are designed-model counts, not measured hardware or a population sample.

| Predicate | Accepted graphs | Oracle-valid graphs rejected | Invalid graphs accepted | Programs with any mismatch |
|---|---:|---:|---:|---:|
| Literal main-text all-rf global |33,844|58|0|46|
| External-rf global variant |33,902|0|0|0|
| Sequential consistency control |32,850|1,052|0|598|

The SC row is an expected stronger-model control. More rejection is not a correctness improvement. The external-rf result is exact agreement on this finite fragment, not a proof of equivalence for all programs or all memory models.

## A minimal retained example

`program-1332` has five memory events:

```
Thread0           Thread1
E0: W x           E2: W y
E1: W y           E3: R y <- E2
                  E4: R x <- initial
```

A retained operational witness issues E0 and E1 into Thread 0's buffer, issues E2 into Thread 1's buffer, reads E3 from its own pending E2, then reads E4 from initial sharedx. It subsequently flushes E0,E1,E2. The coherence order for y is E1 before E2.

The all-rf global predicate sees a cycle:

```
E0 --ppo--> E1 --co--> E2 --internal-rf--> E3 --ppo--> E4 --fr--> E0
```

The internal forwarding edge E2→E3 does not imply global visibility of E2. The external-rf global check omits that edge there, while retaining it in the separate per-location check. The concrete buffer trace independently witnesses the graph. This illustrates why conflating local forwarding and global visibility can overrestrict an implementation of the printed rule. It does not show that the paper's race-reporting algorithms produce false alarms.

## Independent verification and fresh execution

A separate checker imports none of the primary engine, runner or analyzer. It enumerates total memory-action orders, uses a latest-write rule considering both global and local program predecessors, and reconstructs all 33,902 operational graph outcomes. It independently enumerates all 220,666 candidate assignments and checks cycles with DFS rather than the primary bitset closure. It replays all 58 retained operational certificates and checks every comparison/aggregate. Primary machine-state counts were summed but not independently rederived by that different enumeration; that limitation remains explicit.

A fresh full 7,056-program execution to a new output was byte-identical to the first census. No output was overwritten, no grid or tolerance was tuned after results, and no case hit the registered resource guards.

## What the application adds

The planned witness desk makes the difference inspectable: a precise graph, a step-through buffer trace and the edge that changes the global cycle test. It is a source-bound review application, not a universal soundness checker. Extending it to branches, symbolic dependencies, fences/locks and the actual prediction criteria would require new semantics and validation. No such extension is claimed complete here.
