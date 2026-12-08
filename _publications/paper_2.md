---
layout: research
title: "Intent-conditioned and Non-toxic Counterspeech Generation using Multi-Task Instruction Tuning with RLAIF"
short_title: "CoARL"
collection: publications
category: conferences
permalink: /publication/paper_2
date: 2024-06-17
venue: "Conference of the North American Chapter of the Association for Computational Linguistics"
venue_short: "NAACL 2024"
research_area: "Counterspeech & alignment"
authors: "Amey Hengle, Aswini Kumar, Sahajpreet Singh, Anil Bandhakavi, Md Shad Akhtar, Tanmoy Chakraborty"
contribution_note: "Amey Hengle and Aswini Kumar contributed equally."
selected: true
summary: "CoARL combines instruction tuning, low-rank adaptation, and AI feedback to generate counterspeech that follows a requested intent while limiting toxicity."
excerpt: "Learning the implications of hateful statements to generate context-aware, intent-conditioned counterspeech."
paperurl: "https://aclanthology.org/2024.naacl-long.374/"
codeurl: "https://github.com/LCS2-IIITD/coarl-counterspeech"
bibtex: |
  @inproceedings{hengle-etal-2024-intent,
    title = {Intent-conditioned and Non-toxic Counterspeech Generation using Multi-Task Instruction Tuning with {RLAIF}},
    author = {Hengle, Amey and Kumar, Aswini and Singh, Sahajpreet and Bandhakavi, Anil and Akhtar, Md Shad and Chakraborty, Tanmoy},
    booktitle = {Proceedings of NAACL-HLT 2024 (Volume 1: Long Papers)},
    year = {2024},
    pages = {6716--6733},
    doi = {10.18653/v1/2024.naacl-long.374},
    url = {https://aclanthology.org/2024.naacl-long.374/}
  }
---

## Research question

Hateful statements often leave their underlying assumptions unstated. How can a language model address those implications while following a requested response strategy?

## Approach

CoARL first uses instruction tuning to model intent, reaction, and harm. It then learns low-rank adapters for intent-conditioned responses and applies reinforcement learning from AI feedback to refine their quality and reduce toxicity.

## Contribution

The study connects contextual understanding with controllable generation. Automatic and human evaluations examine whether responses follow the intended strategy, make coherent arguments, and remain appropriate to the original statement.
