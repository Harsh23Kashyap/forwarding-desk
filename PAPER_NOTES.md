# Jens Palsberg: predictive-concurrency soundness

Identity: current UCLA Professor, individual official profile and personal faculty page checked12December2026. No exact/alias/whole-surname match in the original294owner-reported contacted identities. No Gmail consulted, no outreach sent. Advising availability not assumed.

## Full reading

**Soundness of Predictive Concurrency Analyses**, Shuyang Liu, Doug Lea and Jens Palsberg, OOPSLA1 2025, Article101, DOI10.1145/3720435. Full44-page author version, layoutlines1–2333, including references and appendicesA–I, read to EOF. The paper states that there is no data; no released implementation or empirical benchmark is claimed. LicenseCCBY4.0. AuthorPDF:https://web.cs.ucla.edu/~palsberg/paper/oopsla25.pdf

Also read the full17-page **A Better x86 Memory Model: x86-TSO**, Scott Owens, Susmit Sarkar and Peter Sewell, TPHOLs2009, layoutlines1–796including references. https://www.cl.cam.ac.uk/~pes20/weakmemory/x86tso-paper.tphols.pdf . This is the published17-page paper, not its52-page extended report. In particular, its abstract-machine rules specify FIFO buffered stores, newest matching local-store forwarding, shared memory and eventual flush. Its discussion warns that forcing same-address write-read order into global memory order can make a model too strong.

## Main idea and boundary

The OOPSLA paper separates witness executability from global memory consistency. It supplies a three-step proof recipe: symbolic plain execution; consistent memory-order insertion; concretization. Its conditions account for control/data dependencies and lock feasibility, and it proves several existing race analyses sound. Its enhanced MCR-tso uses read elimination. It is a theoretical result; implementing small consistency checks is not a proof or reproduction of every theorem or predictor.

## Detail selected for a bounded audit

Definition9onpage16requires local acyclicity of po-loc∪com and global acyclicity of ppo∪com (plus lock terms), with com=rf∪fr∪co defined earlier. AppendixH/page43instead states TSO with rf in the local assertion and rfe in the global assertion. The rendered original pages15,16and43were inspected, so this is not based only on text extraction. In lock-free programs the lock terms vanish.

The distinction matters to store forwarding: an internal rf edge can connect a buffered write to its own thread's read even before that write is globally visible. A literal all-rf global assertion can connect this to later reads. This is a candidate presentation/interpretation discrepancy worth testing, not a declaration that the paper's soundness results or authors' algorithms are invalid.

## Planned extension

Implement independently executable finite models and compare three graph predicates (literal Definition9lock-free, AppendixH-style external-rf global, SC) against a separate FIFO store-buffer interpreter across every two-thread fixed-address read/write program with1–3operations per thread over two locations. Use data-independent constant writes and unused loads to avoid inventing branch/data semantics. All conclusions stay inside this declared fragment; no locks, RMW, branches, ARMv8, physicalhardware or full race predictor. A useful application will visualize an operational witness and the precise cycle/edge responsible for rejection, with explicit model choices rather than a universal validity badge.
