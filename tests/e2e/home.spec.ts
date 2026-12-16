import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Homepage", () => {
  test("lets desktop visitors start and stop decorative video", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const isMobile = await page.evaluate(() => window.innerWidth < 1024);
    const backgroundVideo = page.locator(
      'video source[src*="Wathshala-Portfolio-Wave-Background.mp4"]'
    );

    await expect(backgroundVideo).toHaveCount(0);
    const play = page.getByRole("button", { name: "Play background motion" });
    if (isMobile) {
      await expect(play).toHaveCount(0);
    } else {
      await play.click();
      await expect(backgroundVideo).toHaveCount(1);
      await expect(backgroundVideo.locator("..")).toHaveAttribute(
        "preload",
        "none"
      );
      await page
        .getByRole("button", { name: "Stop background motion" })
        .click();
      await expect(backgroundVideo).toHaveCount(0);
    }
  });

  test("renders hero and projects", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", { level: 1, name: /digital products/i })
    ).toContainText(/people love to use/i);

    const isMobile = await page.evaluate(() => window.innerWidth < 1024);
    if (isMobile) {
      const profileCard = page.getByRole("complementary", { name: "Profile" });
      await expect(profileCard).toBeVisible();
      await expect(profileCard).toContainText("Wathshala Amarasinghe");
      await expect(profileCard).toContainText("Sri Lanka");
    } else {
      await expect(
        page.getByRole("navigation", { name: "Page sections" })
      ).toBeVisible();
    }

    const box = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(box.width).toBeLessThanOrEqual(box.viewport);
  });

  test("shows a working scroll-to-top control", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const scrollTopButton = page.getByRole("button", {
      name: "Scroll to top",
    });
    await expect(scrollTopButton).toBeVisible();
    await scrollTopButton.click();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeLessThan(10);
  });

  test("filters projects by discipline", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const workSection = page.locator("#work");
    const projectCards = workSection.locator("[data-project]");

    await expect(projectCards).toHaveCount(6);
    const posCard = projectCards.last();
    await expect(posCard).toHaveAttribute("data-project", "smart-web-pos");
    await expect(posCard).toHaveAttribute("href", "/work/smart-web-pos");
    await posCard.scrollIntoViewIfNeeded();
    await expect(posCard.getByText("Coming soon", { exact: true })).toBeVisible();
    await expect(posCard.getByRole("img")).toHaveCount(0);

    await workSection
      .getByRole("button", { name: "Web Development", exact: true })
      .click();
    await expect(projectCards).toHaveCount(3);
    expect(
      await projectCards.evaluateAll((cards) =>
        cards.map((card) => card.dataset.project)
      )
    ).toEqual(["kavon", "info-lanka-security", "smart-web-pos"]);
    const kavonPreview = workSection
      .locator('[data-project="kavon"] img')
      .first();
    await expect(kavonPreview).toBeVisible();
    await expect
      .poll(() =>
        kavonPreview.evaluate((image: HTMLImageElement) => image.naturalWidth)
      )
      .toBeGreaterThan(0);
    expect(
      await kavonPreview.evaluate((image) => ({
        fit: getComputedStyle(image).objectFit,
        position: getComputedStyle(image).objectPosition,
      }))
    ).toEqual({ fit: "contain", position: "50% 50%" });

    await workSection
      .getByRole("button", { name: "UI/UX Design", exact: true })
      .click();
    await expect(projectCards).toHaveCount(5);
    expect(
      await projectCards.evaluateAll((cards) =>
        cards.map((card) => card.dataset.project)
      )
    ).toEqual([
      "kavon",
      "lumi",
      "lmt-go",
      "info-lanka-security",
      "smart-web-pos",
    ]);
    const infoLankaCard = workSection.locator(
      '[data-project="info-lanka-security"]'
    );
    await expect(infoLankaCard).toHaveAttribute(
      "href",
      "/work/info-lanka-security"
    );
    const infoLankaCover = infoLankaCard.getByRole("img");
    await infoLankaCover.scrollIntoViewIfNeeded();
    await expect(infoLankaCover).toHaveAttribute(
      "src",
      /Info-Lanka-Security-Desktop-and-Mobile-Cover\.webp/
    );
    await expect
      .poll(() =>
        infoLankaCover.evaluate((image: HTMLImageElement) => image.naturalWidth)
      )
      .toBeGreaterThan(0);
    const lumiPreview = workSection.locator('[data-project="lumi"] img');
    await lumiPreview.scrollIntoViewIfNeeded();
    await expect(lumiPreview).toBeVisible();
    await expect(lumiPreview).toHaveAttribute(
      "src",
      /LUMI-Desktop-and-Mobile-Cover\.webp/
    );
    await expect
      .poll(() =>
        lumiPreview.evaluate((image: HTMLImageElement) => image.naturalWidth)
      )
      .toBeGreaterThan(0);
    await expect(workSection.locator("video")).toHaveCount(0);

    await workSection
      .getByRole("button", { name: "Graphic & Logo Design", exact: true })
      .click();
    await expect(projectCards).toHaveCount(1);
    await expect(
      workSection.getByRole("heading", {
        name: "Graphic & Logo Design",
      })
    ).toBeVisible();
    await expect(projectCards.first()).toHaveAttribute(
      "data-project",
      "nation-spice"
    );
    const nationSpiceCover = projectCards.first().getByRole("img", {
      name: /Nation Spice.*packaging mockups/i,
    });
    await expect(nationSpiceCover).toBeVisible();
    await expect(nationSpiceCover).toHaveAttribute(
      "src",
      /Nation-Spice-Packaging-Cover\.webp/
    );
    await expect
      .poll(() =>
        nationSpiceCover.evaluate(
          (image: HTMLImageElement) => image.naturalWidth
        )
      )
      .toBeGreaterThan(0);
    expect(
      await nationSpiceCover.evaluate((image) => ({
        fit: getComputedStyle(image).objectFit,
        position: getComputedStyle(image).objectPosition,
      }))
    ).toEqual({ fit: "contain", position: "50% 50%" });
  });

  test("shows the education certificate on desktop and mobile", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const educationSection = page.locator("#work-experience");
    const certificateTrigger = educationSection
      .getByRole("button", { name: /Figma to Lottie/i })
      .first();

    await expect(certificateTrigger).toBeVisible();
    await expect(certificateTrigger).toContainText("LottieFiles");
    await expect(certificateTrigger).toContainText("06/10/2026");

    const isMobile = await page.evaluate(() => window.innerWidth < 1024);
    if (isMobile) {
      await educationSection
        .getByRole("button", { name: "View certificate", exact: true })
        .click();
      const certificateDialog = page.getByRole("dialog", {
        name: "Figma to Lottie",
      });
      await expect(certificateDialog).toBeVisible();
      await expect(
        certificateDialog.getByRole("heading", {
          name: "Figma to Lottie",
        })
      ).toBeVisible();
      await expect(
        certificateDialog.getByRole("img", {
          name: /LottieFiles for Figma course certificate/i,
        })
      ).toBeVisible();
    } else {
      await certificateTrigger.hover();
      await expect(
        page
          .locator('[aria-hidden="true"]')
          .locator("img")
          .filter({
            visible: true,
          })
          .and(
            page.locator('img[alt*="LottieFiles for Figma course certificate"]')
          )
      ).toBeVisible();
    }
  });

  test("accessibility check", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("main h1")).toHaveCSS("opacity", "1");

    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
