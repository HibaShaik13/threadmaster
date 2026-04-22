import { Worker } from "node:worker_threads";

export type ThreadTaskResult = {
  name: string;
  workerThreadId: number;
  durationMs: number;
  result: string;
};

const workerSource = `
const { parentPort, workerData, threadId } = require('node:worker_threads');
const start = Date.now();
let checksum = 0;
for (let i = 0; i < workerData.iterations; i += 1) {
  checksum = (checksum + ((i * 31) % 997)) % 1000003;
}
parentPort.postMessage({
  name: workerData.name,
  workerThreadId: threadId,
  durationMs: Date.now() - start,
  result: workerData.result + ' checksum=' + checksum
});
`;

function runWorker(name: string, iterations: number, result: string): Promise<ThreadTaskResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerSource, {
      eval: true,
      workerData: { name, iterations, result },
    });

    worker.once("message", (message: ThreadTaskResult) => {
      resolve(message);
    });

    worker.once("error", reject);
  });
}

export async function runParallelThreadTasks() {
  const startedAtDate = new Date();
  const started = Date.now();
  const tasks = await Promise.all([
    runWorker("fetch-notes", 850000, "Prepared learning hub notes"),
    runWorker("run-analysis", 1100000, "Scanned thread code patterns"),
    runWorker("chat-context", 650000, "Built OS topic response context"),
  ]);

  return {
    mode: "node-worker-threads",
    startedAt: startedAtDate.toISOString(),
    totalDurationMs: Date.now() - started,
    tasks,
  };
}
