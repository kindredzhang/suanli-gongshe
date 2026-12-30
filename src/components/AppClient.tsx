"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CONTRIBUTION_FORM_URL,
  CONTRIBUTIONS_URL,
  HELP_FORM_URL,
  HONOR_WALL_URL,
  MAIN_REPO,
  MAIN_REPO_URL,
  SITE_URL,
} from "@/lib/repo";
import { SOURCE_LABEL, STATUS_LABEL, type HelpRequest, type RequestStatus } from "@/lib/types";
import { Avatar, Icon } from "./Icon";
import { timeAgo } from "./time";

type Route = { page: "home" } | { page: "detail"; id: string };

function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, "");
  const m = h.match(/^a\/(gh-\d+|site-\d+)$/);
  if (m) return { page: "detail", id: m[1] };
  return { page: "home" };
}

interface Feed {
  requests: HelpRequest[];
  sourceError?: string | null;
  githubCount?: number;
  siteCount?: number;
}

const STATUS_ORDER: RequestStatus[] = ["open", "paired", "solved", "closed"];

function ext(href: string): { href: string; target: string; rel: string } {
  return { href, target: "_blank", rel: "noopener noreferrer" };
}

export function AppClient() {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [meta, setMeta] = useState<{ sourceError: string | null; githubCount: number; siteCount: number }>({
    sourceError: null,
    githubCount: 0,
    siteCount: 0,
  });
  const [route, setRoute] = useState<Route>({ page: "home" });
  const [filter, setFilter] = useState<"all" | RequestStatus>("all");
  const [loaded, setLoaded] = useState(false);

  // 路由同步（只认 #home 和 #a/<id>；旧的 #new / #mine 等回首页）
  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const go = useCallback((target: string) => {
    const hash = "#" + target;
    if (window.location.hash !== hash) history.pushState(null, "", hash);
    setRoute(parseHash(hash));
    window.scrollTo(0, 0);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/requests", { cache: "no-store" });
      const j = (await r.json()) as Feed;
      if (Array.isArray(j.requests)) setRequests(j.requests);
      setMeta({
        sourceError: j.sourceError ?? null,
        githubCount: j.githubCount ?? 0,
        siteCount: j.siteCount ?? 0,
      });
    } catch {
      setMeta((m) => ({ ...m, sourceError: "NETWORK" }));
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visible = useMemo(() => {
    return requests.filter((r) => filter === "all" || r.status === filter);
  }, [requests, filter]);

  // 数据里实际出现过的状态才显示筛选按钮，避免一排空标签
  const presentStatuses = useMemo(() => {
    const set = new Set(requests.map((r) => r.status));
    return STATUS_ORDER.filter((s) => set.has(s));
  }, [requests]);

  useEffect(() => {
    if (filter !== "all" && !presentStatuses.includes(filter)) setFilter("all");
  }, [filter, presentStatuses]);

  return (
    <>
      <header className="topbar">
        <div className="header wrap">
          <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); go("home"); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.svg" width="36" height="36" alt="" />
            算力下乡
          </a>
          <nav className="nav" aria-label="主导航">
            <a href="#home" aria-current={route.page === "home" ? "page" : undefined} onClick={(e) => { e.preventDefault(); go("home"); }}>
              求助墙
            </a>
            <a {...ext(HELP_FORM_URL)}>发起求助</a>
            <a {...ext(CONTRIBUTION_FORM_URL)}>登记贡献</a>
            <a {...ext(CONTRIBUTIONS_URL)}>贡献成果</a>
          </nav>
          <div className="user" id="user">
            <a className="btn github" {...ext(MAIN_REPO_URL)} aria-label={`在 GitHub 打开算力下乡主仓库 ${MAIN_REPO}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/github.svg" alt="" width="20" height="20" />
              主仓库
            </a>
          </div>
        </div>
      </header>

      <main>
        {route.page === "home" ? (
          <div id="home">
            <section className="hero" id="hero" aria-labelledby="slogan">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="meadow" src="/images/meadow.png" width="480" height="108" alt="" />
              <div className="hero-inner wrap">
                <div className="hero-copy">
                  <h1 id="slogan" tabIndex={-1}>
                    显卡不摸鱼，<span>算力来串门。</span>
                  </h1>
                  <p>
                    算力下乡 · 赛博扶贫 —— 把闲着的算力、时间和经验，用在真实的开发问题上。
                  </p>
                  <div className="hero-actions">
                    <a className="btn primary" {...ext(HELP_FORM_URL)}>
                      <Icon name="plus" size={18} />
                      发起求助
                    </a>
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => document.getElementById("wall-title")?.scrollIntoView({ behavior: "smooth" })}
                    >
                      看看谁在求助
                      <Icon name="down" size={18} />
                    </button>
                  </div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="gpu" src="/images/gpu.png" alt="一张带着爱心来串门的像素显卡" width="190" height="108" />
              </div>
            </section>

            <section className="wall wrap" id="wall" aria-labelledby="wall-title">
              <div className="wall-header">
                <h2 id="wall-title" tabIndex={-1}>
                  求助墙
                </h2>
                <div className="filters" role="group" aria-label="按状态筛选">
                  <button type="button" className="filter" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                    全部
                  </button>
                  {presentStatuses.map((s) => (
                    <button key={s} type="button" className="filter" aria-pressed={filter === s} onClick={() => setFilter(s)}>
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
                <a className="btn outline" {...ext(HELP_FORM_URL)}>
                  <Icon name="plus" size={18} />
                  发起求助
                </a>
              </div>

              <p className="wall-note" id="wall-note">
                求助来自主仓库 <a className="text-link" {...ext(MAIN_REPO_URL)}>{MAIN_REPO}</a> 的 <code>[求助]</code> Issue
                {meta.siteCount > 0 ? `，另有 ${meta.siteCount} 条站内早期登记` : ""}。认领、评论、更新进度请点进原帖。
              </p>

              {meta.sourceError ? (
                <div className="panel wall-alert" role="status">
                  暂时读不到主仓库的 Issue（{meta.sourceError}），先显示站内已有的登记；稍后刷新页面重试。
                </div>
              ) : null}

              {visible.length > 0 ? (
                <div className="cards od-grid" id="cards">
                  {visible.map((item) => (
                    <article className="card" key={item.id}>
                      <div className="card-top od-row">
                        <h3 className="repo">
                          <Icon name="repo" size={19} />
                          <a
                            className="repo-link"
                            href={`#a/${item.id}`}
                            onClick={(e) => { e.preventDefault(); go(`a/${item.id}`); }}
                          >
                            <span className="od-truncate">{item.repo || "未填项目链接"}</span>
                          </a>
                        </h3>
                        <span className={`status ${item.status}`}>{STATUS_LABEL[item.status]}</span>
                      </div>
                      <p className="card-source">
                        <span className={`src-badge ${item.source}`}>{item.source === "github" ? "主仓库 Issue" : "站内登记"}</span>
                        {item.source === "github" ? <span className="card-issue-no">#{item.issueNumber}</span> : null}
                      </p>
                      {item.title ? <p className="card-title od-clamp-2">{item.title}</p> : null}
                      <p className="request od-clamp-2">{item.summary}</p>
                      <div className="card-foot">
                        <span className="by">
                          <Avatar login={item.author} image={item.authorImage} />
                          <span className="od-truncate">{item.author}</span>
                        </span>
                        {item.issueUrl && item.source === "github" ? (
                          <a
                            className="issue-link"
                            {...ext(item.issueUrl)}
                            aria-label={`在 GitHub 打开 ${MAIN_REPO} 的原帖 #${item.issueNumber}`}
                          >
                            原帖 #{item.issueNumber}
                            <Icon name="external" size={16} />
                          </a>
                        ) : null}
                        <span className="divider" aria-hidden="true" />
                        <a
                          className="comments-link"
                          href={`#a/${item.id}`}
                          aria-label={`查看 ${item.repo || item.title || "这条求助"} 的 ${item.commentCount} 条评论`}
                          onClick={(e) => { e.preventDefault(); go(`a/${item.id}`); }}
                        >
                          <Icon name="comment" size={17} />
                          {item.commentCount}
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              ) : loaded ? (
                <div className="panel empty" id="no-results">
                  <p>{filter === "all" ? "现在还没有求助，欢迎来发起第一条。" : "这个状态下还没有求助。"}</p>
                  {filter !== "all" ? (
                    <button type="button" className="text-link" onClick={() => setFilter("all")}>
                      查看全部
                    </button>
                  ) : null}
                </div>
              ) : null}
            </section>

            <section className="wrap source" id="source" aria-labelledby="source-title">
              <div className="panel source-card">
                <div className="source-mark" aria-hidden="true">
                  <Icon name="star" size={26} />
                </div>
                <div className="source-copy">
                  <h2 id="source-title">
                    算力下乡 · 赛博扶贫
                    <span>把闲着的算力、时间和经验，用在真实的开发问题上。</span>
                  </h2>
                  <p className="source-line">
                    <span className="source-tag">主仓库</span>
                    <a className="source-repo" {...ext(MAIN_REPO_URL)}>
                      {MAIN_REPO}
                      <Icon name="external" size={15} />
                    </a>
                    <span className="source-desc">小白龙 Mars 发起 · 求助 / 贡献 / 网站源码（web/）都在这里</span>
                  </p>
                  <p className="source-line">
                    <span className="source-tag secondary">官网</span>
                    <a className="source-repo" {...ext(SITE_URL)}>
                      mutualgrid.online
                      <Icon name="external" size={15} />
                    </a>
                    <span className="source-desc">你正在看的这个网站 · 代码在主仓库 web/ 目录</span>
                  </p>
                  <p className="source-line">
                    <span className="source-tag secondary">贡献</span>
                    <a className="source-repo" {...ext(CONTRIBUTION_FORM_URL)}>
                      登记贡献
                      <Icon name="external" size={15} />
                    </a>
                    <a className="source-repo" {...ext(CONTRIBUTIONS_URL)}>
                      全体贡献汇总
                      <Icon name="external" size={15} />
                    </a>
                    <a className="source-repo" {...ext(HONOR_WALL_URL)}>
                      志愿者荣誉墙
                      <Icon name="external" size={15} />
                    </a>
                  </p>
                </div>
                <a className="btn star" {...ext(MAIN_REPO_URL)} aria-label={`去 GitHub 给算力下乡主仓库 ${MAIN_REPO} 点个 Star`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/github.svg" alt="" width="18" height="18" />
                  <Icon name="star" size={16} />
                  给主仓库求 Star
                </a>
              </div>
            </section>
          </div>
        ) : (
          <Detail key={route.page === "detail" ? route.id : ""} id={route.page === "detail" ? route.id : ""} listItem={requests.find((r) => r.id === (route.page === "detail" ? route.id : "")) ?? null} onBack={() => go("home")} />
        )}
      </main>

      <noscript>请启用 JavaScript，以便查看求助墙和求助详情。</noscript>
    </>
  );
}

