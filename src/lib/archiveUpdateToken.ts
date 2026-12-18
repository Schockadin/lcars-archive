import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { ArchiveUpdateCursor } from "./archiveUpdateTypes";

export type ProposedAddition = ArchiveUpdateCursor & {
  missionId: number;
  sourceHash: string;
  entryVersion: string;
  addition: string;
};

type SignedAddition = ProposedAddition & { adminId: number; expiresAt: number };

function sign(payload: string): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET ist nicht gesetzt");
  return createHmac("sha256", secret).update("archive-update:v2:").update(payload).digest();
}

export function signArchiveUpdate(proposal: ProposedAddition, adminId: number): string {
  const payload = Buffer.from(JSON.stringify({
    ...proposal, adminId, expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  } satisfies SignedAddition)).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

export function readArchiveUpdate(token: unknown, adminId: number): ProposedAddition | null {
  if (typeof token !== "string" || token.length > 32_000) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = sign(payload).toString("base64url");
  if (signature.length !== expected.length) return null;
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(Buffer.from(expected), actual)) return null;
  const proposal = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SignedAddition;
  if (proposal.adminId !== adminId || proposal.expiresAt <= Date.now()) return null;
  return proposal;
}
