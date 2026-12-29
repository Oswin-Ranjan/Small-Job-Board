const list = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const search = document.getElementById("search");
const status = document.getElementById("status");

function jobText(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function showSaved() {
  const jobs = await request("/api/saved");
  savedList.replaceChildren();
  if (jobs.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No saved jobs yet. Save a job to see it here.";
    savedList.append(empty);
    return;
  }
  for (const job of jobs) {
    const li = document.createElement("li");
    const details = document.createElement("span");
    details.textContent = jobText(job);
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", async () => {
      try {
        await request(`/api/saved/${encodeURIComponent(job.id)}`, { method: "DELETE" });
        await showSaved();
        await show(search.value);
        status.textContent = "Job removed from saved jobs.";
      } catch (error) { status.textContent = error.message; }
    });
    li.append(details, remove);
    savedList.append(li);
  }
}

async function show(query = "") {
  const [jobs, saved] = await Promise.all([
    request(`/api/jobs?q=${encodeURIComponent(query)}`), request("/api/saved")
  ]);
  const savedIds = new Set(saved.map((job) => job.id));
  list.replaceChildren();
  for (const job of jobs) {
    const li = document.createElement("li");
    const details = document.createElement("span");
    details.textContent = jobText(job);
    const save = document.createElement("button");
    save.textContent = savedIds.has(job.id) ? "Saved" : "Save";
    save.disabled = savedIds.has(job.id);
    save.addEventListener("click", async () => {
      try {
        await request("/api/saved", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ jobId: job.id })
        });
        await showSaved();
        await show(search.value);
        status.textContent = "Job saved.";
      } catch (error) { status.textContent = error.message; }
    });
    li.append(details, save);
    list.append(li);
  }
}

search.addEventListener("input", () => show(search.value).catch((error) => { status.textContent = error.message; }));
Promise.all([show(), showSaved()]).catch((error) => { status.textContent = error.message; });
