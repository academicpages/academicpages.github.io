---
layout: page
title: Teaching
permalink: /teaching/
nav: true
nav_order: 4
description: Graduate Teaching Assistant, Middle Tennessee State University (2024–2026).
---

{% assign courses = site.teachings | sort: "date" | reverse %}
{% for course in courses %}
### [{{ course.title }}]({{ course.url | relative_url }})
{{ course.description }}

{% endfor %}
