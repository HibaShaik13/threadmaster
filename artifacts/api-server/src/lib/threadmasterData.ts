export const threadTopics = [
  {
    id: "what-is-thread",
    level: "Beginner",
    title: "What is a thread?",
    summary: "A thread is the smallest schedulable unit of execution inside a process.",
    explanation:
      "A process owns memory, files, and other resources. A thread is a path of execution that runs inside that process and shares the process memory with sibling threads. Threads make a program feel like it can do several things at once: one thread can handle user input, another can download data, and another can process results. Because threads share memory, communication is fast, but mistakes such as unsynchronized writes can corrupt data.",
    diagram: "Process memory contains multiple execution lanes that share heap and globals while keeping separate stacks.",
    examples: [
      { language: "cpp", code: "#include <thread>\n#include <iostream>\nvoid work(){ std::cout << \"worker\\n\"; }\nint main(){ std::thread t(work); t.join(); }" },
      { language: "java", code: "class Main { public static void main(String[] args) throws Exception { Thread t = new Thread(() -> System.out.println(\"worker\")); t.start(); t.join(); } }" },
      { language: "python", code: "import threading\ndef work(): print('worker')\nt = threading.Thread(target=work)\nt.start(); t.join()" }
    ]
  },
  {
    id: "process-vs-thread",
    level: "Beginner",
    title: "Process vs Thread",
    summary: "Processes isolate resources; threads share resources inside one process.",
    explanation:
      "A process is like a running application with its own address space. Two processes generally cannot directly modify each other's memory. A thread is lighter: several threads inside one process share code, heap, and open files, but each has its own stack and program counter. Creating and switching threads is usually cheaper than creating and switching processes, but thread bugs can be more dangerous because memory is shared.",
    diagram: "Two separate process boxes each own memory; inside one box, several thread arrows share the same heap.",
    examples: [
      { language: "cpp", code: "// Threads share globals; processes do not share address space by default.\nint shared = 0;" },
      { language: "java", code: "// Java threads in the same JVM share heap objects.\nObject shared = new Object();" },
      { language: "python", code: "# threading shares memory; multiprocessing uses separate processes.\nimport threading, multiprocessing" }
    ]
  },
  {
    id: "multithreading",
    level: "Beginner",
    title: "Multithreading",
    summary: "Multithreading lets a program manage multiple execution paths concurrently.",
    explanation:
      "Multithreading improves responsiveness and throughput when work can overlap. It is especially useful for I/O-bound tasks, server request handling, background jobs, and parallel CPU work where runtime and hardware support real parallelism. Good multithreaded programs split work clearly, minimize shared mutable state, and coordinate access to shared data.",
    diagram: "A task queue feeds several worker threads that complete jobs independently and report results.",
    examples: [
      { language: "cpp", code: "std::thread a(taskA); std::thread b(taskB); a.join(); b.join();" },
      { language: "java", code: "ExecutorService pool = Executors.newFixedThreadPool(4);" },
      { language: "python", code: "from concurrent.futures import ThreadPoolExecutor\nwith ThreadPoolExecutor(max_workers=4) as ex: ex.map(print, range(4))" }
    ]
  },
  {
    id: "lifecycle",
    level: "Intermediate",
    title: "Thread lifecycle",
    summary: "Threads move through new, ready, running, waiting, and terminated states.",
    explanation:
      "A thread starts as new when it is created. When scheduled, it becomes ready and waits for CPU time. The scheduler chooses a ready thread and it becomes running. If it needs I/O, a lock, or a timer, it enters waiting or blocked state. When work finishes or an error stops it, the thread terminates. Understanding this lifecycle helps explain why a thread may exist but not currently execute.",
    diagram: "New flows to Ready, Ready to Running, Running to Waiting or Terminated, Waiting back to Ready.",
    examples: [
      { language: "cpp", code: "std::thread t(work); // new -> ready\nt.join(); // caller waits until terminated" },
      { language: "java", code: "Thread.State state = t.getState();" },
      { language: "python", code: "t.start(); print(t.is_alive()); t.join()" }
    ]
  },
  {
    id: "context-switching",
    level: "Intermediate",
    title: "Context switching",
    summary: "A context switch saves one thread's CPU state and restores another's.",
    explanation:
      "When the CPU changes from running one thread to another, the operating system saves registers, program counter, stack pointer, and scheduler metadata for the outgoing thread. It then restores the next thread's state. This enables time-sharing but has overhead. Excessive context switching can make a program slower because the CPU spends time switching instead of doing useful work.",
    diagram: "CPU core saves Thread A state to a control block, loads Thread B state, then continues execution.",
    examples: [
      { language: "cpp", code: "std::this_thread::yield(); // hints scheduler to switch" },
      { language: "java", code: "Thread.yield();" },
      { language: "python", code: "import time\ntime.sleep(0)  # gives scheduler a chance" }
    ]
  },
  {
    id: "synchronization",
    level: "Intermediate",
    title: "Synchronization",
    summary: "Synchronization coordinates threads so shared data remains correct.",
    explanation:
      "When two threads access shared mutable data, their operations can interleave. Synchronization creates ordering and mutual exclusion. Locks, monitors, semaphores, conditions, atomic operations, and message queues are common tools. Correct synchronization protects invariants: the shared state should always make sense before and after each critical section.",
    diagram: "Multiple threads approach a critical section gate; only the lock holder enters.",
    examples: [
      { language: "cpp", code: "std::mutex m;\nstd::lock_guard<std::mutex> lock(m);\nshared++;" },
      { language: "java", code: "synchronized(lock) { shared++; }" },
      { language: "python", code: "lock = threading.Lock()\nwith lock:\n    shared += 1" }
    ]
  },
  {
    id: "race-condition",
    level: "Intermediate",
    title: "Race condition",
    summary: "A race condition occurs when timing changes a program's result.",
    explanation:
      "A race happens when multiple threads read and write shared data without enough coordination. For example, incrementing a counter looks simple, but it is often read, add, write. Two threads can both read the old value, both add one, and both write the same result, losing an update. Races are difficult because they may only appear under certain timing, CPU load, or deployment conditions.",
    diagram: "Thread A and Thread B read counter=5, both compute 6, both write 6 instead of 7.",
    examples: [
      { language: "cpp", code: "// Incorrect without lock or atomic\nshared_counter++;" },
      { language: "java", code: "// Use AtomicInteger or synchronized for shared increments.\ncount++;" },
      { language: "python", code: "# Protect compound shared updates with Lock.\ncounter += 1" }
    ]
  },
  {
    id: "deadlock",
    level: "Advanced",
    title: "Deadlock",
    summary: "Deadlock occurs when threads wait forever for resources held by each other.",
    explanation:
      "A classic deadlock needs mutual exclusion, hold-and-wait, no preemption, and circular wait. If Thread A holds Lock 1 and waits for Lock 2 while Thread B holds Lock 2 and waits for Lock 1, neither can proceed. Prevent deadlocks with consistent lock ordering, timeouts, avoiding nested locks, or higher-level concurrency structures.",
    diagram: "Thread A holds Mutex A and points to Mutex B; Thread B holds Mutex B and points to Mutex A, forming a cycle.",
    examples: [
      { language: "cpp", code: "std::scoped_lock lock(a, b); // locks multiple mutexes safely" },
      { language: "java", code: "// Always acquire locks in the same global order." },
      { language: "python", code: "# Prefer one lock order everywhere to avoid cycles." }
    ]
  },
  {
    id: "mutex-semaphore",
    level: "Advanced",
    title: "Mutex and semaphore",
    summary: "A mutex allows one owner; a semaphore controls access to N permits.",
    explanation:
      "A mutex is used for mutual exclusion around a critical section. Usually exactly one thread owns it and must release it. A semaphore stores a permit count. Threads acquire permits before using a limited resource and release them afterward. Use a mutex for protecting shared state and a semaphore for controlling access to a pool such as database connections or download slots.",
    diagram: "Mutex gate has one key; semaphore gate has three tokens for three concurrent entrants.",
    examples: [
      { language: "cpp", code: "std::counting_semaphore<3> sem(3);" },
      { language: "java", code: "Semaphore sem = new Semaphore(3); sem.acquire(); sem.release();" },
      { language: "python", code: "sem = threading.Semaphore(3)\nwith sem:\n    use_resource()" }
    ]
  },
  {
    id: "real-world",
    level: "Advanced",
    title: "Real-world examples",
    summary: "Threads power responsive apps, web servers, games, data pipelines, and OS kernels.",
    explanation:
      "In desktop apps, a UI thread stays responsive while worker threads load files. In web servers, thread pools can handle many requests. In games, rendering, physics, audio, and asset loading may run concurrently. In operating systems, kernel threads handle interrupts, scheduling, and background maintenance. The same rule applies everywhere: split independent work, define ownership, and synchronize shared state carefully.",
    diagram: "A web server dispatches incoming requests to a worker pool while the main loop keeps accepting connections.",
    examples: [
      { language: "cpp", code: "// Game engine: render thread + asset loading worker." },
      { language: "java", code: "// Server: ExecutorService handles request jobs." },
      { language: "python", code: "# App: background thread keeps UI from freezing." }
    ]
  }
] as const;

