import { useState } from "react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Terminal, Play, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { useRunCode } from "@workspace/api-client-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { RunCodeRequestLanguage } from "@workspace/api-client-react/src/generated/api.schemas";

const DEFAULT_CODE = {
  cpp: `#include <iostream>
#include <thread>

void worker() {
    std::cout << "Thread running\\n";
}

int main() {
    std::thread t(worker);
    t.join();
    return 0;
}`,
  java: `class Main {
    public static void main(String[] args) {
        Thread t = new Thread(() -> {
            System.out.println("Thread running");
        });
        t.start();
        try {
            t.join();
        } catch (InterruptedException e) {}
    }
}`,
  python: `import threading

def worker():
    print("Thread running")

t = threading.Thread(target=worker)
t.start()
t.join()
`
};

export default function Compiler() {
  const [lang, setLang] = useState<RunCodeRequestLanguage>("cpp");
  const [code, setCode] = useState(DEFAULT_CODE.cpp);
  
  const runCodeMutation = useRunCode();

  const handleRun = () => {
    runCodeMutation.mutate({ data: { language: lang, code } });
  };

  const handleLangChange = (val: string) => {
    const l = val as RunCodeRequestLanguage;
    setLang(l);
    setCode(DEFAULT_CODE[l]);
  };

  return (
    <Layout>
      <div className="h-full flex flex-col space-y-4 max-w-6xl mx-auto">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
              <Terminal className="h-8 w-8 text-primary" />
              Compiler
            </h1>
            <p className="text-muted-foreground mt-2">
              Write and execute multi-threaded code in a sandboxed environment.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Select value={lang} onValueChange={handleLangChange}>
              <SelectTrigger className="w-32 font-mono">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cpp">C++</SelectItem>
                <SelectItem value="java">Java</SelectItem>
                <SelectItem value="python">Python</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              onClick={handleRun} 
              disabled={runCodeMutation.isPending}
              className="gap-2 min-w-[100px]"
            >
              {runCodeMutation.isPending ? (
                <div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Run
            </Button>
          </div>
        </div>

        <div className="flex-1 grid grid-rows-3 gap-4 min-h-[500px]">
          <Card className="row-span-2 overflow-hidden flex flex-col border-border rounded-xl">
            <div className="bg-muted px-4 py-2 border-b border-border flex items-center font-mono text-xs text-muted-foreground">
              main.{lang === 'python' ? 'py' : lang === 'cpp' ? 'cpp' : 'java'}
            </div>
            <Textarea 
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 border-0 rounded-none focus-visible:ring-0 font-mono text-sm p-4 resize-none bg-zinc-950 text-zinc-50"
              spellCheck={false}
            />
          </Card>

          <Card className="row-span-1 flex flex-col border-border rounded-xl overflow-hidden bg-zinc-950 text-zinc-50">
            <div className="bg-muted/10 px-4 py-2 border-b border-border/20 flex items-center justify-between font-mono text-xs">
              <span className="text-muted-foreground">Terminal Output</span>
              {runCodeMutation.data && (
                <div className="flex items-center gap-4 text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {runCodeMutation.data.executionTimeMs}ms
                  </span>
                  <span className="flex items-center gap-1">
                    {runCodeMutation.data.status === 'success' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <AlertCircle className="w-3 h-3 text-destructive" />
                    )}
                    {runCodeMutation.data.status}
                  </span>
                </div>
              )}
            </div>
            <div className="flex-1 p-4 overflow-auto font-mono text-sm">
              {!runCodeMutation.data && !runCodeMutation.isPending && (
                <div className="text-muted-foreground/50 italic">Ready. Click Run to compile and execute.</div>
              )}
              {runCodeMutation.isPending && (
                <div className="text-primary animate-pulse">Compiling...</div>
              )}
              {runCodeMutation.data && (
                <div className="space-y-2 whitespace-pre-wrap">
                  {runCodeMutation.data.output && (
                    <div className="text-zinc-300">{runCodeMutation.data.output}</div>
                  )}
                  {runCodeMutation.data.errors && (
                    <div className="text-red-400">{runCodeMutation.data.errors}</div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}