import { chromium, webkit } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const data = JSON.parse(readFileSync("src/fire.json", "utf8"));
mkdirSync("test-results", { recursive: true });
const b = await (process.env.SAFARI ? webkit : chromium).launch();
try {
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [393, 852],
    [430, 932],
    [1280, 800],
  ]) {
    const page = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(process.env.SITE || "http://localhost:5173");
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const fit = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 1,
      );
    await page.waitForTimeout(550);
    assert(await fit());
    await btn("Страстный").tap();
    await page.waitForTimeout(800);
    const cell = (i) => page.locator(".cell").nth(i);
    assert(await fit());
    const last = await cell(360).boundingBox();
    const progress = () =>
      page.getByRole("progressbar").getAttribute("aria-valuenow");
    assert.equal(await progress(), "0");
    await cell(4).tap();
    assert.equal(await progress(), "0");
    await btn("Отменить").tap();
    await btn("Крестик").tap();
    const first = await cell(0).boundingBox();
    await page.mouse.move(first.x + 4, first.y + 4);
    await page.mouse.down();
    await page.mouse.move(first.x + 4, first.y + first.height * 18.5);
    await page.mouse.up();
    assert.equal(await progress(), "1");
    await btn("Отменить").tap();
    assert.equal(await progress(), "0");
    await btn("Закрасить").tap();
    await cell(0).tap();
    assert.equal(await page.locator(".conflict").count(), 1);
    await btn("Отменить").tap();
    assert.equal(await page.locator(".conflict").count(), 0);
    assert(last.x + last.width <= width && last.y + last.height <= height);
    await btn("Увеличить").tap();
    const viewport = page.locator(".viewport");
    while (
      (await viewport.evaluate((el) => el.scrollWidth <= el.clientWidth)) &&
      (await btn("Увеличить").isEnabled())
    )
      await btn("Увеличить").tap();
    await page.waitForTimeout(150);
    assert((await cell(0).boundingBox()).width >= 25.9);
    await page.screenshot({ path: "test-results/zoom-" + width + ".png" });
    await cell(9 * 19 + 9).tap();
    assert.equal(await page.locator(".ink").count(), 1);
    await btn("Отменить").tap();
    const middle = await cell(9 * 19 + 9).boundingBox();
    const edge = await page.locator(".left").boundingBox();
    await page.mouse.move(middle.x + 12, middle.y + 12);
    await page.mouse.down();
    await page.mouse.move(edge.x + 4, middle.y + 12, { steps: 5 });
    await page.mouse.up();
    const boxes = await page
      .locator(".ink")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
    assert(boxes.length > 1 && boxes.every((x) => x > edge.x + edge.width));
    await btn("Отменить").tap();
    await page.mouse.move(edge.x + 32, middle.y);
    await page.mouse.down();
    await page.mouse.move(edge.x + 100, middle.y);
    await page.mouse.up();
    assert.equal(await page.locator(".ink").count(), 0);
    assert((await cell(9 * 19 + 9).boundingBox()).x > middle.x);
    assert(await fit());
    await btn("Всё поле").tap();
    await page.waitForTimeout(250);
    if (width === 375 && !process.env.SAFARI) {
      const cdp = await page.context().newCDPSession(page);
      const pinch = async (type, xs) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: xs.map((x, id) => ({ x, y: 330, id })),
        });
      await pinch("touchStart", [180, 220]);
      await pinch("touchMove", [130, 270]);
      await pinch("touchEnd", []);
      await page.waitForTimeout(300);
      assert((await cell(0).boundingBox()).width > last.width);
      assert.equal(await page.locator(".ink").count(), 0);
      await btn("Всё поле").tap();
      await page.waitForTimeout(300);
    }
    await btn("Крестик").tap();
    const r = await cell(0).boundingBox();
    await page.mouse.move(r.x + 4, r.y + 4);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 4.5, r.y + 4);
    await page.mouse.up();
    assert.equal(await page.locator(".cross").count(), 5);
    await btn("Отменить").tap();
    assert.equal(await page.locator(".cross").count(), 0);
    await btn("Повторить").tap();
    assert.equal(await page.locator(".cross").count(), 5);
    await page.reload();
    await btn("Страстный").tap();
    await page.waitForTimeout(800);
    assert.equal(await page.locator(".cross").count(), 5);
    await btn("Как играть").tap();
    await btn("Понятно").tap();
    if (width < height) {
      await page.setViewportSize({ width: height, height: width });
      await page.waitForTimeout(350);
      assert(await fit());
      assert.equal(await page.locator(".cross").count(), 5);
      const end = await cell(360).boundingBox();
      assert(end.y + end.height <= width + 1);
      for (const button of await page.locator(".game button:visible").all()) {
        const r = await button.boundingBox();
        assert(
          r.y >= 0 &&
            r.y + r.height <= width + 1 &&
            r.x >= 0 &&
            r.x + r.width <= height + 1,
        );
      }
      await page.screenshot({
        path: "test-results/landscape-" + height + ".png",
      });
      await btn("Увеличить").tap();
      assert((await cell(180).boundingBox()).width >= 31.9);
      await btn("Крестик").tap();
      await cell(180).tap();
      assert.equal(await page.locator(".cross").count(), 6);
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(350);
      assert(await fit());
      assert.equal(await page.locator(".cross").count(), 6);
      await btn("Отменить").tap();
      await btn("Всё поле").tap();
      await btn("Закрасить").tap();
      await page.waitForTimeout(250);
    }
    if (width === 390) {
      await btn("Подсказка").tap();
      await btn("Отменить").tap();
      // Sample the outgoing board as well as the settled victory screen.
      await page.evaluate(() => {
        const initial = document.querySelector(".game").getBoundingClientRect();
        window.layoutErrors = [];
        function sample() {
          const root = document.documentElement;
          const rect = document.querySelector(".game")?.getBoundingClientRect();
          if (
            root.scrollHeight > innerHeight + 1 ||
            root.scrollWidth > innerWidth + 1
          )
            window.layoutErrors.push("overflow during victory");
          if (
            rect &&
            (rect.top !== initial.top ||
              rect.left !== initial.left ||
              rect.width !== initial.width)
          )
            window.layoutErrors.push("board shifted during victory");
          if (!document.querySelector(".final")) requestAnimationFrame(sample);
        }
        sample();
      });
      async function solve(rows) {
        for (const [y, row] of rows.entries()) {
          for (const group of row.matchAll(/#+/g)) {
            const box = await cell(y * rows.length + group.index).boundingBox();
            const x = box.x + box.width / 2,
              h = box.y + box.height / 2;
            await page.mouse.move(x, h);
            await page.mouse.down();
            await page.mouse.move(x + (group[0].length - 1) * box.width, h);
            await page.mouse.up();
          }
        }
      }
      await solve(data);
      await page.waitForSelector(".final", { timeout: 3000 });
      const wishes = page.locator(".wishes span");
      async function checkBatch() {
        const batch = await wishes.evaluateAll((items) =>
          items.map((item) => {
            const style = getComputedStyle(item);
            return [item.textContent, Number(style.opacity)];
          }),
        );
        assert.equal(batch.length, 5);
        assert(batch.every(([, opacity]) => opacity > 0 && opacity < 1));
        return batch.map(([text]) => text);
      }
      await page.waitForTimeout(4800);
      const firstBatch = await checkBatch();
      await page.waitForTimeout(6000);
      assert.equal(new Set([...firstBatch, ...(await checkBatch())]).size, 10);
      assert.deepEqual(await page.evaluate(() => window.layoutErrors), []);
      await page.screenshot({ path: "test-results/final.png" });
      await btn("Открыть ещё раз").tap();
      await page.waitForSelector(".pixels");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await btn("Страстный").tap();
      await page.waitForSelector(".final.hot");
      await page.waitForTimeout(2000);
      await checkBatch();
      assert.equal(await page.locator(".pixels").count(), 0);
      await btn("К выбору").tap();
      await btn("Нежный").tap();
      await page.waitForSelector(".cell");
      assert.equal(await progress(), "0");
      await page.waitForTimeout(450);
      const cats = JSON.parse(readFileSync("src/cats.json", "utf8"));
      await solve(cats);
      await page.waitForSelector(".final.sweet", { timeout: 3000 });
      await page.waitForTimeout(4200);
      await checkBatch();
      await page.screenshot({ path: "test-results/sweet.png" });
    }
    assert.deepEqual(errors, []);
    console.log(width, "OK");
    await page.close();
  }
} finally {
  await b.close();
}
