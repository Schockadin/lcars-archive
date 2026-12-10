import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDialogueAction } from "@/app/user/dialogues/new/actions";
import { createSession } from "@/lib/session";
import { formData, insertCharacter, insertNpcEntry, insertUser } from "./helpers";

const cookies = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const value = cookies.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: (name: string, value: string) => cookies.set(name, value),
    delete: (name: string) => cookies.delete(name),
  })),
  headers: vi.fn(async () => new Headers()),
}));

beforeEach(() => {
  cookies.clear();
});

async function login(role: "player" | "admin") {
  const user = await insertUser({ role });
  await createSession({
    id: user.id,
    email: user.email,
    role,
    session_version: 0,
  });
  return user;
}

function dialogueForm(userId: number, ownSpeaker: string, partner: string) {
  return formData({
    userId: String(userId),
    ownSpeaker,
    partners: partner,
    title: "Gespräch",
    bodyMarkdown: "Hallo!",
  });
}

describe("createDialogueAction", () => {
  it("weist eigene Charakterentwürfe als Sprecher zurück", async () => {
    const user = await login("player");
    const own = await insertCharacter({ playerId: user.id, isDraft: true });
    const partnerUser = await insertUser();
    const partner = await insertCharacter({ playerId: partnerUser.id });

    const result = await createDialogueAction(
      {},
      dialogueForm(user.id, `c${own.id}`, `c${partner.id}`),
    );

    expect(result).toEqual({ error: "Ungültiger eigener Charakter." });
  });

  it("weist auch für die Administration NPC-Entwürfe als Gesprächspartner zurück", async () => {
    const user = await login("admin");
    const own = await insertCharacter({ playerId: user.id });
    const draft = await insertNpcEntry({ isDraft: true });

    const result = await createDialogueAction(
      {},
      dialogueForm(user.id, `c${own.id}`, `n${draft.id}`),
    );

    expect(result).toEqual({ error: "Ungültiger Gesprächspartner." });
  });
});