export const codeSamples = [
  {
    id: "python-correct-lock",
    title: "Python safe counter with Lock",
    language: "python",
    kind: "correct",
    code: "import threading\n\ncounter = 0\nlock = threading.Lock()\n\ndef worker():\n    global counter\n    for _ in range(1000):\n        with lock:\n            counter += 1\n\nthreads = [threading.Thread(target=worker) for _ in range(4)]\nfor t in threads: t.start()\nfor t in threads: t.join()\nprint(counter)",
    lesson: "The lock protects the shared counter so increments do not overwrite each other."
  },
  {
    id: "python-race",
    title: "Python race-prone counter",
    language: "python",
    kind: "incorrect",
    code: "import threading\n\ncounter = 0\n\ndef worker():\n    global counter\n    for _ in range(1000):\n        counter += 1\n\nthreads = [threading.Thread(target=worker) for _ in range(4)]\nfor t in threads: t.start()\nprint(counter)",
    lesson: "The code updates shared state without a lock and prints before joining all threads."
  },
  {
    id: "cpp-deadlock-risk",
    title: "C++ inconsistent lock order",
    language: "cpp",
    kind: "incorrect",
    code: "std::mutex a, b;\nvoid f1(){ std::lock_guard<std::mutex> l1(a); std::lock_guard<std::mutex> l2(b); }\nvoid f2(){ std::lock_guard<std::mutex> l1(b); std::lock_guard<std::mutex> l2(a); }",
    lesson: "Different lock order can create circular wait and deadlock."
  },
  {
    id: "java-join",
    title: "Java thread start and join",
    language: "java",
    kind: "correct",
    code: "class Main {\n  public static void main(String[] args) throws Exception {\n    Thread t = new Thread(() -> System.out.println(\"work\"));\n    t.start();\n    t.join();\n  }\n}",
    lesson: "start begins the new thread; join waits for it to finish before main exits."
  }
] as const;
