import { expect, test } from "@playwright/test";
import { escapeHtml, validateContactSubmission } from "../../src/lib/contact";

const productionUrl = "https://wathshalaamarasinghe.com";

test.describe("SEO metadata", () => {
  test("returns the configured security headers", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();

    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain(
      "frame-ancestors 'none'"
    );
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
  });

  test("publishes canonical and social metadata", async ({ page, request }) => {
    await page.goto("/");

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      productionUrl
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      productionUrl
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /\/opengraph-image/
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image"
    );

    const socialImage = await request.get("/opengraph-image");
    expect(socialImage.ok()).toBeTruthy();
    expect(socialImage.headers()["content-type"]).toContain("image/png");
  });

  test("identifies the portfolio owner with structured data", async ({
    page,
  }) => {
    await page.goto("/");

    const jsonLd = await page
      .locator('script[type="application/ld+json"]#portfolio-structured-data')
      .textContent();
    expect(jsonLd).not.toBeNull();

    const structuredData = JSON.parse(jsonLd ?? "{}") as {
      "@graph": Array<Record<string, unknown>>;
    };
    const person = structuredData["@graph"].find(
      (entry) => entry["@type"] === "Person"
    );
    const profilePage = structuredData["@graph"].find(
      (entry) => entry["@type"] === "ProfilePage"
    );

    expect(person).toMatchObject({
      name: "Wathshala Amarasinghe",
      url: `${productionUrl}/`,
      jobTitle: "UI/UX Product Designer + Engineer",
    });
    expect(person?.sameAs).toEqual(
      expect.arrayContaining([
        "https://www.linkedin.com/in/wathshala-amarasinghe",
        "https://www.behance.net/wathshalaamarasinghe",
        "https://github.com/wathshala-amarasinghe",
      ])
    );
    expect(profilePage).toMatchObject({
      url: `${productionUrl}/`,
      mainEntity: { "@id": `${productionUrl}/#person` },
    });
  });

  for (const project of [
    { slug: "lmt-go", heading: "LMT GO" },
    { slug: "lumi", heading: "LUMI" },
    { slug: "smart-web-pos", heading: "Smart Web POS System" },
    { slug: "nation-spice", heading: "Nation Spice" },
    { slug: "info-lanka-security", heading: "Info Lanka Security" },
  ]) {
    test(`${project.heading} has a complete indexable case study`, async ({
      page,
    }) => {
      await page.goto(`/work/${project.slug}`);

      await expect(
        page.getByRole("heading", { level: 1, name: project.heading })
      ).toBeVisible();
      await expect(
        page.getByText("The challenge and my contribution")
      ).toBeVisible();
      await expect(
        page.getByText("How the direction was shaped")
      ).toBeVisible();
      await expect(page.getByText("What I would validate next")).toBeVisible();
      await expect(page.getByText("Case study content section")).toHaveCount(0);
      if (project.slug === "lumi") {
        await expect(
          page.getByRole("link", { name: "View design in Figma" })
        ).toHaveAttribute(
          "href",
          "https://www.figma.com/design/ESDIGSF6TqnBSrnxZdBJTn/Untitled?node-id=0-1&p=f&t=lg3NcT2TffwlMpBT-0"
        );
      }
      if (project.slug === "lmt-go") {
        const gallery = page.getByRole("region", {
          name: "LMT GO design gallery",
        });
        await expect(
          gallery.getByRole("link", { name: "View design in Figma" })
        ).toHaveAttribute("href", /figma.com\/design\/HB65y3WTI8IODJDcGGZ79S/);
        await expect(gallery.getByRole("img")).toHaveCount(8);
        for (const image of await gallery.getByRole("img").all()) {
          await image.scrollIntoViewIfNeeded();
          await expect
            .poll(() =>
              image.evaluate(
                (element: HTMLImageElement) => element.naturalWidth
              )
            )
            .toBeGreaterThan(0);
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth
          )
        ).toBe(true);
      }
      if (project.slug === "info-lanka-security") {
        await expect(
          page.getByRole("link", { name: "View live website" })
        ).toHaveAttribute("href", "https://infolankasecurity.lk/");
        await expect(
          page.getByRole("link", { name: "View design in Figma" })
        ).toHaveAttribute("href", /figma\.com\/design\/ibyYQCV5mB5mfjJ5u4Jk47/);
        await expect(
          page.getByRole("link", { name: "View GitHub repository" })
        ).toHaveAttribute(
          "href",
          "https://github.com/wathshala-amarasinghe/info-lanka-security"
        );
        const gallery = page.getByRole("region", {
          name: "Info Lanka Security design gallery",
        });
        const images = gallery.getByRole("img");
        await expect(images).toHaveCount(3);
        for (const image of await images.all()) {
          await image.scrollIntoViewIfNeeded();
          await expect
            .poll(() =>
              image.evaluate((element: HTMLImageElement) => element.naturalWidth)
            )
            .toBeGreaterThan(0);
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth
          )
        ).toBe(true);
      }
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        `${productionUrl}/work/${project.slug}`
      );
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        /^.{1,160}$/
      );
      const caseStudyData = JSON.parse(
        (await page.locator("#case-study-structured-data").textContent()) ?? "{}"
      );
      expect(caseStudyData["@graph"]).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            "@type": "CreativeWork",
            name: project.heading,
            url: `${productionUrl}/work/${project.slug}`,
            author: expect.objectContaining({ "@id": `${productionUrl}/#person` }),
          }),
          expect.objectContaining({ "@type": "BreadcrumbList" }),
        ])
      );
    });
  }

  test("publishes robots and only public pages in the sitemap", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBeTruthy();
    expect(await robots.text()).toContain(
      `Sitemap: ${productionUrl}/sitemap.xml`
    );

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();
    const xml = await sitemap.text();
    const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(
      (match) => match[1]
    );
    expect(locations).toEqual([
      `${productionUrl}/`,
      `${productionUrl}/work/kavon`,
      `${productionUrl}/work/lumi`,
      `${productionUrl}/work/smart-web-pos`,
      `${productionUrl}/work/nation-spice`,
      `${productionUrl}/work/lmt-go`,
      `${productionUrl}/work/info-lanka-security`,
    ]);
    expect(xml.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)).toHaveLength(1);
  });
});

