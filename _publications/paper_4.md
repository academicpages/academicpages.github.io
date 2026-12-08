---
layout: research
title: "Counterspeech the ultimate shield! Multi-Conditioned Counterspeech Generation through Attributed Prefix Learning"
short_title: "HiPPrO"
collection: publications
category: conferences
permalink: /publication/paper_4
date: 2025-07-27
venue: "Annual Meeting of the Association for Computational Linguistics"
venue_short: "ACL 2025"
research_area: "Controllable generation"
authors: "Aswini Kumar Padhi, Anil Bandhakavi, Tanmoy Chakraborty"
selected: true
summary: "HiPPrO combines hierarchical prefix learning and preference optimization to control both the response strategy and emotional tone of generated counterspeech."
excerpt: "Jointly controlling response strategy and emotion through hierarchical prefix learning and preference optimization."
paperurl: "https://aclanthology.org/2025.acl-long.1340/"
codeurl: "https://github.com/AswiniNLP/HiPPrO"
dataseturl: "https://huggingface.co/datasets/Aswini123/MultiCONAN"
bibtex: |
  @inproceedings{padhi-etal-2025-counterspeech,
    title = {Counterspeech the ultimate shield! Multi-Conditioned Counterspeech Generation through Attributed Prefix Learning},
    author = {Padhi, Aswini Kumar and Bandhakavi, Anil and Chakraborty, Tanmoy},
    booktitle = {Proceedings of ACL 2025 (Volume 1: Long Papers)},
    year = {2025},
    pages = {27643--27663},
    doi = {10.18653/v1/2025.acl-long.1340},
    url = {https://aclanthology.org/2025.acl-long.1340/}
  }
---

## Research question

An effective response to online hate depends on both what it argues and how it sounds. Can a generation model follow a chosen strategy and emotional tone together?

## Approach

HiPPrO learns attribute-specific prefixes in a hierarchy, then refines generation through preference optimization. The accompanying MultiCONAN resource adds emotion annotations to IntentCONANv2, supporting the joint study of response strategy and emotion.

## Contribution

The paper studies control over multiple response attributes rather than a single instruction. Automatic and human evaluations assess strategy adherence, relevance, and the appropriateness of the resulting counterspeech.
