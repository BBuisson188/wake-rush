import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { readFileSync } from "node:fs";
const { id } = JSON.parse(readFileSync("dist/build.json", "utf8"));
test(
  "drive with two thumbs, pause, reopen offline and repair a missing asset",
  // Allow software WebGL time to render all five courses. Individual waits stay bounded.
  { timeout: 360000 },
  async (t) => {
    const server = await preview({
      preview: { host: "127.0.0.1", port: 4173, strictPort: true },
    });
    t.after(() => server.close());
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    t.after(() => browser.close());
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
    });
    const errors = [];
    const bad = [];
    context.on("response", (r) => {
      if (r.status() >= 400) bad.push(r.url());
    });
    context.on("page", (p) => {
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push([m.text(), m.location().url]);
      });
    });
    const base = "http://127.0.0.1:4173/wake-rush/";
    context.on("request", (r) => {
      if (!r.url().startsWith(base) && !r.url().startsWith("data:"))
        errors.push(r.url());
    });
    async function open() {
      const p = await context.newPage();
      const response = await p.goto(base);
      assert.equal(response.status(), 200);
      assert.ok((await p.textContent("#version")).includes(id));
      await p.waitForSelector("#offline.ready");
      assert.equal(await p.isEnabled("#play"), true);
      return p;
    }
    const page = await open();
    await page.tap("#update");
    await page.getByText("Up to date", { exact: true }).waitFor();
    await page.tap("#lanier");
    await page.tap("#quick");
    assert.match(await page.textContent("#panel"), /3 laps/);
    await page.tap("#close");
    await page.tap("#play");
    const cdp = await context.newCDPSession(page);
    const left = { id: 1, x: 130, y: 650 },
      right = { id: 2, x: 950, y: 660 };
    const touch = (type, ...touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", left);
    await touch("touchStart", left, right);
    assert.equal(await page.textContent("output"), "0%");
    left.x += 110;
    right.y -= 158;
    await touch("touchMove", left, right);
    const rotation = () =>
      parseFloat(document.querySelector("#wheel").style.transform.slice(7));
    await page.waitForFunction(
      () =>
        parseFloat(document.querySelector("#wheel").style.transform.slice(7)) >
        20,
    );
    assert.ok(parseInt(await page.textContent("output")) > 94);
    await touch("touchEnd");
    await page.waitForFunction(
      () =>
        parseFloat(document.querySelector("#wheel").style.transform.slice(7)) <
        1,
    );
    assert.ok(Math.abs(await page.evaluate(rotation)) < 1);
    assert.ok(parseInt(await page.textContent("output")) > 94);
    await page.waitForFunction(
      () => Number(document.querySelector("strong").textContent) > 4,
    );
    await page.tap("#boost");
    await page.waitForSelector("#boost:disabled");
    await page.tap("#cam");
    await page.tap("#pauseBtn");
    const speed = await page.textContent("strong");
    await page.waitForTimeout(400);
    assert.equal(await page.textContent("strong"), speed);
    await page.tap("#close");
    await page.tap("#pauseBtn");
    await page.getByText("Controls", { exact: true }).tap();
    await page.getByText(/Swap controls/).tap();
    await page.tap("#close");
    await page.tap("#pauseBtn");
    await page.getByText("Main menu", { exact: true }).tap();
    await page.tap("#next");
    assert.equal(await page.textContent("#model"), "Racing Catamaran");
    await page.tap("#next");
    await page.tap('[aria-label="Sunflower"]');
    assert.match(await page.textContent("#spec"), /#41/);
    await page.tap("#cabo");
    assert.match(await page.textContent("#location"), /Pacific swells/);
    // Seed an offline queue and a different board's last known standings.
    const candidate = await page.evaluate(() => {
      const score = {
        id: crypto.randomUUID(),
        place: 2,
        ms: 214532,
        boat: "sprint",
      };
      localStorage.setItem(
        "wr.scores.v1",
        JSON.stringify([{ key: "cabo/normal", score }]),
      );
      localStorage.setItem(
        "wr.board.campaign/hard",
        JSON.stringify([
          {
            id: crypto.randomUUID(),
            points: 40,
            ms: 1340000,
            boat: "deep-v",
            wins: 3,
            runnerUp: 1,
          },
        ]),
      );
      return score;
    });
    await page.close();
    await context.setOffline(true);
    const cold = await open();
    assert.match(
      await cold.evaluate(() => localStorage.getItem("wr.v1")),
      /"far":true/,
    );
    assert.equal(await cold.getAttribute("#cabo", "aria-pressed"), "true");
    await cold.tap("#leaders");
    await cold.selectOption("#board", "campaign");
    await cold.selectOption("#skill", "2");
    assert.match(await cold.textContent("#connection"), /Offline.*Saved/);
    assert.match(await cold.textContent("#times"), /22:20.000/);
    assert.match(await cold.textContent("#queue"), /1 pending/);
    await cold.tap("#exitBoard");
    await cold.tap("#update");
    assert.equal(await cold.textContent("#update"), "Connect to update");
    await cold.click("#play");
    assert.match(await cold.textContent("#spec"), /#41/);
    assert.ok((await cold.locator("#lever").boundingBox()).x < 140);
    assert.ok((await cold.locator("#helm").boundingBox()).x > 500);
    const session = await context.newCDPSession(cold);
    const swapTouch = (type, ...touchPoints) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints });
    const wheel = { id: 1, x: 860, y: 635 },
      throttle = { id: 2, x: 68, y: 652 };
    await swapTouch("touchStart", wheel);
    await swapTouch("touchStart", wheel, throttle);
    wheel.x -= 110;
    throttle.y -= 155;
    await swapTouch("touchMove", wheel, throttle);
    await cold.waitForFunction(
      () =>
        parseFloat(document.querySelector("#wheel").style.transform.slice(7)) <
        -20,
    );
    await swapTouch("touchEnd");
    assert.ok(parseInt(await cold.textContent("output")) > 90);
    await cold.keyboard.down("w");
    await cold.waitForFunction(
      () => Number(document.querySelector("strong").textContent) > 2,
    );
    await cold.keyboard.up("w");
    await cold.keyboard.press("Escape");
    await cold.getByText("Main menu", { exact: true }).click();
    await cold.waitForSelector("#offline.ready");
    await cold.tap("#quick");
    await cold.getByText("Start race", { exact: true }).tap();
    await cold.waitForSelector("#rank");
    assert.equal(await cold.textContent("#lap"), "Lap 1/2");
    assert.equal(await cold.textContent("#rank"), "6/6");
    assert.ok(await cold.isDisabled("#boost"));
    await cold.keyboard.down("w");
    await cold.waitForFunction(
      () => Number(document.querySelector("#speed strong").textContent) > 1,
      null,
      { timeout: 90000 },
    );
    await cold.keyboard.up("w");
    await cold.waitForSelector("#preview");
    assert.match(await cold.textContent("#gate"), /Start/);
    assert.equal(await cold.textContent("#preview"), "Gate 2");
    await cold.tap("#boost");
    await cold.waitForSelector("#boost:disabled");
    await cold.tap("#pauseBtn");
    await cold.getByText("Main menu", { exact: true }).tap();
    await cold.waitForSelector("#offline.ready");
    await cold.tap("#bahamas");
    await cold.tap("#quick");
    assert.match(await cold.textContent("#panel"), /hairpin/);
    await cold.getByText("Start race", { exact: true }).tap();
    await cold.getByText("Lap 1/3", { exact: true }).waitFor();
    await cold.waitForFunction(
      () =>
        !document.querySelector("#preview").hidden &&
        Number(document.querySelector("#preview").style.opacity) > 0.5,
      null,
      { timeout: 90000 },
    );
    const rect = await cold.locator("#gate").boundingBox();
    const previewBox = await cold.locator("#preview").boundingBox();
    assert.ok(previewBox.y + previewBox.height < rect.y);
    await cold.keyboard.down("b");
    await cold.waitForSelector("#preview", { state: "hidden" });
    assert.ok(await cold.isHidden("#gate"));
    await cold.keyboard.up("b");
    await cold.waitForSelector("#gate");
    await cold.tap("#pauseBtn");
    await cold.getByText("Main menu", { exact: true }).tap();
    await cold.waitForSelector("#offline.ready");
    for (const [course, setup, zone, progress] of [
      ["cape", /One buoy per turn/, "St. Joseph Bay", "Lap 1/3"],
      ["canyon", /Point to point/, "Upstream", "0%"],
    ]) {
      await cold.tap("#" + course);
      await cold.tap("#quick");
      assert.match(await cold.textContent("#panel"), setup);
      if (course === "canyon")
        assert.doesNotMatch(await cold.textContent("#panel"), /lap/i);
      await cold.getByText("Start race", { exact: true }).tap();
      await cold.getByText(zone, { exact: true }).waitFor();
      assert.equal(await cold.textContent("#lap"), progress);
      if (course === "cape") {
        await cold.waitForSelector('#gate[data-pass="left"]', {
          timeout: 90000,
        });
        await cold.waitForSelector('#preview[data-pass="right"]');
        assert.match(await cold.textContent("#gate"), /Pass left.*Start/s);
        assert.equal(await cold.textContent("#preview"), "Mark 3");
        assert.match(
          await cold.getAttribute("#preview", "aria-label"),
          /Pass right.*Mark 3/s,
        );
        await cold.waitForFunction(
          () => Number(document.querySelector("#preview").style.opacity) > 0.25,
        );
        const current = await cold.locator("#gate").boundingBox();
        const next = await cold.locator("#preview").boundingBox();
        const controls = await cold.locator("#actions").boundingBox();
        // At the start the red light is to starboard, below the camera controls.
        assert.ok(current.x > 700 && current.y > controls.y + controls.height);
        assert.ok(current.y + current.height < 768 * 0.18);
        assert.ok(next.y + next.height + 6 < current.y);
        assert.ok(
          next.width * next.height < current.width * current.height * 0.5,
        );
        assert.ok(
          await cold
            .locator("#preview")
            .evaluate((el) => Number(el.style.opacity) < 0.58),
        );
        assert.ok(await cold.isHidden("#port"));
        assert.ok(await cold.isHidden("#guide"));
      }
      await cold.tap("#pauseBtn");
      await cold.getByText("Main menu", { exact: true }).tap();
      await cold.waitForSelector("#offline.ready");
    }
    const removed = await cold.evaluate(async () => {
      const cache = await caches.open(
        (await caches.keys()).find((k) => k.startsWith("wake-rush-v1-")),
      );
      return await cache.delete(new URL("./small.png", location.href));
    });
    await cold.click("#offline");
    assert.ok(removed);
    await cold.getByText("Retry download", { exact: true }).waitFor();
    // Replace the network boundary before supplying a test code. No real writes.
    await cold.evaluate(() => {
      window.sent = [];
      const native = window.fetch;
      window.fetch = async (url, init) => {
        if (
          typeof url !== "string" ||
          !url.startsWith(
            "https://wake-rush-leaderboard.beau-atl.workers.dev/v1/",
          )
        ) {
          if (init?.method === "POST") throw Error("Unexpected write");
          return native(url, init);
        }
        const score = init.body ? JSON.parse(init.body) : null;
        window.sent.push([url, score]);
        return Response.json(
          score ? { rank: 1, entries: [score] } : { entries: [] },
        );
      };
    });
    await cold.tap("#leaders");
    await cold.fill("#privateCode", "fixture");
    await cold.tap("#codeForm button");
    assert.deepEqual(await cold.evaluate(() => window.sent), []);
    await cold.tap("#exitBoard");
    await context.setOffline(false);
    await cold.waitForFunction(
      () => localStorage.getItem("wr.scores.v1") === "[]",
    );
    const endpoint =
      "https://wake-rush-leaderboard.beau-atl.workers.dev/v1/cabo/normal";
    assert.deepEqual(await cold.evaluate(() => window.sent), [
      [endpoint, null],
      [endpoint, candidate],
    ]);
    await context.setOffline(true);
    await cold.tap("#leaders");
    await cold.selectOption("#board", "cabo");
    assert.match(await cold.textContent("#times"), /3:34.532/);
    await cold.tap("#forget");
    await cold.tap("#exitBoard");
    await context.setOffline(false);
    await cold.click("#offline");
    await cold.waitForSelector("#offline.ready");
    assert.deepEqual(bad, []);
    assert.deepEqual(errors, []);
  },
);