test.describe("Contact API validation", () => {
  test("rejects header controls and escapes HTML email content", () => {
    expect(
      validateContactSubmission({
        user_name: "Attacker\r\nBcc: target@example.com",
        user_email: "sender@example.com",
        message: "This is a valid-length message.",
      }).success
    ).toBe(false);

    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"
    );

    expect(
      validateContactSubmission({
        user_name: "Test User",
        user_email: "test@example.com",
        message: "Hi",
      }).success
    ).toBe(true);
  });

  test("rejects unsupported, malformed and cross-origin requests", async ({
    request,
  }) => {
    const unsupported = await request.post("/api/contact", {
      data: "plain text",
      headers: { "Content-Type": "text/plain" },
    });
    expect(unsupported.status()).toBe(415);

    const malformed = await request.post("/api/contact", {
      data: "{not-json",
      headers: { "Content-Type": "application/json" },
    });
    expect(malformed.status()).toBe(400);

    const crossOrigin = await request.post("/api/contact", {
      data: {
        user_name: "Test User",
        user_email: "test@example.com",
        message: "This is a test message.",
      },
      headers: { Origin: "https://example.com" },
    });
    expect(crossOrigin.status()).toBe(403);
  });

  test("rejects invalid fields and oversized bodies", async ({ request }) => {
    const invalidEmail = await request.post("/api/contact", {
      data: {
        user_name: "Test User",
        user_email: "not-an-email",
        message: "This is a test message.",
      },
    });
    expect(invalidEmail.status()).toBe(400);

    const oversized = await request.post("/api/contact", {
      data: {
        user_name: "Test User",
        user_email: "test@example.com",
        message: "x".repeat(17_000),
      },
    });
    expect(oversized.status()).toBe(413);
  });
});
