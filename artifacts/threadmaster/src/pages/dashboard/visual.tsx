import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Activity, Play, Square, RotateCcw, Cpu } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type ThreadState = "NEW" | "RUNNABLE" | "RUNNING" | "BLOCKED" | "TERMINATED";

interface SimThread {
  id: number;
  state: ThreadState;
  progress: number;
  core: number | null;
}

export default function VisualSimulation() {
  const [isRunning, setIsRunning] = useState(false);
  const [threads, setThreads] = useState<SimThread[]>([
    { id: 1, state: "NEW", progress: 0, core: null },
    { id: 2, state: "NEW", progress: 0, core: null },
    { id: 3, state: "NEW", progress: 0, core: null },
    { id: 4, state: "NEW", progress: 0, core: null },
  ]);

  const [cores, setCores] = useState<number[]>([1, 2]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning) {
      interval = setInterval(() => {
        setThreads(prev => {
          let availableCores = [...cores];
          const next = [...prev];
          
          // First pass: free up completed threads and assign cores
          for (let i = 0; i < next.length; i++) {
            if (next[i].state === "TERMINATED") {
              if (next[i].core !== null) {
                next[i].core = null;
              }
              continue;
            }
            
            if (next[i].state === "RUNNING") {
              next[i].progress += Math.random() * 10;
              if (next[i].progress >= 100) {
                next[i].progress = 100;
                next[i].state = "TERMINATED";
                next[i].core = null;
              } else {
                // Keep the core
                availableCores = availableCores.filter(c => c !== next[i].core);
                
                // Randomly block
                if (Math.random() > 0.9) {
                  next[i].state = "BLOCKED";
                  next[i].core = null;
                }
              }
            } else if (next[i].state === "BLOCKED") {
              // Unblock
              if (Math.random() > 0.7) {
                next[i].state = "RUNNABLE";
              }
            } else if (next[i].state === "NEW") {
              next[i].state = "RUNNABLE";
            }
          }
          
          // Second pass: schedule runnable threads to free cores
          for (let i = 0; i < next.length; i++) {
            if (next[i].state === "RUNNABLE" && availableCores.length > 0) {
              const core = availableCores.shift()!;
              next[i].state = "RUNNING";
              next[i].core = core;
            }
          }
          
          // Stop if all terminated
          if (next.every(t => t.state === "TERMINATED")) {
            setIsRunning(false);
          }
          
          return next;
        });
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isRunning, cores]);

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);
  const handleReset = () => {
    setIsRunning(false);
    setThreads(threads.map(t => ({ ...t, state: "NEW", progress: 0, core: null })));
  };

  const getStateColor = (state: ThreadState) => {
    switch(state) {
      case "NEW": return "bg-gray-500";
      case "RUNNABLE": return "bg-blue-500";
      case "RUNNING": return "bg-primary";
      case "BLOCKED": return "bg-orange-500";
      case "TERMINATED": return "bg-emerald-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
              <Activity className="h-8 w-8 text-primary" />
              Visual Simulation
            </h1>
            <p className="text-muted-foreground mt-2">
              Watch how the OS scheduler manages threads across multiple CPU cores.
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <Button onClick={handleStart} variant="default" className="gap-2">
                <Play className="w-4 h-4" /> Start
              </Button>
            ) : (
              <Button onClick={handlePause} variant="secondary" className="gap-2">
                <Square className="w-4 h-4" /> Pause
              </Button>
            )}
            <Button onClick={handleReset} variant="outline" size="icon">
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-mono tracking-wider text-muted-foreground uppercase">Thread Queue</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {threads.map(thread => (
                  <div key={thread.id} className="p-4 border rounded-lg bg-card flex items-center gap-4">
                    <div className="font-mono font-bold w-20">T-{thread.id}</div>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className={`px-2 py-1 rounded text-xs font-bold text-white w-24 text-center ${getStateColor(thread.state)}`}>
                          {thread.state}
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Current thread state in the lifecycle</p>
                      </TooltipContent>
                    </Tooltip>
                    
                    <div className="flex-1">
                      <div className="h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${getStateColor(thread.state)}`} 
                          style={{ width: `${thread.progress}%` }}
                        />
                      </div>
                    </div>
                    
                    <div className="w-16 text-right font-mono text-xs text-muted-foreground">
                      {Math.round(thread.progress)}%
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-mono tracking-wider text-muted-foreground uppercase">CPU Cores</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cores.map(coreId => {
                  const runningThread = threads.find(t => t.core === coreId);
                  
                  return (
                    <div key={coreId} className={`p-6 border rounded-xl flex flex-col items-center justify-center gap-3 transition-colors ${runningThread ? 'bg-primary/10 border-primary/50' : 'bg-muted/50'}`}>
                      <Cpu className={`w-8 h-8 ${runningThread ? 'text-primary' : 'text-muted-foreground'}`} />
                      <div className="font-mono font-bold text-sm">Core {coreId}</div>
                      <div className="h-8">
                        {runningThread ? (
                          <Badge variant="default" className="font-mono">
                            Running T-{runningThread.id}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground uppercase tracking-widest">Idle</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
import { Badge } from "@/components/ui/badge";