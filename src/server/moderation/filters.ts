import type { User, Visibility } from "@prisma/client";

export type ModerationCtx = {
  author: User;
  title: string;
  body: string;
  vocabText: string;
  visibility: Visibility;
};

export type ModerationDecision = { decision: "PUBLISH" } | { decision: "HOLD"; reasons: string[] };

// Bản tạm cho Task 5: Task 6 thay phần thân bằng chuỗi bộ lọc thật.
export async function moderate(_ctx: ModerationCtx): Promise<ModerationDecision> {
  return { decision: "PUBLISH" };
}
