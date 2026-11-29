/**
 * Thin client for the GitHub REST API (Contents & Actions).
 * Runs 100% in the browser using a Fine-grained Personal Access Token.
 */

const API_BASE = "https://api.github.com";

/** Encode a UTF-8 string to base64 without call-stack overflow on large files. */
export function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64(bytes);
}

/** Encode a Uint8Array / ArrayBuffer to base64. */
export function bytesToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Decode base64 (with optional newlines from GitHub API) to a UTF-8 string. */
export function base64ToUtf8(b64) {
  const clean = b64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export class GitHubClient {
  constructor({ owner, repo, branch = "master", token }) {
    this.owner = owner.trim();
    this.repo = repo.trim();
    this.branch = branch.trim();
    this.token = token.trim();
  }

  async request(path, options = {}) {
    const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${this.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {}),
    };

    const res = await fetch(url, { ...options, headers });
    if (res.status === 204) return null;

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data.message || `GitHub API error (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /** Verify token and repository access. */
  async verifyRepo() {
    return this.request(`/repos/${this.owner}/${this.repo}`);
  }

  /** List files/folders in a directory at the configured branch. */
  async listDirectory(dirPath = "") {
    const cleanPath = dirPath.replace(/^\/+|\/+$/g, "");
    const encoded = cleanPath
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
    const suffix = encoded ? `/${encoded}` : "";
    const data = await this.request(
      `/repos/${this.owner}/${this.repo}/contents${suffix}?ref=${encodeURIComponent(this.branch)}`
    );
    return Array.isArray(data) ? data : [data];
  }

  /** Fetch a text file's decoded content and SHA. */
  async getFile(filePath) {
    const cleanPath = filePath.replace(/^\/+/, "");
    const data = await this.request(
      `/repos/${this.owner}/${this.repo}/contents/${cleanPath}?ref=${encodeURIComponent(this.branch)}`
    );
    return {
      path: data.path,
      name: data.name,
      sha: data.sha,
      size: data.size,
      content: data.content ? base64ToUtf8(data.content) : "",
    };
  }

  /** Create or update a UTF-8 text file. Omit `sha` when creating a new file. */
  async saveFile(filePath, textContent, message, sha = null) {
    const cleanPath = filePath.replace(/^\/+/, "");
    const body = {
      message,
      content: utf8ToBase64(textContent),
      branch: this.branch,
    };
    if (sha) body.sha = sha;

    return this.request(`/repos/${this.owner}/${this.repo}/contents/${cleanPath}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  /** Upload or overwrite a binary file (e.g., PNG/JPG/PDF). */
  async uploadBinary(filePath, arrayBuffer, message, sha = null) {
    const cleanPath = filePath.replace(/^\/+/, "");
    const body = {
      message,
      content: bytesToBase64(arrayBuffer),
      branch: this.branch,
    };
    if (sha) body.sha = sha;

    return this.request(`/repos/${this.owner}/${this.repo}/contents/${cleanPath}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  /** Delete a file by path and SHA. */
  async deleteFile(filePath, sha, message) {
    const cleanPath = filePath.replace(/^\/+/, "");
    return this.request(`/repos/${this.owner}/${this.repo}/contents/${cleanPath}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        sha,
        branch: this.branch,
      }),
    });
  }

  /** Fetch the latest workflow runs for the Pages deploy status badge. */
  async getLatestWorkflowRuns(perPage = 5) {
    const data = await this.request(
      `/repos/${this.owner}/${this.repo}/actions/runs?per_page=${perPage}`
    );
    return data.workflow_runs || [];
  }

  /** Fetch recent commits on the active branch. */
  async getRecentCommits(perPage = 8) {
    const data = await this.request(
      `/repos/${this.owner}/${this.repo}/commits?sha=${encodeURIComponent(this.branch)}&per_page=${perPage}`
    );
    return Array.isArray(data) ? data : [];
  }
}
