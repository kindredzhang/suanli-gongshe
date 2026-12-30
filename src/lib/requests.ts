import { getPool } from "./db";
import type { HelpRequest, RequestComment, RequestStatus } from "./types";

/**
 * 站内登记（历史数据，只读）。
 * 求助墙现在以主仓库的 `[求助]` Issue 为准；这里保留读取网站数据库里已有的登记，
 * 让两种来源的信息在同一个页面上展示。站内写入入口暂时停用（见 README）。
 */

interface RequestRow {
  id: string;
  repo: string;
  issue_url: string | null;
  issue_number: string | null;
  summary: string;
  status: RequestStatus;
  author_id: string;
  author_login: string;
  author_image: string | null;
  created_at: string;
}

interface CommentRow {
  id: string;
  request_id: string;
  author_login: string;
  author_image: string | null;
  text: string;
  created_at: string;
}

function toRequest(r: RequestRow, comments: RequestComment[]): HelpRequest {
  return {
    id: `site-${r.id}`,
    source: "site",
    repo: r.repo,
    title: null,
    projectUrl: null,
    issueUrl: r.issue_url,
    issueNumber: r.issue_number,
    summary: r.summary,
    repro: "",
    goal: "",
    status: r.status,
    authorId: r.author_id,
    author: r.author_login,
    authorImage: r.author_image,
    createdAt: new Date(r.created_at).toISOString(),
    commentCount: comments.length,
    comments,
  };
}

function toComment(c: CommentRow): RequestComment {
  return {
    id: Number(c.id),
    author: c.author_login,
    authorImage: c.author_image,
    text: c.text,
    createdAt: new Date(c.created_at).toISOString(),
  };
}

/** 全部站内登记（带评论），新的在前 */
export async function listSiteRequests(): Promise<HelpRequest[]> {
  const pool = getPool();
  const [rs, cs] = await Promise.all([
    pool.query<RequestRow>("select * from requests order by created_at desc, id desc"),
    pool.query<CommentRow>("select * from comments order by created_at asc, id asc"),
  ]);
  const byRequest = new Map<string, RequestComment[]>();
  for (const c of cs.rows) {
    const list = byRequest.get(c.request_id) ?? [];
    list.push(toComment(c));
    byRequest.set(c.request_id, list);
  }
  return rs.rows.map((r) => toRequest(r, byRequest.get(r.id) ?? []));
}

export async function getSiteRequest(id: number): Promise<HelpRequest | null> {
  const pool = getPool();
  const r = await pool.query<RequestRow>("select * from requests where id = $1", [id]);
  if (r.rowCount === 0) return null;
  const cs = await pool.query<CommentRow>(
    "select * from comments where request_id = $1 order by created_at asc, id asc",
    [id],
  );
  return toRequest(r.rows[0], cs.rows.map(toComment));
}

export interface CreateRequestInput {
  repo: string;
  issueUrl: string | null;
  issueNumber: string | null;
  summary: string;
  authorId: string;
  authorLogin: string;
  authorImage: string | null;
}

export async function createSiteRequest(input: CreateRequestInput): Promise<HelpRequest> {
  const pool = getPool();
  const r = await pool.query<RequestRow>(
    `insert into requests (repo, issue_url, issue_number, summary, author_id, author_login, author_image)
     values ($1, $2, $3, $4, $5, $6, $7)
     returning *`,
    [input.repo, input.issueUrl, input.issueNumber, input.summary, input.authorId, input.authorLogin, input.authorImage],
  );
  return toRequest(r.rows[0], []);
}

export async function addSiteComment(input: {
  requestId: number;
  authorId: string;
  authorLogin: string;
  authorImage: string | null;
  text: string;
}): Promise<RequestComment> {
  const pool = getPool();
  const r = await pool.query<CommentRow>(
    `insert into comments (request_id, author_id, author_login, author_image, text)
     values ($1, $2, $3, $4, $5)
     returning *`,
    [input.requestId, input.authorId, input.authorLogin, input.authorImage, input.text],
  );
  return toComment(r.rows[0]);
}
