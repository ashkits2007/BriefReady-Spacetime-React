import { samples } from "./samples";

export const reviewStatuses = ["confirmed", "unclear", "missing"] as const;
export type ReviewStatus = typeof reviewStatuses[number];
export type DiffKind = "added" | "changed" | "removed";
export type ProjectStatus = "draft" | "review" | "ready";
export const labels: Record<ReviewStatus | DiffKind | ProjectStatus | "version", string> = {
  confirmed: "Confirmed", unclear: "Unclear", missing: "Missing",
  added: "Added", changed: "Changed", removed: "Removed",
  draft: "Draft", review: "Needs review", ready: "Ready", version: "Version",
};

export interface Requirement {
  id: string;
  title: string;
  detail: string;
  status: ReviewStatus;
  quote?: string;
  start?: number;
  question?: string;
  deliverable?: boolean;
}

export interface Version {
  source: string;
  items: Requirement[];
  engine?: "local" | "remote";
  checked?: string[];
  brief?: string;
}

export interface Project {
  id: string;
  name: string;
  client: string;
  tone: string;
  versions: Version[];
  updated: string;
  isDemo?: boolean;
  pinned?: boolean;
}

const storageKey = "briefready.frontend.v1";

export function readProjects(): Project[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (Array.isArray(value) && value.length && value.every(project => project.versions?.length)) return value;
  } catch {
    // A restricted browser can still run the demo in memory.
  }
  return samples;
}

export function saveProjects(projects: Project[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

export function summary(version: Version) {
  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  for (const item of version.items) counts[item.status]++;
  return counts;
}

export function projectStatus(version: Version): ProjectStatus {
  const count = summary(version);
  if (!count.confirmed && !count.unclear) return "draft";
  return count.unclear || count.missing ? "review" : "ready";
}

export function quoteRange(version: Version, item?: Requirement) {
  const quote = item?.quote;
  if (!quote) return null;
  const suggested = item.start;
  const start = suggested !== undefined && suggested >= 0 && version.source.slice(suggested, suggested + quote.length) === quote
    ? suggested
    : version.source.indexOf(quote);
  return start < 0 ? null : { start, end: start + quote.length };
}

export function defaultBrief(project: Project, version: Version) {
  const known = version.items.filter(item => item.status === "confirmed");
  const open = version.items.filter(item => item.status !== "confirmed");
  return [
    project.name, "", "Confirmed scope",
    ...(known.length ? known.map(item => "• " + item.detail) : ["To be confirmed"]),
    "", "To be confirmed",
    ...(open.length ? open.map(item => "• " + item.title) : ["No open items in this review."]),
  ].join("\n");
}

export function clientQuestions(version: Version) {
  return version.items.filter(item => item.question).sort((a,b) => Number(b.status === "missing") - Number(a.status === "missing"));
}

export interface ScopeChange {
  id: string;
  kind: DiffKind;
  before?: Pick<Requirement, "title" | "detail" | "status"> | {title: string; detail: string; status?: undefined};
  after?: Pick<Requirement, "title" | "detail" | "status"> | {title: string; detail: string; status?: undefined};
}

export function diffVersions(before: Version, after: Version): ScopeChange[] {
  const previous = new Map(before.items.map(item => [item.id,item]));
  const next = new Set(after.items.map(item => item.id));
  const changes: ScopeChange[] = [];
  for (const item of after.items) {
    const old = previous.get(item.id);
    if (!old) changes.push({ id: item.id, kind: "added", after: item });
    else if (old.detail !== item.detail || old.status !== item.status || old.title !== item.title) {
      changes.push({ id: item.id, kind: "changed", before: old, after: item });
    }
  }
  for (const item of before.items) {
    if (!next.has(item.id)) changes.push({ id: item.id, kind: "removed", before: item });
  }
  if (!changes.length && before.source !== after.source) {
    changes.push({id: "source",kind: "changed",
      before: {title: "Original request", detail: before.source},
      after: {title: "Revised request", detail: after.source},
    });
  }
  return changes;
}

// The integration team can replace review() with its FastAPI adapter.
// Requirements that represent the same scope item should keep the same id across versions.
export const reviewProvider: { review(source: string): Promise<Version> } = {
  async review(source) {
    const lines = source.split(/(?<=[.!?])\s+|\r?\n+/).map(line => line.trim()).filter(Boolean);
    const items: Requirement[] = [];
    const vague = /\b(modern|simple|asap|quickly|ideally|soon|user.friendly|something like)\b/i;
    const explicit = /^(?:please (?:add|create|build|include|provide)|we(?:'ll|’ll| will) (?:send|provide|supply)|(?:launch|publish) on)\s/i;
    const candidates = lines.filter(line => vague.test(line) || explicit.test(line));
    for (const [index,line] of candidates.entries()) {
      const match = line.match(vague);
      if (match) {
        items.push({ id: `unclear-${index}`, title: `Clarify “${match[0]}”`, detail: "The wording leaves room for interpretation.", status: "unclear", quote: line, question: `What would “${match[0]}” mean for this project in concrete terms?` });
      } else {
        items.push({ id: `requirement-${index}`, title: "Explicit request", detail: line, status: "confirmed", quote: line, deliverable: /^please/i.test(line) });
      }
    }
    if (!items.some(item => item.status === "confirmed")) {
      items.push({ id: "scope", title: "Deliverables to confirm", detail: "The local review found no explicit deliverables it could confirm.", status: "missing", question: "What specific pages, features or deliverables should be included?" });
    }
    if (!items.some(item => item.status === "confirmed" && /^(launch|publish) on\b/i.test(item.quote || ""))) {
      items.push({ id: "date", title: "Launch date to confirm", detail: "Confirm the exact launch date with the client.", status: "missing", question: "What is the exact launch date, and is it fixed?" });
    }
    return { source, items, engine: "local" };
  },
};
