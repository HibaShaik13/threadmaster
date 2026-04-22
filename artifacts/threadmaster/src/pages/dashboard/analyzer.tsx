import { useState } from "react";
import { Layout } from "@/components/layout";
import { useListCodeSamples, useAnalyzeCode } from "@workspace/api-client-react";
import { Search, AlertTriangle, Info, CheckCircle2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AnalyzeCodeRequestLanguage } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Analyzer() {
  const { data: samples, isLoading: samplesLoading } = useListCodeSamples();
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  
  const analyzeCodeMutation = useAnalyzeCode();

  const handleSelectSample = (id: string) => {
    setSelectedSampleId(id);
    const sample = samples?.find(s => s.id === id);
    if (sample) {
      analyzeCodeMutation.mutate({ 
        data: { 
          language: sample.language as AnalyzeCodeRequestLanguage, 
          code: sample.code 
        } 
      });
    }
  };

  const selectedSample = samples?.find(s => s.id === selectedSampleId);
  const result = analyzeCodeMutation.data;

  return (
    <Layout>
      <div className="h-full flex flex-col space-y-4 max-w-7xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
            <Search className="h-8 w-8 text-primary" />
            Code Analyzer
          </h1>
          <p className="text-muted-foreground mt-2">
            Identify deadlocks, race conditions, and threading anti-patterns.
          </p>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
          <Card className="flex flex-col overflow-hidden">
            <CardHeader className="bg-muted/50 pb-4">
              <CardTitle className="text-sm font-mono tracking-wider uppercase text-muted-foreground">Test Cases</CardTitle>
            </CardHeader>
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-2">
                {samplesLoading ? (
                  <div className="animate-pulse space-y-2">
                    <div className="h-16 bg-muted rounded-md" />
                    <div className="h-16 bg-muted rounded-md" />
                  </div>
                ) : (
                  samples?.map(sample => (
                    <div 
                      key={sample.id}
                      onClick={() => handleSelectSample(sample.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedSampleId === sample.id 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/50 bg-card hover:bg-accent/50'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-sm font-mono truncate mr-2">{sample.title}</span>
                        <Badge variant={sample.kind === 'correct' ? 'default' : 'destructive'} className="text-[10px] h-5">
                          {sample.kind}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="uppercase">{sample.language}</span>
                        <span>•</span>
                        <span className="truncate">{sample.lesson}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>

          <Card className="md:col-span-2 flex flex-col overflow-hidden bg-zinc-950 border-border">
            <CardHeader className="bg-muted/10 border-b border-border/20 py-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-mono tracking-wider uppercase text-zinc-400">
                {selectedSample ? `Analyzing: ${selectedSample.title}` : 'Select a sample to analyze'}
              </CardTitle>
              {analyzeCodeMutation.isPending && (
                <div className="flex items-center gap-2 text-primary text-sm font-mono">
                  <div className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                  Analyzing...
                </div>
              )}
            </CardHeader>
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 overflow-auto bg-zinc-950 p-4 text-zinc-50 font-mono text-sm leading-relaxed">
                {selectedSample ? (
                  <pre>
                    {selectedSample.code.split('\n').map((line, i) => {
                      const lineNum = i + 1;
                      const isCreation = result?.threadCreationLines?.includes(lineNum);
                      const issue = result?.errors?.find(e => e.line === lineNum);
                      
                      return (
                        <div key={i} className={`flex group hover:bg-white/5 px-2 -mx-2 rounded ${
                          issue ? (issue.severity === 'error' ? 'bg-red-500/10' : 'bg-yellow-500/10') :
                          isCreation ? 'bg-primary/10' : ''
                        }`}>
                          <div className="w-8 text-right pr-4 text-zinc-600 select-none border-r border-zinc-800 mr-4">
                            {lineNum}
                          </div>
                          <div className="flex-1 whitespace-pre">{line || ' '}</div>
                        </div>
                      );
                    })}
                  </pre>
                ) : (
                  <div className="h-full flex items-center justify-center text-zinc-600">
                    No code selected
                  </div>
                )}
              </div>

              {/* Analysis Sidebar */}
              {result && (
                <div className="w-80 border-l border-zinc-800 bg-zinc-900 overflow-y-auto flex flex-col">
                  <div className="p-4 space-y-6">
                    <div>
                      <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-wider mb-3">Analysis Results</h3>
                      {result.errors.length === 0 ? (
                        <div className="flex items-start gap-2 p-3 bg-emerald-500/10 rounded border border-emerald-500/20 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                          <div className="text-sm">No concurrency issues detected.</div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {result.errors.map((err, i) => (
                            <div key={i} className={`p-3 rounded border text-sm ${
                              err.severity === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                              'bg-yellow-500/10 border-yellow-500/20 text-yellow-400'
                            }`}>
                              <div className="flex items-center gap-2 mb-1 font-bold">
                                <AlertTriangle className="w-4 h-4" />
                                Line {err.line}
                              </div>
                              <div className="mb-2 leading-tight">{err.message}</div>
                              <div className="text-xs opacity-80 pt-2 border-t border-current/20 flex gap-1">
                                <Info className="w-3 h-3 shrink-0 mt-0.5" />
                                {err.hint}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {result.explanation.length > 0 && (
                      <div>
                        <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-wider mb-3">Line Explanations</h3>
                        <div className="space-y-3">
                          {result.explanation.map((exp, i) => (
                            <div key={i} className="text-sm text-zinc-300">
                              <span className="inline-block px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded text-xs mr-2 font-mono">
                                L{exp.line}
                              </span>
                              {exp.explanation}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
}