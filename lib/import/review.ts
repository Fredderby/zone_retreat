import { z } from "zod";
import { prisma } from "../db";
import { FIELD_KEYS, type FieldKey } from "../normalize";
import { buildRegistration } from "./commit";

export type ReviewDecision = "KEEP_AS_IS" | "NEW_NUMBER";
export type ReviewEdits = { fullNameRaw?: string; contactRaw?: string; whatsappRaw?: string };

export class ReviewConflictError extends Error { constructor(message = "This review has already been resolved.") { super(message); this.name = "ReviewConflictError"; } }

const editsSchema = z.object({
  fullNameRaw: z.string().refine((value) => value.trim().length > 0, "Full name cannot be empty.").optional(),
  contactRaw: z.string().refine((value) => value.trim().length > 0, "Enter a new contact number.").optional(),
  whatsappRaw: z.string().optional(),
});

export async function resolveReview(
  id: string,
  decision: ReviewDecision,
  actorId: string,
  edits?: ReviewEdits,
): Promise<{ registrationId: string }> {
  const cleanEdits = editsSchema.parse(edits ?? {});
  if (decision === "NEW_NUMBER" && !cleanEdits.contactRaw?.trim()) throw new Error("Enter a new contact number.");
  if (cleanEdits.fullNameRaw !== undefined && !cleanEdits.fullNameRaw.trim()) throw new Error("Full name cannot be empty.");

  try {
    return await prisma.$transaction(
      async (tx) => {
      const review = await tx.duplicateReview.findUnique({ where: { id } });
      if (!review) throw new ReviewConflictError("Review not found.");
      if (review.status !== "PENDING") throw new ReviewConflictError();

      const candidate = JSON.parse(review.candidateJson) as { values?: Record<FieldKey, string> };
      const rawBase = Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])) as Record<FieldKey, string>;
      const raw = { ...rawBase, ...(candidate.values ?? {}) };
      raw.fullName = cleanEdits.fullNameRaw ?? raw.fullName;
      if (decision === "NEW_NUMBER") raw.contactNumber = cleanEdits.contactRaw ?? raw.contactNumber;
      if (cleanEdits.whatsappRaw !== undefined) raw.whatsappNumber = cleanEdits.whatsappRaw;
      if (decision === "NEW_NUMBER" && !raw.fullName.trim()) throw new Error("Full name cannot be empty.");

      const registration = buildRegistration(raw, review.sourceRowIndex, review.batchId, actorId);
      await tx.registration.create({ data: registration });
      const registrationId = registration.id as string;

      const claimed = await tx.duplicateReview.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: decision === "KEEP_AS_IS" ? "KEPT_AS_IS" : "CORRECTED",
          resolvedById: actorId,
          resolvedAt: new Date(),
          resolutionNotes: decision === "KEEP_AS_IS" ? "Confirmed keep as separate registration" : "Contact/number corrected for separate registration",
          createdRegistrationId: registrationId,
        },
      });
      if (claimed.count !== 1) throw new ReviewConflictError();

      await tx.importedRow.updateMany({
        where: { batchId: review.batchId, sourceRowIndex: review.sourceRowIndex, outcome: "HELD_FOR_REVIEW" },
        data: { outcome: "IMPORTED", registrationId },
      });
      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: decision === "KEEP_AS_IS" ? "DUPLICATE_REVIEW_KEPT" : "DUPLICATE_REVIEW_CORRECTED",
          entityType: "DuplicateReview",
          entityId: id,
          detailsJson: JSON.stringify({ type: review.type, registrationId, edits: cleanEdits }),
        },
      });

      return { registrationId };
    },
      { timeout: 20000, maxWait: 10000 },
    );
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") throw new ReviewConflictError("Another matching registration already exists; no changes were made.");
    throw error;
  }
}
