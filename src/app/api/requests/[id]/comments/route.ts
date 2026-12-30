import { NextResponse } from "next/server";
import { MAIN_REPO_URL } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** 站内评论已停用：评论、认领都回到主仓库对应 Issue 完成（v1 不直接写入 GitHub） */
export async function POST() {
  return NextResponse.json(
    { error: "READ_ONLY", message: `站内评论已停用：请到主仓库对应 Issue 下评论或认领（${MAIN_REPO_URL}）。` },
    { status: 405 },
  );
}
