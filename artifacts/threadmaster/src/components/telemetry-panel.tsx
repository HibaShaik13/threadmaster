import { useGetThreadTasks } from "@workspace/api-client-react";
import { Activity, Server } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function TelemetryPanel() {
  const { data: telemetry, isLoading, error } = useGetThreadTasks({
    query: {
      refetchInterval: 5000,
    }
  });

  if (error) {
    return (
      <div className="p-4 border-t border-border bg-destructive/5 text-xs text-destructive">
        Telemetry offline
      </div>
    );
  }

  return (
    <div className="p-4 border-t border-border bg-card/50 flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider">
        <Server className="w-3 h-3" /> Backend Telemetry
      </div>
      
      {isLoading || !telemetry ? (
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ) : (
        <div className="space-y-2 text-xs font-mono">
          <div className="flex justify-between items-center text-muted-foreground">
            <span>Mode:</span>
            <span className="text-primary font-bold">{telemetry.mode}</span>
          </div>
          <div className="flex justify-between items-center text-muted-foreground">
            <span>Duration:</span>
            <span className="text-foreground">{telemetry.totalDurationMs}ms</span>
          </div>
          <div className="space-y-1 mt-2">
            <div className="text-muted-foreground mb-1">Recent Tasks:</div>
            {telemetry.tasks.slice(0, 3).map((task, i) => (
              <div key={i} className="flex justify-between items-center bg-background rounded px-2 py-1 border border-border">
                <span className="truncate w-16 text-[10px]" title={task.name}>{task.name}</span>
                <div className="flex gap-2">
                  <span className="text-emerald-500">T{task.workerThreadId}</span>
                  <span className="text-muted-foreground">{task.durationMs}ms</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}