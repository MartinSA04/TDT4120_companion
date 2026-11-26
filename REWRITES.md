# Module rewrites

Every module in this guide is to be rewritten from a blank page, the way TFE4146 module 01
«Energibånd og ladningsbærere» was rewritten in October 2026. The old modules read like
encyclopedia articles: they went straight through the topic and stated things instead of
explaining them. Editing them sentence by sentence did not fix that. This file tracks which
modules have been rewritten and which remain.

## How a rewrite is done

Follow `WRITING.md` §9 in the framework repo (with §2, how a module teaches): start from a blank
page, build intuition before the math with sims and figures designed alongside the text, have an
independent agent review the draft, and show the maintainer the new module side by side with the
current one. Nothing is committed until the maintainer approves it.

Statuses: **to rewrite**, **in review** (a draft exists outside this repo and is with the
maintainer), **rewritten** (approved and committed).

## Status

| Module | Status | Notes |
|---|---|---|
| 01 Algoritmer og kompleksitet | **rewritten** | Rewritten from scratch with a new stepper, two sims and a figure; approved and committed 2026-10-20. The same commit moves the whole guide to the lecturer’s range notation `A[1 : n]`. |
| 02 Datastrukturer | **rewritten** | Rewritten from scratch with two sims for the stack and the queue, a list stepper, a hash-table sim, a table-doubling sim and two figures; approved after round 1 and committed 2026-10-21. |
| 03 Problemer og reduksjoner | **rewritten** | Rewritten from scratch with a CLIQUE sim, a reduction figure and two steppers (the recursive Insertion-Sort as a ladder, Largest-Group); approved after round 2 and committed 2026-10-21. Round 2 tells the clique example as people who know each other, since graphs come later. |
| 04 Splitt og hersk | **rewritten** | Rewritten from scratch with steppers for Merge, Merge-Sort (the calls as a tree) and Partition, a Quicksort-tree sim and a recursion-tree sim for the master theorem; approved after round 1 and committed 2026-10-22. |
| 05 Rangering i lineær tid | **rewritten** | Rewritten from scratch with a sim of the sorting bound as a game against the «kjiping», a decision-tree figure, a Randomized-Select stepper and a sim of it as one path down the Quicksort tree, a median-of-medians figure, a Counting-Sort stepper, a Radix-Sort sim with both failure modes and a Bucket-Sort sim; approved after round 1 and committed 2026-10-22. |
| 06 Rotfaste trestrukturer | **rewritten** | Rewritten from scratch with steppers for Tree-Insert, Inorder-Tree-Walk, Max-Heap-Extract-Max, Max-Heap-Insert and Heapsort, a sim of insertion order and height, a sim of the two ways to build a heap, and three figures; approved after round 2 and committed 2026-10-23. Round 2 puts the subject first where round 1 used inverted word order. |
| 07 Dynamisk programmering | **rewritten** | Rewritten from scratch with a sim of Cut-Rod's calls (without and with storage, and as the subproblem graph), steppers for Bottom-Up-Cut-Rod, LCS-Length with Print-LCS and Knapsack′, and three figures; approved after round 1 and committed 2026-10-24. |
| 08 Grådighet | **rewritten** | Rewritten from scratch with a sim of three greedy rules for aktivitetsutvalg, steppers for Recursive-Activity-Selector, Decode-PFC and Huffman, and four figures (the exchange of activities, binary and continuous knapsack, prefix-free codes, the Huffman swap); approved after round 1 and committed 2026-10-24. |
| 09 Traversering av grafer | **rewritten** | Rewritten from scratch with a sim of the to-do list on a street grid (oldest first, newest first or by hand), steppers for DFS (with the parentheses as a time row), Topological-Sort, Strongly-Connected-Components and BFS with Print-Path, and three figures (the graph in memory, edge classes, the component graph); approved after round 1 and committed 2026-10-24. |
| 10 Minimale spenntrær | **rewritten** | Rewritten from scratch around one village after a snowfall, with a sim for plowing by hand, a sim of the cut as a river the reader moves farms across, steppers for MST-Kruskal (with the river round u's tree), Connected-Components on disjoint sets (the village and the pointer forest together) and MST-Prim (with the river round the tree), and a figure of the exchange proof; approved after round 1 and committed 2026-10-24. |
| 11 Korteste vei fra én til alle | **rewritten** | Written from scratch (the module was a stub) around an electric car in the mountains, where a steep downhill gives a negative weight but every round trip costs power: a sim for relaxing stretches by hand (with a negative cycle as a fault on the map), steppers for Dag-Shortest-Paths, Bellman-Ford, Dijkstra on the lengths in km and Dijkstra going wrong on the power use, and two figures; shown alone, approved after round 2 and committed 2026-10-24. |
| 12 Korteste vei fra alle til alle | **rewritten** | Written from scratch (the module was a stub) around five airports placed where they are in Norway: a sim that builds the table of cheapest trips as the airports where a change of planes is allowed come in one by one, a Floyd-Warshall′ stepper with D and Π on the lecture's graph, and two figures (a path with or without k, a row of Π as a shortest-path tree); shown alone, approved after round 2 and committed 2026-11-01. Round 2 lays the airports out as in the country and drops the AI-sounding opener. |
| 13 Maksimal flyt | **rewritten** | Written from scratch (the module was a stub) around the lecture's flow network drawn as water pipes, each as wide as its capacity: a sim where the reader builds paths by tapping pipes and sends water (stuck at 13 l/s along the pipes, 16 with a step against a pipe), an Edmonds-Karp stepper with G and the residual network side by side as on the slides, and seven figures (one pipe in the residual network, the paper's figure for an exam task, the pipes at 16 with the cut and at 13, the slow Ford-Fulkerson case, a matching as flow, antiparallel edges and a super source); shown alone, approved after round 4 and committed 2026-11-08. Round 2–3 rebuilt the sim twice (the maintainer chose tapping the pipes), and round 4 cut the numbers the reader has to hold. |
| 14 NP-kompletthet | **rewritten** | Written from scratch (the module was a stub) around the lecture's kidney-exchange chains as a longest-path problem: a sim where the reader looks for a Hamilton cycle (the lecture's graph has one, the Petersen graph none), a sim of Has-Ham-Cycle where the copy u̲ slides out of u and back to close the path into a cycle, a sim of the classes where the reader assumes one problem is easy and sees what follows, a circuit sim for CIRCUIT-SAT, a sim of a verifier's memory run step by step as one circuit, and a Find-Ham-Cycle stepper that finds a cycle with a yes/no oracle; no static figures. Shown alone, approved after round 3 and committed 2026-11-26. Round 2 turned three of the figures into sims, and round 3 the last one. |
| 15 NP-komplette problemer | to rewrite |  |

The module structure was surveyed against the syllabus on 2026-10-19 and needs no change.
