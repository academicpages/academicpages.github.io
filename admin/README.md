# Academic Pages Static Admin

A browser-based admin panel for managing Academic Pages content directly via the GitHub REST API—no backend or server required.

## Usage

1. Navigate to `/admin/` on your deployed Academic Pages site (or serve the repository locally).
2. Enter your repository in `owner/repo` format (auto-detected when hosted on `*.github.io`) and branch (default `master`).
3. Create a [GitHub Fine-grained Personal Access Token](https://github.com/settings/tokens?type=beta) scoped to your Academic Pages repository with:
   - **Contents**: Read and write (required to read, create, edit, and delete files)
   - **Actions**: Read-only (optional, for the GitHub Pages deploy status badge)
4. Paste the token and click **Sign In**.

## Features

- Manage collections (`_publications`, `_talks`, `_teaching`, `_portfolio`, `_posts`, `_pages`).
- Edit `_config.yml` and `_data/navigation.yml`.
- Upload and manage media files in `images/` and `files/`.
- Split Markdown live preview and light/dark theme toggle.
