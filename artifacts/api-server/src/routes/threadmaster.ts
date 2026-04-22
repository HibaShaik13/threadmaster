import { Router, type IRouter } from "express";
import {
  AnalyzeCodeBody,
  AnalyzeCodeResponse,
  AskStudyBuddyBody,
  AskStudyBuddyResponse,
  GetThreadTasksResponse,
  ListCodeSamplesResponse,
  ListThreadTopicsResponse,
  RunCodeBody,
  RunCodeResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { codeSamples, threadTopics } from "../lib/threadmasterData";
import { runParallelThreadTasks } from "../lib/threadTasks";

const router: IRouter = Router();

const pistonLanguages = {
  python: ["python", "3.10.0"],
  cpp: ["c++", "10.2.0"],
  java: ["java", "15.0.2"],
} as const;

function fallbackExecution(language: "cpp" | "java" | "python", code: string) {
  const hasThread = /thread|pthread|Thread|Runnable|Executor|threading|ThreadPoolExecutor/.test(code);
  const hasJoin = /join\s*\(|\.join\s*\(/.test(code);
  const hasLock = /mutex|lock_guard|synchronized|Semaphore|Lock\s*\(|with lock|std::scoped_lock/.test(code);
  const output = [
    `Static ${language.toUpperCase()} execution preview`,
    hasThread ? "Thread creation pattern detected." : "No explicit thread creation detected.",
    hasJoin ? "Join/wait pattern detected." : "No join/wait detected; main flow may finish early.",
    hasLock ? "Synchronization primitive detected." : "No synchronization primitive detected."
  ].join("\n");
  return {
    output,
    errors: "External execution service was unavailable, so ThreadMaster returned a deterministic static execution preview.",
    executionTimeMs: 0,
    status: "fallback-preview",
    engine: "ThreadMaster static runner",
  };
}

async function executeWithPiston(language: "cpp" | "java" | "python", code: string, stdin = "") {
  const [runtimeLanguage, version] = pistonLanguages[language];
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetch("https://emkc.org/api/v2/piston/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: runtimeLanguage,
        version,
        files: [{ content: code }],
        stdin,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return fallbackExecution(language, code);
    }

    const data = await response.json() as {
      run?: { stdout?: string; stderr?: string; output?: string; code?: number; signal?: string };
      compile?: { stdout?: string; stderr?: string; output?: string; code?: number; signal?: string };
    };
    const compileErrors = [data.compile?.stderr, data.compile?.output].filter(Boolean).join("\n");
    const runErrors = [data.run?.stderr, data.run?.signal].filter(Boolean).join("\n");
    const output = data.run?.stdout || data.run?.output || data.compile?.stdout || "";
    const errors = [compileErrors, runErrors].filter(Boolean).join("\n");

    return {
      output,
      errors,
      executionTimeMs: Date.now() - started,
      status: errors ? "completed-with-errors" : "completed",
      engine: "Piston external compiler API",
    };
  } catch {
    return fallbackExecution(language, code);
  } finally {
    clearTimeout(timeout);
  }
}

function explainLine(line: string) {
  const trimmed = line.trim();
  if (!trimmed) return "Blank line used for readability.";
  if (/import|#include/.test(trimmed)) return "Imports a library needed by the program, often including thread or synchronization APIs.";
  if (/threading\.Thread|std::thread|new Thread|Thread\(/.test(trimmed)) return "Creates a new thread object or declares thread execution work.";
  if (/\.start\(|start\(\)/.test(trimmed)) return "Starts the thread so the scheduler can move it into the ready queue.";
  if (/join\s*\(/.test(trimmed)) return "Waits for a thread to finish, preventing the main flow from racing ahead.";
  if (/Lock|mutex|synchronized|Semaphore|lock_guard|scoped_lock|with lock/.test(trimmed)) return "Uses synchronization to coordinate access to shared state or limited resources.";
  if (/counter|shared|global/.test(trimmed)) return "Touches shared state; this is where race conditions often appear if unprotected.";
  if (/print|cout|System\.out/.test(trimmed)) return "Writes observable output so you can see execution order or final state.";
  if (/for|while/.test(trimmed)) return "Repeats work; loops inside multiple threads can magnify concurrency bugs.";
  return "Executes ordinary program logic in the current thread."
}

function analyzeThreadCode(language: "cpp" | "java" | "python", code: string) {
  const lines = code.split(/\r?\n/);
  const threadCreationLines: number[] = [];
  const errors = [] as Array<{ line: number; severity: "info" | "warning" | "error"; message: string; hint: string }>;

  lines.forEach((line, index) => {
    if (/threading\.Thread|std::thread|new Thread|ExecutorService|ThreadPoolExecutor/.test(line)) {
      threadCreationLines.push(index + 1);
    }
  });

  const hasThread = threadCreationLines.length > 0;
  const hasJoin = /join\s*\(/.test(code);
  const hasSharedWrite = /(counter|shared|balance|total)\s*(\+\+|\+=|=)/.test(code);
  const hasLock = /mutex|lock_guard|scoped_lock|synchronized|Semaphore|Lock\s*\(|with lock/.test(code);
  const inconsistentLockOrder = /lock_guard[\s\S]*\(a\)[\s\S]*lock_guard[\s\S]*\(b\)[\s\S]*lock_guard[\s\S]*\(b\)[\s\S]*lock_guard[\s\S]*\(a\)/.test(code);

  if (!hasThread) {
    errors.push({ line: 1, severity: "info", message: "No explicit thread creation found.", hint: "Add std::thread, Java Thread/ExecutorService, or Python threading.Thread to demonstrate concurrency." });
  }
  if (hasThread && !hasJoin) {
    errors.push({ line: threadCreationLines[0] ?? 1, severity: "warning", message: "Thread is created but no join/wait was detected.", hint: "Join worker threads when later logic depends on their completion." });
  }
  if (hasSharedWrite && !hasLock) {
    const line = lines.findIndex((item) => /(counter|shared|balance|total)\s*(\+\+|\+=|=)/.test(item)) + 1;
    errors.push({ line: Math.max(line, 1), severity: "error", message: "Shared mutable state is updated without visible synchronization.", hint: "Protect compound updates with a mutex, synchronized block, semaphore, lock, or atomic type." });
  }
  if (inconsistentLockOrder) {
    errors.push({ line: 1, severity: "error", message: "Potential deadlock from inconsistent lock acquisition order.", hint: "Acquire multiple locks in the same order everywhere or use a deadlock-safe combined lock." });
  }
  if (language === "python" && /time\.sleep/.test(code) && !hasJoin) {
    errors.push({ line: lines.findIndex((item) => item.includes("sleep")) + 1, severity: "warning", message: "sleep is being used as a synchronization substitute.", hint: "Use join, Event, Queue, Condition, or Lock instead of timing guesses." });
  }

  const explanation = lines.map((line, index) => ({
    line: index + 1,
    code: line,
    explanation: explainLine(line),
  }));

  const flow = [
    hasThread ? `Thread creation detected on line(s): ${threadCreationLines.join(", ")}.` : "Program appears single-threaded from the visible code.",
    hasJoin ? "Main/control thread waits for worker completion." : "No completion wait detected in the visible code.",
    hasLock ? "Synchronization exists, reducing race-condition risk." : "No synchronization found, so shared writes require review.",
    errors.some((issue) => issue.severity === "error") ? "Analyzer found high-priority concurrency issues." : "No high-priority concurrency issue was found by the heuristic analyzer."
  ];

  return {
    output: errors.length ? "Analysis completed with findings." : "Analysis completed. Code structure looks reasonable for the selected language.",
    errors,
    explanation,
    flow,
    threadCreationLines,
  };
}

function answerStudyQuestion(message: string, historySize: number) {
  const lower = message.toLowerCase();
  const inScope = /thread|process|deadlock|race|mutex|semaphore|lock|synchron|context|cpu|scheduler|scheduling|os|operating system|multithreading|concurrency|parallel|condition variable|monitor|atomic|critical section|starvation|livelock|producer|consumer|thread pool|preempt|priority|ready|running|waiting|blocked|join|daemon|kernel|user-level|user level|fork|parallelism/.test(lower);

  if (!inScope) {
    return [
      "I’m focused only on operating-system threading and concurrency topics.",
      "Try asking about threads vs processes, thread states, scheduling, context switching, mutexes, semaphores, condition variables, race conditions, deadlocks, starvation, thread pools, or producer-consumer problems."
    ].join("\n\n");
  }

  if (/condition variable|condition variables|condition_variable|wait\(|notify|signal|broadcast|spurious/.test(lower)) {
    return [
      "A condition variable lets a thread sleep until a specific condition becomes true. It is used with a mutex.",
      "The mutex protects the shared state, and the condition variable avoids wasteful spinning. A waiting thread releases the mutex while sleeping, then reacquires it before continuing.",
      "Typical pattern:",
      "1. Lock the mutex.",
      "2. Check the condition in a loop.",
      "3. Wait if the condition is false.",
      "4. Another thread changes the state and signals/notifies.",
      "5. The waiting thread wakes up, rechecks the condition, and proceeds.",
      "Use a loop because wakeups can be spurious or another thread may consume the condition first."
    ].join("\n");
  }
  if (/deadlock/.test(lower)) {
    return [
      "Deadlock is when threads wait forever because each one holds a resource another one needs.",
      "The four classic conditions are mutual exclusion, hold-and-wait, no preemption, and circular wait.",
      "Example: Thread A holds Lock 1 and waits for Lock 2, while Thread B holds Lock 2 and waits for Lock 1.",
      "Prevention strategies: acquire locks in a consistent global order, avoid nested locks when possible, use timeouts, release locks before blocking, or use safe multi-lock utilities."
    ].join("\n\n");
  }
  if (/race|race condition/.test(lower)) {
    return [
      "A race condition happens when the result depends on the timing of multiple threads.",
      "Example: counter += 1 looks like one operation, but it is usually read, modify, write. If two threads read the same old value, one increment can be lost.",
      "Fixes include mutexes, synchronized blocks, atomic variables, immutable data, or message passing. The goal is to make shared-state access predictable."
    ].join("\n\n");
  }
  if (/mutex/.test(lower) && /semaphore/.test(lower)) {
    return [
      "A mutex and a semaphore both coordinate threads, but they solve different problems.",
      "Mutex: one owner at a time, mainly used to protect a critical section or shared data.",
      "Semaphore: a counter of permits, used to allow up to N threads to access a limited resource.",
      "Use a mutex for shared variables. Use a semaphore for pools such as 3 printers, 10 database connections, or limited producer-consumer buffer slots."
    ].join("\n\n");
  }
  if (/mutex|critical section/.test(lower)) {
    return [
      "A mutex is a mutual-exclusion lock. It ensures only one thread enters a critical section at a time.",
      "A critical section is code that touches shared mutable state. Without a mutex or another synchronization method, two threads can interleave operations and corrupt the state.",
      "Keep critical sections short: lock, update the shared state, then unlock."
    ].join("\n\n");
  }
  if (/semaphore/.test(lower)) {
    return [
      "A semaphore is a synchronization primitive with a permit count.",
      "When a thread acquires the semaphore, the count decreases. When it releases, the count increases. If the count is zero, new acquirers wait.",
      "Binary semaphores can behave like locks, but counting semaphores are especially useful for bounded buffers and limiting access to a finite resource."
    ].join("\n\n");
  }
  if (/context switch|context switching/.test(lower)) {
    return [
      "Context switching is when the operating system stops one running thread and resumes another.",
      "The OS saves the outgoing thread’s CPU registers, program counter, stack pointer, and scheduling metadata, then restores the next thread’s saved state.",
      "It enables multitasking, but too many context switches hurt performance because the CPU spends time switching instead of executing useful work."
    ].join("\n\n");
  }
  if (/process.*thread|thread.*process|difference.*process|difference.*thread/.test(lower)) {
    return [
      "A process is a running program with its own isolated address space and resources.",
      "A thread is an execution path inside a process. Threads in the same process share heap memory, code, and open files, but each has its own stack and program counter.",
      "Processes are safer because memory is isolated. Threads are lighter and communicate faster, but they need synchronization because memory is shared."
    ].join("\n\n");
  }
  if (/thread lifecycle|lifecycle|ready|running|waiting|blocked|terminated|state/.test(lower)) {
    return [
      "A typical thread lifecycle is: New → Ready → Running → Waiting/Blocked → Ready → Terminated.",
      "New: the thread object exists. Ready: it can run but is waiting for CPU time. Running: it is executing on a CPU core. Waiting/Blocked: it is waiting for I/O, a lock, a condition, or a timer. Terminated: execution is finished.",
      "The scheduler repeatedly chooses from ready threads and may preempt a running thread to share CPU time fairly."
    ].join("\n\n");
  }
  if (/scheduler|scheduling|preempt|round robin|priority|cpu/.test(lower)) {
    return [
      "Thread scheduling is how the OS decides which ready thread runs on a CPU core.",
      "Schedulers balance responsiveness, fairness, priority, and throughput. Common ideas include time slices, priority queues, round-robin scheduling, and preemption.",
      "A preemptive scheduler can interrupt a running thread and move another ready thread onto the CPU."
    ].join("\n\n");
  }
  if (/starvation/.test(lower)) {
    return [
      "Starvation happens when a thread waits for a very long time because other threads keep getting the needed CPU time or resource first.",
      "It differs from deadlock: in deadlock, no thread in the cycle can proceed; in starvation, the system is still moving, but one thread is unfairly delayed.",
      "Fair locks, aging priorities, bounded waiting, and scheduler fairness help prevent starvation."
    ].join("\n\n");
  }
  if (/livelock/.test(lower)) {
    return [
      "Livelock happens when threads are active but still make no progress.",
      "Unlike deadlock, they are not blocked; they keep responding to each other in a way that prevents completion.",
      "Example: two polite threads repeatedly release a resource for each other, then both retry and collide again. Random backoff or stricter coordination can fix it."
    ].join("\n\n");
  }
  if (/producer|consumer|bounded buffer|buffer/.test(lower)) {
    return [
      "The producer-consumer problem models threads sharing a bounded buffer.",
      "Producers add items, consumers remove items. Synchronization must prevent producers from writing into a full buffer, consumers from reading an empty buffer, and both sides from corrupting buffer indexes.",
      "Common solution: one mutex protects the buffer, one semaphore tracks empty slots, and another semaphore tracks filled slots."
    ].join("\n\n");
  }
  if (/thread pool|executor/.test(lower)) {
    return [
      "A thread pool keeps a fixed set of worker threads alive and feeds them tasks from a queue.",
      "This avoids the overhead of creating a new thread for every job and gives control over concurrency limits.",
      "Thread pools are common in servers, background task systems, and parallel data processing."
    ].join("\n\n");
  }
  if (/atomic/.test(lower)) {
    return [
      "An atomic operation completes as one indivisible action from the perspective of other threads.",
      "Atomic counters and compare-and-swap operations can avoid locks for simple shared updates.",
      "They are powerful, but they do not automatically make a larger multi-step algorithm correct. For complex invariants, a lock or higher-level design is often clearer."
    ].join("\n\n");
  }
  if (/multithreading|concurrency|parallelism|parallel|thread/.test(lower)) {
    return [
      "Multithreading lets one program manage multiple execution paths concurrently.",
      "Concurrency means tasks overlap in time. Parallelism means tasks literally run at the same instant on multiple cores. A single-core CPU can be concurrent through scheduling; multi-core hardware can be both concurrent and parallel.",
      "Good threaded design starts with three questions: what work can run independently, what data is shared, and what synchronization rule keeps that shared data correct."
    ].join("\n\n");
  }

  return [
    `I’m keeping ${Math.min(historySize, 12)} prior message(s) as context for this Study Buddy session.`,
    "For this topic, focus on ownership, scheduling state, and synchronization: who owns the data, when can each thread run, and what rule prevents unsafe interleavings?"
  ].join("\n\n");
}

async function askStudyBuddyWithLlm(
  message: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
) {
  const safeHistory = history
    .filter((item) => item.role === "user" || item.role === "assistant")
    .slice(-10)
    .map((item) => ({
      role: item.role,
      content: item.content.slice(0, 2000),
    }));

  const completion = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [
      {
        role: "system",
        content: [
          "You are ThreadMaster Study Buddy, a precise and helpful tutor for operating systems, threads, concurrency, synchronization, scheduling, and thread-related programming.",
          "Answer only questions related to OS concepts, threads, processes, CPU scheduling, context switching, synchronization, locks, mutexes, semaphores, monitors, condition variables, race conditions, deadlocks, starvation, livelock, atomics, thread pools, producer-consumer problems, and thread code in C++, Java, or Python.",
          "If the user asks something outside that scope, politely refuse and redirect them to a threading or OS topic.",
          "Prefer clear explanations, small examples, and practical mental models. Be concise but complete. Do not invent compiler output or claim you executed code.",
          "Do not use emojis."
        ].join("\n"),
      },
      ...safeHistory,
      {
        role: "user",
        content: message.slice(0, 4000),
      },
    ],
  });

  return completion.choices[0]?.message?.content?.trim() || answerStudyQuestion(message, history.length);
}

router.get("/threadmaster/topics", (_req, res): void => {
  res.json(ListThreadTopicsResponse.parse(threadTopics));
});

router.get("/threadmaster/samples", (_req, res): void => {
  res.json(ListCodeSamplesResponse.parse(codeSamples));
});

router.post("/threadmaster/compiler/run", async (req, res): Promise<void> => {
  const parsed = RunCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = await executeWithPiston(parsed.data.language, parsed.data.code, parsed.data.stdin ?? "");
  res.json(RunCodeResponse.parse(result));
});

router.post("/threadmaster/analyzer/analyze", (req, res): void => {
  const parsed = AnalyzeCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = analyzeThreadCode(parsed.data.language, parsed.data.code);
  res.json(AnalyzeCodeResponse.parse(result));
});

router.post("/threadmaster/chat", async (req, res): Promise<void> => {
  const parsed = AskStudyBuddyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const history = parsed.data.history ?? [];
  let answer: string;

  try {
    answer = await askStudyBuddyWithLlm(parsed.data.message, history);
  } catch (err) {
    req.log.warn({ err }, "LLM study buddy failed; using deterministic fallback");
    answer = answerStudyQuestion(parsed.data.message, history.length);
  }

  const result = {
    answer,
    suggestions: ["What is multithreading?", "Explain deadlock", "How do mutexes prevent races?"],
    memorySize: Math.min(history.length + 1, 12),
  };
  res.json(AskStudyBuddyResponse.parse(result));
});

router.get("/threadmaster/thread-tasks", async (_req, res): Promise<void> => {
  const telemetry = await runParallelThreadTasks();
  res.json(GetThreadTasksResponse.parse(telemetry));
});

export default router;
