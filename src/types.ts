export interface GithubDirItem {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url?: string;
  git_url?: string;
  download_url?: string | null;
  type: "file" | "dir" | string;
}

export interface GithubFile {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  content?: string; // base64
  encoding?: string;
}
