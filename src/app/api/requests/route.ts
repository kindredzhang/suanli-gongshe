import { NextResponse } from "next/server";
import { listFeed } from "@/lib/feed";
import { HELP_FORM_URL } from "@/lib/repo";

export const dynamic = "force-dynamic";

/**
 * GET：求助墙列表 = 主仓库 `[求助]` Issue + 站内历史登记（只读）。
 * 写入已停用：发起求助请到主仓库的求助表单。
 */
export async function GET() {
  const feed = await listFeed();
  return NextResponse.json(feed);
}

export async function POST() {
  return NextResponse.json(
    {
      error: "READ_ONLY",
      message: `站内登记已停用：求助、认领、评论和进度更新统一在主仓库的 Issue 里完成。请到 ${HELP_FORM_URL} 发起求助。`,
      helpFormUrl: HELP_FORM_URL,
    },
    { status: 405 },
  );
}
