/**
 * Content collection schemas & structured Site Settings definitions
 * tailored to Academic Pages (academicpages.github.io).
 */

export const SECTIONS = [
  {
    id: "dashboard",
    label: "Dashboard",
    kind: "dashboard",
  },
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
    id: "drafts",
    label: "Drafts",
    kind: "collection",
    dir: "_drafts",
    datedFilename: false,
    defaultExt: ".md",
    canPublishToPosts: true,
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "permalink", label: "Permalink", type: "text", placeholder: "/posts/2026/11/my-draft/" },
      { key: "tags", label: "Tags (comma-separated)", type: "tags" },
    ],
    defaults: () => ({
      title: "New Draft Post",
      tags: ["draft"],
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
    kind: "navigation",
    path: "_data/navigation.yml",
  },
  {
    id: "config",
    label: "Site Settings",
    kind: "config",
    path: "_config.yml",
  },
  {
    id: "media",
    label: "Media & Files",
    kind: "media",
    dirs: ["images", "files"],
  },
  {
    id: "repo",
    label: "All Repo Files",
    kind: "repo",
  },
];

export const CONFIG_GROUPS = [
  {
    id: "general",
    label: "General & Theme",
    fields: [
      { path: "title", label: "Site Title", type: "text" },
      { path: "title_separator", label: "Title Separator", type: "text" },
      { path: "name", label: "Site Owner Name", type: "text" },
      { path: "description", label: "Site Description", type: "textarea" },
      { path: "url", label: "Site URL", type: "text", placeholder: "https://dev.khoka.net" },
      { path: "baseurl", label: "Base URL", type: "text" },
      {
        path: "site_theme",
        label: "Site Theme",
        type: "select",
        options: ["default", "air", "sunrise", "mint", "dirt", "contrast"],
      },
      { path: "locale", label: "Locale", type: "text" },
      { path: "words_per_minute", label: "Words per Minute", type: "number" },
      { path: "breadcrumbs", label: "Breadcrumbs", type: "checkbox" },
      { path: "talkmap_link", label: "Show Talkmap Link", type: "checkbox" },
      { path: "future", label: "Publish Future Posts", type: "checkbox" },
    ],
  },
  {
    id: "author",
    label: "Author Profile",
    fields: [
      { path: "author.name", label: "Sidebar Name", type: "text" },
      { path: "author.avatar", label: "Avatar Filename (in images/)", type: "text", placeholder: "profile.png" },
      { path: "author.pronouns", label: "Pronouns", type: "text" },
      { path: "author.bio", label: "Short Bio", type: "textarea" },
      { path: "author.location", label: "Location", type: "text" },
      { path: "author.employer", label: "Employer / University", type: "text" },
      { path: "author.email", label: "Email", type: "text" },
      { path: "author.uri", label: "Personal Website URL", type: "text" },
    ],
  },
  {
    id: "social",
    label: "Academic & Social",
    fields: [
      { path: "author.googlescholar", label: "Google Scholar URL", type: "text" },
      { path: "author.orcid", label: "ORCID URL", type: "text" },
      { path: "author.arxiv", label: "arXiv URL", type: "text" },
      { path: "author.semantic", label: "Semantic Scholar URL", type: "text" },
      { path: "author.researchgate", label: "ResearchGate URL", type: "text" },
      { path: "author.scopus", label: "Scopus URL", type: "text" },
      { path: "author.pubmed", label: "PubMed URL", type: "text" },
      { path: "author.github", label: "GitHub Username", type: "text" },
      { path: "author.linkedin", label: "LinkedIn Username", type: "text" },
      { path: "author.twitter", label: "X / Twitter Username", type: "text" },
      { path: "author.bluesky", label: "Bluesky Handle", type: "text" },
      { path: "author.youtube", label: "YouTube Username", type: "text" },
      { path: "author.kaggle", label: "Kaggle Username", type: "text" },
      { path: "author.stackoverflow", label: "StackOverflow User", type: "text" },
      { path: "author.mastodon", label: "Mastodon URL", type: "text" },
      { path: "author.medium", label: "Medium URL", type: "text" },
    ],
  },
  {
    id: "seo",
    label: "SEO, Analytics & Feeds",
    fields: [
      { path: "og_image", label: "Default OG Image (in images/)", type: "text" },
      { path: "og_description", label: "Default OG Description", type: "textarea" },
      { path: "google_site_verification", label: "Google Site Verification", type: "text" },
      { path: "bing_site_verification", label: "Bing Site Verification", type: "text" },
      {
        path: "analytics.provider",
        label: "Analytics Provider",
        type: "select",
        options: ["false", "google", "google-universal", "google-analytics-4", "custom"],
      },
      { path: "analytics.google.tracking_id", label: "Analytics Tracking ID", type: "text" },
      { path: "atom_feed.hide", label: "Hide RSS Feed", type: "checkbox" },
    ],
  },
];

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function slugify(text) {
  return (
    String(text || "untitled")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "untitled"
  );
}
