import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError, requirePermission } from "@/lib/rbac";
import { ReviewConflictError, resolveReview } from "@/lib/import/review";

const schema = z.object({
  decision: z.enum(["KEEP_AS_IS", "NEW_NUMBER"]),
  edits: z.object({
    fullNameRaw: z.string().refine((value) => value.trim().length > 0, "Full name cannot be empty.").optional(),
    contactRaw: z.string().refine((value) => value.trim().length > 0, "Enter a new contact number.").optional(),
    whatsappRaw: z.string().optional(),
  }).optional(),
});

export async function GET(_req: Request, ctx: RouteContext<"/api/reviews/[id]">) {
  try {
    await requirePermission("import:write");
    const { id } = await ctx.params;
    const { prisma } = await import("@/lib/db");
    const review = await prisma.duplicateReview.findUnique({ where: { id } });
    if (!review) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    return NextResponse.json({ ...review, candidate: JSON.parse(review.candidateJson || "{}") as unknown });
  } catch { return NextResponse.json({ error: "Could not load review" }, { status: 403 }); }
}

export async function POST(request: Request, ctx: RouteContext<"/api/reviews/[id]">) {
  try {
    const actor = await requirePermission("import:write");
    const { id } = await ctx.params;
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
    const result = await resolveReview(id, parsed.data.decision, actor.id, parsed.data.edits);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof ReviewConflictError) return NextResponse.json({ error: error.message }, { status: 409 });
    const safeDomainMessages = ["Enter a new contact number.", "Full name cannot be empty."]; const rawMessage = error instanceof Error ? error.message : ""; return NextResponse.json({ error: safeDomainMessages.includes(rawMessage) ? rawMessage : "Could not resolve this review. No existing records were changed." }, { status: 400 });
  }
}
