---
layout: research
title: "Explore the website"
eyebrow: "Site index"
description: "Research, publications, experience, and writing by Aswini Kumar Padhi."
permalink: /sitemap/
---
<section class="content-section prose">
  <ul>
    {% for link in site.data.navigation.main %}<li><a href="{{ link.url | relative_url }}">{{ link.title }}</a></li>{% endfor %}
    <li><a href="{{ '/industry/' | relative_url }}">Industry projects</a></li>
    <li><a href="{{ '/cv/' | relative_url }}">Academic CV overview</a></li>
  </ul>
  <h2>Research papers</h2>
  <ul>{% assign papers = site.publications | sort: 'date' | reverse %}{% for paper in papers %}<li><a href="{{ paper.url | relative_url }}">{{ paper.title }}</a></li>{% endfor %}</ul>
</section>
