import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const tsSrc = readFileSync(path.join(root, "src/lib/ghl-booking-message.ts"), "utf8");
const js = ts
  .transpileModule(tsSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  .outputText.replace(/^export /gm, "");

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>ghl booking postMessage</title></head>
<body><pre id="out">pending</pre>
<script type="module">
${js}

const fbqCalls = [];
window.fbq = function () { fbqCalls.push([...arguments]); };
const capiRequests = [];

const ids = { n: 0 };
const handler = createGhlBookingMessageHandler({
  pixelAllowed: () => true,
  randomUUID: () => {
    ids.n += 1;
    return ids.n === 1
      ? "11111111-1111-4111-8111-111111111111"
      : "22222222-2222-4222-8222-222222222222";
  },
  fireBrowserEvents: ({ leadId, schedId }) => {
    window.fbq("track", "Lead", {}, { eventID: leadId });
    window.fbq("track", "Schedule", {}, { eventID: schedId });
  },
  sendCapi: (payload) => {
    capiRequests.push({ url: "/api/capi", method: "POST", body: payload });
  },
  expectedSource: () => window,
  eventSourceUrl: () => "https://book.falconridgedigital.com/?utm=fake",
  fbclid: () => undefined,
  storage: null,
});

window.addEventListener("message", handler);

function fire(origin, data) {
  window.dispatchEvent(new MessageEvent("message", { origin, data, source: window }));
}

fire("https://evil.example", ["msgsndr-booking-complete", { calendarId: "nope", fingerprint: "evil" }]);
fire("https://api.leadconnectorhq.com", ["iframeLoaded"]);
fire("https://api.leadconnectorhq.com", ["set-sticky-contacts", "_ud", '{"email":"nobody@example.com"}']);
fire("https://api.leadconnectorhq.com", ["msgsndr-booking-complete", { fingerprint: "fp-book-1", calendarId: "IHvkKfoTtRpNgLY5uejX" }]);
fire("https://api.leadconnectorhq.com", ["msgsndr-booking-complete", { fingerprint: "fp-book-1", calendarId: "IHvkKfoTtRpNgLY5uejX" }]);

document.getElementById("out").textContent = JSON.stringify({ fbqCalls, capiRequests }, null, 2);
</script>
</body></html>`;

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((_req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

function dumpDom(url) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "/usr/bin/google-chrome-stable",
      ["--headless=new", "--no-sandbox", "--disable-gpu", "--dump-dom", url],
      { encoding: "utf8" }
    );
    let out = "";
    let err = "";
    child.stdout.on("data", (c) => {
      out += c;
    });
    child.stderr.on("data", (c) => {
      err += c;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`chrome exited ${code}: ${err}`));
      else resolve(out);
    });
  });
}

const { server, url } = await startServer();
try {
  const dom = await dumpDom(url);
  const match = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
  assert.ok(match, "expected #out in dump-dom");
  const result = JSON.parse(match[1].replace(/&quot;/g, '"'));
  console.log("headless fbq calls and /api/capi body:\n" + JSON.stringify(result, null, 2));
  assert.deepEqual(result.fbqCalls, [
    ["track", "Lead", {}, { eventID: "11111111-1111-4111-8111-111111111111" }],
    ["track", "Schedule", {}, { eventID: "22222222-2222-4222-8222-222222222222" }],
  ]);
  assert.equal(result.capiRequests.length, 1);
  assert.deepEqual(result.capiRequests[0].body, {
    events: [
      { event_name: "Lead", event_id: "11111111-1111-4111-8111-111111111111" },
      { event_name: "Schedule", event_id: "22222222-2222-4222-8222-222222222222" },
    ],
    event_source_url: "https://book.falconridgedigital.com/",
    calendar_id: "IHvkKfoTtRpNgLY5uejX",
  });
  assert.equal("email" in result.capiRequests[0].body, false);
  assert.equal("phone" in result.capiRequests[0].body, false);
} finally {
  server.close();
}