/* ────────────────────────────── 详情 + 原帖评论（只读） ────────────────────────────── */

function Detail({ id, listItem, onBack }: { id: string; listItem: HelpRequest | null; onBack: () => void }) {
  const [item, setItem] = useState<HelpRequest | null>(
    listItem && (listItem.source === "site" || listItem.comments.length > 0) ? listItem : null,
  );
  const [loading, setLoading] = useState(!listItem || listItem.source === "github");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // 主仓库 Issue 的评论只在详情页拉；站内登记列表里已带全量评论
    if (listItem && listItem.source === "site") return;
    setLoading(true);
    fetch(`/api/requests/${id}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (cancelled) return;
        if (!r.ok) {
          setError(j.error === "NOT_FOUND" ? "这条求助不存在，或者已经从主仓库删掉了。" : "加载失败，请稍后重试。");
          return;
        }
        setItem(j.request as HelpRequest);
      })
      .catch(() => {
        if (!cancelled) setError("网络错误，请稍后重试。");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, listItem]);

  if (loading && !item) {
    return (
      <section className="wrap subpage" id="detail" aria-label="求助详情">
        <BackLink onBack={onBack} />
        <div className="panel empty">正在加载求助详情…</div>
      </section>
    );
  }

  if (!item) {
    return (
      <section className="wrap subpage" id="detail" aria-label="求助详情">
        <BackLink onBack={onBack} />
        <div className="panel empty">{error ?? "找不到这条求助。"}</div>
      </section>
    );
  }

  const isGithub = item.source === "github";
  const posted = timeAgo(item.createdAt);

  return (
    <section className="wrap subpage" id="detail" aria-label="求助详情">
      <BackLink onBack={onBack} />
      <article className="panel sheet">
        <div className="od-row-top card-top">
          <h1 className="page-heading" id="detail-title" tabIndex={-1}>
            {item.repo || (isGithub ? `主仓库求助 #${item.issueNumber}` : "站内登记")}
          </h1>
          <span className="card-tags">
            <span className={`src-badge ${item.source}`}>{SOURCE_LABEL[item.source]}</span>
            <span className={`status ${item.status}`}>{STATUS_LABEL[item.status]}</span>
          </span>
        </div>
        {item.title ? <p className="detail-title">{item.title}</p> : null}
        <div className="od-cluster posted">
          <Avatar login={item.author} image={item.authorImage} />
          <strong>{item.author}</strong>
          <time dateTime={posted.iso} title={posted.title}>
            {posted.text}
          </time>
        </div>
        <p className="description">{item.summary}</p>
        {item.repro ? (
          <div className="detail-block">
            <h2>复现步骤、环境和已尝试的方法</h2>
            <p>{item.repro}</p>
          </div>
        ) : null}
        {item.goal ? (
          <div className="detail-block">
            <h2>希望得到什么帮助</h2>
            <p>{item.goal}</p>
          </div>
        ) : null}
        <div className="issue-strip od-row">
          <Icon name="issue" />
          <span>
            {isGithub
              ? `主仓库原帖 #${item.issueNumber}`
              : item.issueUrl
                ? `GitHub Issue #${item.issueNumber}`
                : "站内登记（未附 issue）"}
          </span>
          {item.issueUrl ? (
            <a
              className="issue-link"
              {...ext(item.issueUrl)}
              aria-label={isGithub ? `在 GitHub 打开 ${MAIN_REPO} 的原帖 #${item.issueNumber}` : `在 GitHub 打开 Issue`}
            >
              {isGithub ? "看原帖" : "看 issue"}
              <Icon name="external" size={16} />
            </a>
          ) : null}
        </div>

        {isGithub && item.issueUrl ? (
          <div className="detail-cta">
            <a className="btn primary" {...ext(item.issueUrl)}>
              <img src="/images/github.svg" alt="" width="18" height="18" />
              去原帖认领 / 评论 / 更新进度
            </a>
            <p className="hint">认领、评论和进度更新都在主仓库的原帖里完成，记得先在那里说一声「我来看看」。</p>
          </div>
        ) : (
          <div className="detail-cta">
            <p className="hint">
              这是网站早期的站内登记，现在只读展示；请到主仓库 <a className="text-link" {...ext(HELP_FORM_URL)}>提交求助</a>，或找到对应 Issue 更新进度。
            </p>
          </div>
        )}
      </article>

      <section className="panel sheet conversation">
        <h2 id="discussion" tabIndex={-1}>
          {isGithub ? "原帖评论" : "评论"} <span>{item.comments.length}</span>
        </h2>
        {isGithub ? (
          <p className="conv-note">以下评论读取自主仓库原帖，只读展示。回复、认领请点上面的按钮去 GitHub 原帖。</p>
        ) : (
          <p className="conv-note">这条记录是网站早期的站内登记，评论只读展示。</p>
        )}
        {item.comments.length > 0 ? (
          <ul className="replies">
            {item.comments.map((c) => {
              const ta = timeAgo(c.createdAt);
              return (
                <li className="od-row-top reply" key={c.id}>
                  <Avatar login={c.author} image={c.authorImage} size={36} />
                  <div className="od-fill">
                    <div className="od-cluster">
                      <strong>{c.author}</strong>
                      {c.author === item.author ? <span className="author">作者</span> : null}
                      <time dateTime={ta.iso} title={ta.title}>
                        {ta.text}
                      </time>
                    </div>
                    <p>{c.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : item.source === "github" && item.commentCount > 0 ? (
          <div className="panel empty">暂时读不到原帖评论（可能触发了 GitHub 匿名访问频率限制）。<a className="text-link" {...ext(item.issueUrl ?? MAIN_REPO_URL)}>直接去 GitHub 看原帖</a></div>
        ) : (
          <p className="hint conv-empty">还没有评论。</p>
        )}
        {isGithub && item.issueUrl ? (
          <div className="conv-foot">
            <a className="btn outline" {...ext(item.issueUrl)}>
              <Icon name="comment" size={17} />
              去原帖参与讨论
            </a>
          </div>
        ) : null}
      </section>
    </section>
  );
}

function BackLink({ onBack }: { onBack: () => void }) {
  return (
    <a
      className="back"
      href="#home"
      onClick={(e) => {
        e.preventDefault();
        onBack();
      }}
    >
      <Icon name="back" />
      返回求助墙
    </a>
  );
}