test(
  "phone keeps Resume in view through scrolling and repeated taps",
  { timeout: 120000 },
  async (t) => {
    const server = await preview({
      preview: { host: "127.0.0.1", port: 4174, strictPort: true },
    });
    t.after(() => server.close());
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    });
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 667, height: 320 },
      isMobile: true,
      hasTouch: true,
    });
    await page.goto("http://127.0.0.1:4174/wake-rush/");
    await page.tap("#quick");
    await page.getByText("Start race", { exact: true }).tap();
    await page.waitForFunction(
      () => document.querySelector("#time").textContent.match(/[1-9]/),
      null,
      { timeout: 60000 },
    );
    await page.tap("#pauseBtn");
    assert.ok(
      await page.getByText("Return to course", { exact: true }).isVisible(),
    );
    const time = await page.textContent("#time");
    assert.ok(
      await page
        .locator("#panelContent")
        .evaluate((e) => e.scrollHeight <= e.clientHeight),
    );
    await page.getByText("Controls", { exact: true }).tap();
    const resume = await page.locator("#close").boundingBox();
    assert.ok(
      resume.y > 0 && resume.y + resume.height < 320 && resume.height >= 44,
    );
    assert.ok(
      await page.locator("#panelContent").evaluate((e) => {
        e.scrollTop = e.scrollHeight;
        return e.scrollTop > 0;
      }),
    );
    assert.deepEqual(await page.locator("#close").boundingBox(), resume);
    assert.equal(await page.textContent("#time"), time);
    await page.touchscreen.tap(resume.x + 30, resume.y + 20);
    await page.waitForSelector("#panel", { state: "hidden" });
    await page.waitForFunction(
      (before) => document.querySelector("#time").textContent !== before,
      time,
    );
    // Verify double-tap suppression without suppressing normal taps or scrolling.
    const cancelled = await page.evaluate(() => {
      const hud = document.querySelector("#hud");
      function tap(target) {
        const point = new Touch({
          identifier: 1,
          target,
          clientX: 318,
          clientY: 162,
        });
        const e = new TouchEvent("touchend", {
          bubbles: true,
          cancelable: true,
          changedTouches: [point],
        });
        target.dispatchEvent(e);
        return e.defaultPrevented;
      }
      return [
        tap(hud),
        tap(hud),
        tap(document.querySelector("#cam")),
        tap(document.querySelector("#cam")),
      ];
    });
    assert.deepEqual(cancelled, [false, true, false, false]);
    await page.touchscreen.tap(318, 162);
    await page.touchscreen.tap(318, 162);
    assert.equal(await page.evaluate(() => visualViewport.scale), 1);
    await page.tap("#pauseBtn");
    await page.tap("#close");
    assert.ok(await page.isHidden("#panel"));
  },
);
