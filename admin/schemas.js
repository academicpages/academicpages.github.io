/**
 * Content collection schemas tailored to Academic Pages (academicpages.github.io).
 */

export const SECTIONS = [
  {
    id: "posts",
    label: "Blog Posts",
    kind: "collection",
    dir: "_posts",
    datedFilename: true,
    defaultExt: ".md",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "date", label: "Date", type: "date", required: true },
      { key: "permalink", label: "Permalink", type: "text", placeholder: "/posts/2026/11/my-post/" },
      { key: "tags", label: "Tags (comma-separated)", type: "tags" },
    ],
    defaults: () => ({
      title: "New Blog Post",
      date: todayISO(),
      permalink: `/posts/${todayISO().slice(0, 7).replace("-", "/")}/new-post/`,
      tags: ["blog"],
    }),
  },
  {
    id: "publications",
    label: "Publications",
    kind: "collection",
    dir: "_publications",
    datedFilename: true,
    defaultExt: ".md",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      {
        key: "category",
        label: "Category",
        type: "select",
        options: ["manuscripts", "conferences", "books"],
      },
      { key: "date", label: "Date", type: "date", required: true },
      { key: "venue", label: "Venue / Journal", type: "text" },
      { key: "permalink", label: "Permalink", type: "text", placeholder: "/publication/2026-01-01-paper" },
      { key: "excerpt", label: "Excerpt", type: "textarea" },
      { key: "paperurl", label: "Paper URL", type: "text", placeholder: "/files/paper.pdf" },
      { key: "slidesurl", label: "Slides URL", type: "text" },
      { key: "bibtexurl", label: "BibTeX URL", type: "text" },
      { key: "citation", label: "Citation", type: "textarea" },
      { key: "collection", label: "Collection", type: "text", readonly: true },
    ],
    defaults: () => ({
      title: "New Paper Title",
      collection: "publications",
      category: "manuscripts",
      date: todayISO(),
      venue: "",
      permalink: `/publication/${todayISO()}-new-paper`,
      excerpt: "",
      paperurl: "",
      citation: "",
    }),
  },
  {
    id: "talks",
    label: "Talks",
    kind: "collection",
    dir: "_talks",
    datedFilename: true,
    defaultExt: ".md",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "type", label: "Talk Type", type: "text", placeholder: "Talk, Tutorial, Conference proceedings talk" },
      { key: "date", label: "Date", type: "date", required: true },
      { key: "venue", label: "Venue", type: "text" },
      { key: "location", label: "Location", type: "text", placeholder: "City, Country" },
      { key: "permalink", label: "Permalink", type: "text", placeholder: "/talks/2026-01-01-talk" },
      { key: "collection", label: "Collection", type: "text", readonly: true },
    ],
    defaults: () => ({
      title: "New Talk Title",
      collection: "talks",
      type: "Talk",
      date: todayISO(),
      venue: "",
      location: "",
      permalink: `/talks/${todayISO()}-new-talk`,
    }),
  },
  {
    id: "teaching",
    label: "Teaching",
    kind: "collection",
    dir: "_teaching",
    datedFilename: true,
    defaultExt: ".md",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "type", label: "Course Type", type: "text", placeholder: "Undergraduate course, Workshop" },
      { key: "date", label: "Date", type: "date", required: true },
      { key: "venue", label: "Institution / Department", type: "text" },
      { key: "location", label: "Location", type: "text" },
      { key: "permalink", label: "Permalink", type: "text", placeholder: "/teaching/2026-spring-course" },
      { key: "collection", label: "Collection", type: "text", readonly: true },
    ],
    defaults: () => ({
      title: "New Teaching Experience",
      collection: "teaching",
      type: "Undergraduate course",
      date: todayISO(),
      venue: "",
      location: "",
      permalink: `/teaching/${todayISO()}-new-course`,
    }),
  },
  {
    id: "portfolio",
    label: "Portfolio",
    kind: "collection",
    dir: "_portfolio",
    datedFilename: false,
    defaultExt: ".md",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "excerpt", label: "Excerpt (HTML/Markdown)", type: "textarea" },
      { key: "collection", label: "Collection", type: "text", readonly: true },
    ],
    defaults: () => ({
      title: "New Portfolio Item",
      collection: "portfolio",
      excerpt: "Short description of portfolio item",
    }),
  },
  {
    id: "pages",
    label: "Pages",
    kind: "collection",
    dir: "_pages",
    datedFilename: false,
    defaultExt: ".md",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "permalink", label: "Permalink", type: "text" },
      { key: "author_profile", label: "Show Author Profile", type: "checkbox" },
      { key: "redirect_from", label: "Redirects (comma-separated)", type: "tags" },
    ],
    defaults: () => ({
      title: "New Page",
      permalink: "/new-page/",
      author_profile: true,
    }),
  },
  {
    id: "navigation",
    label: "Navigation Menu",
    kind: "yaml-file",
    path: "_data/navigation.yml",
  },
  {
    id: "config",
    label: "Site Config",
    kind: "yaml-file",
    path: "_config.yml",
  },
  {
    id: "media",
    label: "Media & Files",
    kind: "media",
    dirs: ["images", "files"],
  },
];

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function slugify(text) {
  return String(text || "untitled")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "untitled";
}
