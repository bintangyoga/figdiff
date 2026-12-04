// Reads a /gh/... address. Pure functions, so they can be tested without a browser.
//
//   /gh/                              the start page (paste a GitHub address)
//   /gh/<owner>/<repo>                the .figcraft files at the default branch
//   /gh/<owner>/<repo>/tree/<ref>     the same at a branch, tag or commit
//   /gh/<owner>/<repo>/blob/<ref>/<path>   one design (use ?ref= when the ref contains a slash)
//   /gh/<owner>/<repo>/compare/<base>...<head>
//   /gh/<owner>/<repo>/pull/<number>

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;
// A ref is a branch, tag or commit. No spaces or control characters, and none of git's forbidden characters.
// eslint-disable-next-line no-control-regex
const REF = /^[^\s\u0000-\u001f\u007f~^:?*[\\]{1,200}$/;

export const isOwner = (s) => OWNER.test(s);
export const isRepo = (s) => REPO.test(s) && s !== "." && s !== ".." && !s.endsWith(".git");
export const isRef = (s) => REF.test(s) && !s.includes("..") && !s.startsWith("/") && !s.endsWith("/") && !s.endsWith(".lock");
export const isPath = (s) =>
  s.length > 0 && s.length <= 1024 && s.split("/").every((p) => p !== "" && p !== "." && p !== "..") && !/[\u0000-\u001f]/.test(s); // eslint-disable-line no-control-regex

/** The route for a path (and optional query string), or `{ view: "invalid", message }`. */
export function parseRoute(pathname, search = "") {
  const parts = pathname
    .replace(/^\/gh\/?/, "")
    .split("/")
    .filter(Boolean)
    .map(safeDecode);
  if (parts.length === 0) return { view: "home" };
  const [owner, repo, kind, ...rest] = parts;
  if (!isOwner(owner ?? "")) return bad(`“${owner}” is not a GitHub user or organization name.`);
  if (repo === undefined) return bad("Add the repository name: /gh/<owner>/<repo>.");
  if (!isRepo(repo)) return bad(`“${repo}” is not a valid repository name.`);
  const base = { owner, repo };
  const q = new URLSearchParams(search);
  const queryRef = q.get("ref");
  if (queryRef !== null && !isRef(queryRef)) return bad("The ref in the address is not valid.");

  if (kind === undefined) return { view: "repo", ...base, ref: queryRef };
  if (kind === "tree") {
    const ref = queryRef ?? rest.join("/");
    if (!ref) return { view: "repo", ...base, ref: null };
    return isRef(ref) ? { view: "repo", ...base, ref } : bad("The branch, tag or commit in the address is not valid.");
  }
  if (kind === "blob") {
    // With ?ref=, everything after "blob/" is the path. Without it, the first segment is the ref.
    const ref = queryRef ?? rest[0];
    const path = (queryRef !== null ? rest : rest.slice(1)).join("/");
    if (!ref || !path) return bad("Use /blob/<ref>/<path> (or ?ref= when the branch name contains a slash).");
    if (!isRef(ref)) return bad("The branch, tag or commit in the address is not valid.");
    if (!isPath(path)) return bad("The file path in the address is not valid.");
    return { view: "blob", ...base, ref, path };
  }
  if (kind === "compare") {
    const [a, b] = rest.join("/").split("...");
    if (!a || !b || !isRef(a) || !isRef(b)) return bad("Use /compare/<base>...<head> with two branches, tags or commits.");
    return { view: "compare", ...base, base: a, head: b };
  }
  if (kind === "pull" || kind === "pulls") {
    const n = rest[0] ?? "";
    return /^[1-9][0-9]{0,8}$/.test(n) ? { view: "pull", ...base, number: Number(n) } : bad("Use /pull/<number>.");
  }
  return bad("This address is not supported yet. Try a repository, a pull request or a compare link.");
}

function bad(message) {
  return { view: "invalid", message };
}

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** The /gh/ address for a route. */
export function routeUrl(r) {
  const seg = (s) => s.split("/").map(encodeURIComponent).join("/");
  const root = `/gh/${encodeURIComponent(r.owner)}/${encodeURIComponent(r.repo)}`;
  switch (r.view) {
    case "repo":
      return r.ref ? `${root}?ref=${encodeURIComponent(r.ref)}` : root;
    case "blob":
      return r.ref.includes("/")
        ? `${root}/blob/${seg(r.path)}?ref=${encodeURIComponent(r.ref)}`
        : `${root}/blob/${encodeURIComponent(r.ref)}/${seg(r.path)}`;
    case "compare":
      return `${root}/compare/${seg(r.base)}...${seg(r.head)}`;
    case "pull":
      return `${root}/pull/${r.number}`;
    default:
      return "/gh/";
  }
}

const KINDS = new Set(["tree", "blob", "compare", "pull", "pulls"]);
const NOT_A_LINK = "That does not look like a GitHub link. Paste a repository, pull request, compare or file address.";

/**
 * Reads what a person pastes or drops: `owner/repo`, a github.com address (repository, tree, blob, compare or
 * pull request), a clone address, or an address on this site. Returns `{ route }`, or `{ error }` with a
 * sentence saying what is wrong and what would work.
 */
export function readInput(text) {
  let t = String(text ?? "").trim();
  if (!t) return fail("Paste a GitHub link first.");
  // A clone address: git@github.com:owner/repo.git
  const ssh = /^git@github\.com:(.+)$/i.exec(t);
  if (ssh) t = `github.com/${ssh[1]}`;
  if (/\s/.test(t)) return fail(NOT_A_LINK);
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${/^(www\.)?github\.com(\/|$)/i.test(t) ? t : `github.com/${t}`}`);
  } catch {
    return fail(NOT_A_LINK);
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return fail(NOT_A_LINK);
  const host = u.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") {
    if (u.pathname.startsWith("/gh/")) {
      const r = parseRoute(u.pathname, u.search);
      if (r.view === "home") return fail("Paste a GitHub link first.");
      return r.view === "invalid" ? fail(r.message) : { route: r };
    }
    if (host === "gist.github.com") return fail("Gists are not supported. Paste a repository, pull request or compare link.");
    if (/(^|\.)gitlab\./.test(host))
      return fail("This is a GitLab link. This page reads GitHub only; on GitLab, use the figdiff GitLab CI template.");
    return fail("Only github.com links work here.");
  }
  const parts = u.pathname.split("/").filter(Boolean);
  if (parts.length === 0) return fail("Add the owner and repository, like github.com/owner/repo.");
  if (parts.length === 1) return fail("Add the repository name, like owner/repo.");
  // A clone address ends in .git
  if (parts.length === 2 && /\.git$/i.test(parts[1])) parts[1] = parts[1].slice(0, -4);
  const kind = parts[2];
  if (kind !== undefined && !KINDS.has(kind)) {
    if (kind === "commit" || kind === "commits")
      return fail("Commit links are not supported yet. Paste the pull request, or a compare link between two branches.");
    return fail("This page opens a repository, a pull request, a compare link or a .figcraft file, not this kind of GitHub page.");
  }
  const r = parseRoute(`/gh/${parts.join("/")}`, u.search);
  return r.view === "invalid" ? fail(r.message) : { route: r };
}

function fail(error) {
  return { error };
}

/** Like readInput, but returns the route or null. */
export function routeFromInput(text) {
  return readInput(text).route ?? null;
}
