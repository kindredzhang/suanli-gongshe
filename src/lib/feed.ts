/**
 * 求助墙的数据来源：主仓库 `[求助]` Issue（主）+ 站内登记（历史，只读）。
 * 两种来源合并成同一个列表展示，各自保留来源标记。
 */
import { commentToRequestComment, fetchIssue, fetchIssueComments, issueToRequest, listGithubRequests } from "./github-issues";
import { getSiteRequest, listSiteRequests } from "./requests";
import type { HelpRequest } from "./types";

export interface FeedResult {
  requests: HelpRequest[];
  /** 主仓库 Issue 拉取失败时的原因（站内登记仍会返回） */
  sourceError: string | null;
  githubCount: number;
  siteCount: number;
}

function byNewest(a: HelpRequest, b: HelpRequest): number {
  if (a.createdAt === b.createdAt) return a.id < b.id ? 1 : -1;
  return a.createdAt < b.createdAt ? 1 : -1;
}

/** 合并后的全部求助，新的在前 */
export async function listFeed(): Promise<FeedResult> {
  const [gh, site] = await Promise.all([
    listGithubRequests(),
    listSiteRequests().catch(() => [] as HelpRequest[]),
  ]);
  const requests = [...gh.requests, ...site].sort(byNewest);
  return {
    requests,
    sourceError: gh.ok ? null : (gh.error ?? "UNKNOWN"),
    githubCount: gh.requests.length,
    siteCount: site.length,
  };
}

/** 单条详情。主仓库 Issue 会顺带拉一级评论 */
export async function getFeedItem(id: string): Promise<HelpRequest | null> {
  const gh = id.match(/^gh-(\d+)$/);
  if (gh) {
    const number = Number(gh[1]);
    const res = await fetchIssue(number);
    if (!res.ok || !res.issue) return null;
    const cs = await fetchIssueComments(number);
    return issueToRequest(res.issue, cs.comments.map(commentToRequestComment));
  }
  const site = id.match(/^site-(\d+)$/);
  if (site) return getSiteRequest(Number(site[1])).catch(() => null);
  return null;
}
