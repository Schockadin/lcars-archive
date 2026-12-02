import { test, expect } from "@playwright/test";

test("Notizanhänge sind ohne Anmeldung nicht abrufbar", async ({ request }) => {
  const response = await request.get("/api/note-attachments/1");
  expect(response.status()).toBe(401);
  expect(await response.text()).toBe("");
});
