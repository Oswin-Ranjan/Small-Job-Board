// Persistent saved-job storage. Only IDs are stored; jobs.json remains the source of truth.
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export class SavedJobsStore {
  #path;
  #pending = Promise.resolve();

  constructor(path = new URL("../saved.json", import.meta.url)) { this.#path = path; }

  async #readIds() {
    try {
      const ids = JSON.parse(await readFile(this.#path, "utf8"));
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
        throw new Error("Saved jobs file must contain an array of job IDs");
      }
      return [...new Set(ids)];
    } catch (err) {
      if (err.code === "ENOENT") return [];
      throw err;
    }
  }

  async #writeIds(ids) {
    const path = this.#path instanceof URL
      ? fileURLToPath(this.#path)
      : String(this.#path);
    await mkdir(dirname(path), { recursive: true });
    const temporaryPath = `${path}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(ids, null, 2)}\n`, "utf8");
    await rename(temporaryPath, path);
  }

  #mutate(operation) {
    const result = this.#pending.then(operation);
    this.#pending = result.catch(() => {});
    return result;
  }

  async list() { await this.#pending; return this.#readIds(); }

  add(id) {
    return this.#mutate(async () => {
      const ids = await this.#readIds();
      if (!ids.includes(id)) ids.push(id);
      await this.#writeIds(ids);
      return ids;
    });
  }

  remove(id) {
    return this.#mutate(async () => {
      const ids = (await this.#readIds()).filter((savedId) => savedId !== id);
      await this.#writeIds(ids);
      return ids;
    });
  }
}
