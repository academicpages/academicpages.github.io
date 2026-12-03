---
permalink: /writing/
title: "Writing"
---

{% if site.posts.size > 0 %}
<ul class="post-list">
  {% for post in site.posts %}
  <li>
    <a href="{{ post.url | relative_url }}">{{ post.title }}</a>
    <span class="page__date">{{ post.date | date: "%B %-d, %Y" }}</span>
    {% if post.excerpt %}<p>{{ post.excerpt | strip_html | truncate: 200 }}</p>{% endif %}
  </li>
  {% endfor %}
</ul>
{% else %}
Posts will appear here.
{% endif %}
