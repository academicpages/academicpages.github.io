---
layout: research
title: "CSEval: Towards Automated, Multi-Dimensional, and Reference-Free Counterspeech Evaluation using Auto-Calibrated LLMs"
short_title: "CSEval"
collection: publications
category: conferences
permalink: /publication/paper_3
date: 2025-04-29
venue: "Conference of the Nations of the Americas Chapter of the Association for Computational Linguistics"
venue_short: "NAACL 2025"
research_area: "Evaluation & human judgment"
authors: "Amey Hengle, Aswini Kumar Padhi, Anil Bandhakavi, Tanmoy Chakraborty"
selected: true
summary: "A human-annotated benchmark and calibrated LLM evaluator for assessing counterspeech across relevance, aggressiveness, argument coherence, and suitability."
excerpt: "Evaluating counterspeech through distinct quality dimensions and their agreement with human judgment."
paperurl: "https://aclanthology.org/2025.naacl-long.279/"
codeurl: "https://github.com/AmeyHengle/cs-eval"
bibtex: |
  @inproceedings{hengle-etal-2025-cseval,
    title = {{CSE}val: Towards Automated, Multi-Dimensional, and Reference-Free Counterspeech Evaluation using Auto-Calibrated {LLM}s},
    author = {Hengle, Amey and Padhi, Aswini Kumar and Bandhakavi, Anil and Chakraborty, Tanmoy},
    booktitle = {Proceedings of NAACL-HLT 2025 (Volume 1: Long Papers)},
    year = {2025},
    pages = {5402--5419},
    doi = {10.18653/v1/2025.naacl-long.279},
    url = {https://aclanthology.org/2025.naacl-long.279/}
  }
---

## Research question

A response can share words with a reference yet fail to challenge a hateful claim. How should counterspeech quality be measured when several different responses may be valid?

## Approach

CSEval collects human judgments along four dimensions: contextual relevance, aggressiveness, argument coherence, and suitability. Auto-CSEval uses calibrated chain-of-thought evaluation to score each dimension with a language model, without requiring a reference response.

## Contribution

The benchmark tests how closely automated scores track human assessments. Its results support evaluating counterspeech as a set of distinct qualities rather than relying on text similarity alone.
