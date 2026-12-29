import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createApp } from "../server.js";
import { SavedJobsStore } from "../lib/saved.js";

async function withServer(run, savedPath = null) {
  const directory = savedPath ? null : await mkdtemp(join(tmpdir(), "job-board-test-"));
  const path = savedPath ?? join(directory, "saved.json");
  const server = createApp({ savedPath: path });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); }
  finally {
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

async function json(base, path, options) {
  const response = await fetch(`${base}${path}`, options);
  return { status: response.status, body: await response.json() };
}

const save = (jobId) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId }) });

test("saved jobs can be added, listed and removed", async () => {
  await withServer(async (base) => {
    const added = await json(base, "/api/saved", save("j1"));
    assert.equal(added.status, 200);
    assert.deepEqual(added.body.map((job) => job.id), ["j1"]);
    assert.deepEqual((await json(base, "/api/saved")).body.map((job) => job.id), ["j1"]);
    const removed = await json(base, "/api/saved/j1", { method: "DELETE" });
    assert.equal(removed.status, 200);
    assert.deepEqual(removed.body, []);
  });
});

test("saving the same job twice keeps only one copy", async () => {
  await withServer(async (base) => {
    await json(base, "/api/saved", save("j2"));
    const second = await json(base, "/api/saved", save("j2"));
    assert.deepEqual(second.body.map((job) => job.id), ["j2"]);
  });
});

test("unknown jobs and malformed requests return clear client errors", async () => {
  await withServer(async (base) => {
    const unknown = await json(base, "/api/saved", save("missing-job"));
    assert.equal(unknown.status, 404);
    assert.match(unknown.body.error, /missing-job/);
    const malformed = await json(base, "/api/saved", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    assert.equal(malformed.status, 400);
    assert.match(malformed.body.error, /jobId/);
  });
});

test("saved jobs persist across server restarts", async () => {
  const directory = await mkdtemp(join(tmpdir(), "job-board-persist-"));
  const savedPath = join(directory, "saved.json");
  try {
    await withServer((base) => json(base, "/api/saved", save("j3")), savedPath);
    await withServer(async (base) => {
      const saved = await json(base, "/api/saved");
      assert.deepEqual(saved.body.map((job) => job.id), ["j3"]);
    }, savedPath);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("saved jobs can be stored using a file URL", async () => {
  const directory = await mkdtemp(join(tmpdir(), "job-board-url-"));
  const savedPath = pathToFileURL(join(directory, "saved.json"));
  try {
    const store = new SavedJobsStore(savedPath);
    await store.add("j1");
    assert.deepEqual(await store.list(), ["j1"]);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
