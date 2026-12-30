import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LOCALES = ["en", "hi", "mr", "ta", "pa"];
const pune = { name: "Pune", region: "Maharashtra", country: "IN", lat: 18.5196, lon: 73.8554, zone: "Asia/Kolkata" };
const asha = { name: "Asha", date: "1996-08-14", time: "06:42" as string | null, place: pune, city: pune };

async function signedIn(page: Page, profile = asha) {
  await page.clock.setFixedTime(new Date("2026-12-28T10:46:00+05:30"));
  await page.addInitScript((p) => localStorage.setItem("astroapp.profile", JSON.stringify(p)), profile);
}
async function fits(page: Page) {
  // Nothing may be wider than the screen or the panel that holds it.
  expect(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(".panel, .chat, .bar, .tabs a, .btn, .chip")]
    .filter((e) => (e as HTMLElement).offsetParent !== null || e === document.documentElement)
    .filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className || e.tagName))).toEqual([]);
}

test("first visit, from language to chart, then delete", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "हिन्दी" }).click();
  await expect(page.getByRole("heading", { name: "अपनी भाषा चुनें" })).toBeVisible();
  await page.getByRole("link", { name: "English" }).click();
  await page.getByRole("link", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Make my kundli" }).click();
  await expect(page.getByText("Enter your date of birth.")).toBeVisible();
  await page.getByLabel("Name").fill("Asha");
  await page.getByLabel("Date of birth").fill("1996-08-14");
  await page.getByLabel("Time of birth").fill("06:42");
  await page.getByRole("combobox").fill("poona");
  await page.getByRole("option", { name: "Pune, Maharashtra" }).click();
  await page.getByRole("button", { name: "Make my kundli" }).click();
  await expect(page.getByRole("heading", { name: "For you today" })).toBeVisible();
  await page.goto("/en/kundli");
  await expect(page.getByText("Leo is your rising sign")).toBeVisible();
  await page.getByRole("link", { name: "Change birth details" }).click();
  await page.getByRole("button", { name: "Delete my details" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.getByRole("heading", { name: "Choose your language" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

for (const locale of LOCALES) {
  test(`${locale}: every screen fits`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await signedIn(page);
    for (const path of ["", "/birth", "/today", "/kundli", "/match", "/ask"]) {
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("h1, h2").locator("visible=true").first()).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await page.evaluate(() => document.fonts.ready);
      await fits(page);
      await page.screenshot({ path: `test-results/shots/${info.project.name}-${locale}${path.replace("/", "-")}.png` });
    }
    expect(errors).toEqual([]);
  });
}

test("the chart explains a house", async ({ page }) => {
  await signedIn(page);
  await page.goto("/en/kundli");
  await page.getByRole("button", { name: "House 11", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Income and friends" })).toBeVisible();
  await expect(page.locator(".card li").locator("visible=true")).toHaveText(["Mars", "Venus"]);
  await page.getByRole("button", { name: "D9", exact: true }).click();
  await page.getByRole("button", { name: "South Indian" }).click();
  await fits(page);
});

test("unknown birth time is explained, with no dasha", async ({ page }) => {
  await signedIn(page, { ...asha, time: null });
  await page.goto("/en/kundli");
  await expect(page.getByText("Houses are counted from your Moon sign").locator("visible=true")).toBeVisible();
  await expect(page.getByText("Current period")).toHaveCount(0);
});

test("chat shows an answer with its reasons, and survives a change of tab", async ({ page }) => {
  await signedIn(page);
  await page.route("/api/ask", (route) => route.fulfill({ json: { kind: "answer", answer: "Your chart leans towards yes.", evidence: ["lord_10", "transit_saturn"], followups: ["Which months look better?"] } }));
  await page.goto("/en/ask");
  await page.getByLabel("Type your question").fill("Should I change my job?");
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByText("Your chart leans towards yes.")).toBeVisible();
  await expect(page.getByText("Venus rules house 10")).toBeVisible();
  await expect(page.getByText("Saturn is now passing through house 8")).toBeVisible();
  if (await page.locator(".tabs").isVisible()) {
    await page.locator(".tabs").getByRole("link", { name: "Today" }).click();
    await page.locator(".tabs").getByRole("link", { name: "Ask" }).click();
    await expect(page.getByText("Your chart leans towards yes.")).toBeVisible();
  }
  await page.unroute("/api/ask");
  await page.route("/api/ask", (route) => route.fulfill({ json: { kind: "support", answer: "I'm glad you told me.", evidence: [], followups: [] } }));
  await page.getByRole("button", { name: "Which months look better?" }).click();
  await expect(page.getByRole("link", { name: "Tele MANAS 14416" })).toHaveAttribute("href", "tel:14416");
});

test("without an API key the chat says so", async ({ page }) => {
  await signedIn(page);
  await page.goto("/en/ask");
  await page.getByRole("button", { name: "What should I focus on this month?" }).click();
  await expect(page.getByText("The astrologer isn’t switched on yet.")).toBeVisible();
});


const two = {
  v: 2,
  people: [
    { id: "a1", name: "Asha", date: "1996-08-14", time: "06:42", place: pune },
    { id: "b2", name: "Vikram", date: "1994-03-10", time: "14:20", place: pune },
  ],
  activeId: "a1",
  city: pune,
};

test("switch between saved people and add another", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T10:46:00+05:30"));
  await page.addInitScript((p) => localStorage.setItem("astroapp.profile", JSON.stringify(p)), two);
  await page.goto("/en/today");
  await expect(page.locator(".people").getByRole("button", { name: "Asha" })).toHaveAttribute("aria-pressed", "true");

  // Switching the active person is live, and every panel follows (checked on the always-mounted kundli).
  await page.locator(".people").getByRole("button", { name: "Vikram" }).click();
  await expect(page.locator(".people").getByRole("button", { name: "Vikram" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".people").getByRole("button", { name: "Asha" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".p-kundli .name")).toHaveText("Vikram");

  // Add a third person from the people strip (in-app navigation keeps the saved people).
  await page.locator(".people").getByRole("link", { name: /Add person/ }).click();
  await expect(page.getByRole("heading", { name: "Add a person" })).toBeVisible();
  await page.getByLabel("Name").fill("Meera");
  await page.getByLabel("Date of birth").fill("2001-02-02");
  await page.getByLabel("Time of birth").fill("09:15");
  await page.getByRole("combobox").fill("poona");
  await page.getByRole("option", { name: "Pune, Maharashtra" }).click();
  await page.getByRole("button", { name: "Make my kundli" }).click();
  await expect(page.getByRole("heading", { name: "For you today" })).toBeVisible();
  await expect(page.locator(".people").getByRole("button", { name: "Meera" })).toBeVisible();
});

test("a match scores two saved people", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T10:46:00+05:30"));
  await page.addInitScript((p) => localStorage.setItem("astroapp.profile", JSON.stringify(p)), two);
  await page.goto("/en/match");
  await expect(page.getByText("/ 36")).toBeVisible();
  await expect(page.locator(".kootas li")).toHaveCount(8);
  await expect(page.getByText("Nadi", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Manglik (Mangal Dosha)" })).toBeVisible();
  await fits(page);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme} theme passes the accessibility scan`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme });
    await signedIn(page);
    for (const path of ["/", "/birth", "/today", "/kundli", "/match", "/ask", "/tarot"]) {
      await page.goto(`/en${path}`);
      await expect(page.locator("h1, h2").locator("visible=true").first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => [path, v.id, v.nodes.map((n) => n.html.slice(0, 120))])).toEqual([]);
    }
    await page.screenshot({ path: `test-results/shots/${info.project.name}-${colorScheme}.png` });
  });
}

test("set a PIN, log out, unlock, and switch theme", async ({ page }) => {
  await signedIn(page);
  await page.goto("/en/today");
  await expect(page.getByRole("heading", { name: "For you today" })).toBeVisible();

  // Open settings and switch to a dark theme.
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  // Set an app-lock PIN.
  await page.getByRole("button", { name: "Set a PIN" }).click();
  await page.getByPlaceholder("New 4-digit PIN").fill("1234");
  await page.getByRole("button", { name: "Save" }).click();

  // Log out: the lock screen should appear.
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Enter your PIN" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "For you today" })).toBeHidden();

  // A wrong PIN is refused, the right one lets us back in.
  await page.getByLabel("PIN").fill("0000");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("Wrong PIN. Try again.")).toBeVisible();
  await page.getByLabel("PIN").fill("1234");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("heading", { name: "For you today" })).toBeVisible();
});
