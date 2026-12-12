# Forwarding Desk

An independent, finite interpretation audit of the TSO conditions in **Soundness of Predictive Concurrency Analyses** (Liu, Lea and Palsberg, OOPSLA 2025).

[Interactive witness desk](https://harsh23kashyap.github.io/forwarding-desk/)

## What was checked

All 7,056 ordered pairs of nonempty 1–3 operation threads over Rx, Ry, Wx and Wy. The interpreter explores FIFO store buffering, own-buffer forwarding and all completion flushes. Stores have distinct fixed values and loads do not influence later operations.

Across 220,666 candidate graphs, 33,902 are operationally possible. A literal reading of the main-text global condition rejects 58 of those graphs across 46 programs. The external-read-from appendix variant agrees with the operational oracle throughout this fragment. Sequential consistency intentionally rejects 1,052 operational graphs.

This is a boundary between printed rule interpretations, not a claim that the paper's predictive-race algorithms or soundness theorems are invalid. It is not a processor experiment, a general equivalence proof or an estimate of real-world frequency. No author implementation was executed.

## Evidence

- `PAPER_NOTES.md`: full reading coverage, source links and interpretation.
- `FINDINGS.md`: actual results, independent validation and limits.
- `RUN_FREEZE.json`: prospective inputs, controls and implementation hashes.
- `results/first-census.jsonl`: first complete census, including graph sets and witness traces.
- `results/verification.json`: independent total-memory-order enumeration and DFS graph checks, without primary-code imports.
- `results/fresh-census.jsonl`: exact byte-identical fresh census.
- `website/`: static interactive application, derived from saved records.

## Run

Python 3.11+ standard library and Node.js 22+ are sufficient. No package installation is needed.

```sh
python study/check_seals.py
python study/check_results.py
python study/check_site.py
node study/check_site.mjs
python -m http.server 8000 --directory website
```

The independent checker recomputes every candidate graph and operational outcome. Its machine-state count is summed from the source records rather than independently rederived. The workflow validates recorded evidence; it does not rerun the full interpreter census. See the runner's argument interface before reproducing into a new destination: existing first-run files must never be overwritten.

## Sources

[Liu, Lea and Palsberg, 2025](https://web.cs.ucla.edu/~palsberg/paper/oopsla25.pdf), DOI 10.1145/3720435, CC BY 4.0. Full 44-page paper read, including appendices A–I. Supporting operational interpretation: [Owens, Sarkar and Sewell, A Better x86 Memory Model: x86-TSO, 2009](https://www.cl.cam.ac.uk/~pes20/weakmemory/x86tso-paper.tphols.pdf), full 17-page paper read. Sources are linked and attributed; downloaded PDFs and private browser QA are excluded from publication.

Harsh Kashyap
