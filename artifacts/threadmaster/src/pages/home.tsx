import { Link } from "wouter";
import { ActivitySquare, Cpu, GitMerge, FastForward } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px]" />
      </div>

      <div className="z-10 max-w-3xl px-6 text-center space-y-8">
        <div className="inline-flex items-center justify-center p-4 bg-card border border-border rounded-2xl mb-4 shadow-xl">
          <ActivitySquare className="w-12 h-12 text-primary" />
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-foreground">
          Master OS <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500">Concurrency</span>
        </h1>
        
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          A high-performance lab bench for understanding threading, synchronization, and parallel execution. Visualize, compile, and analyze concurrent code in real-time.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-accent/50 px-3 py-1.5 rounded-md border border-border">
            <Cpu className="w-4 h-4 text-primary" /> Multi-core simulation
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-accent/50 px-3 py-1.5 rounded-md border border-border">
            <GitMerge className="w-4 h-4 text-primary" /> Deadlock analysis
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-accent/50 px-3 py-1.5 rounded-md border border-border">
            <FastForward className="w-4 h-4 text-primary" /> Real-time compilation
          </div>
        </div>

        <div className="pt-12">
          <Link href="/dashboard/hub">
            <Button size="lg" className="h-14 px-8 text-lg font-mono font-bold tracking-tight rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-105">
              Learn Threads More Efficiently
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}