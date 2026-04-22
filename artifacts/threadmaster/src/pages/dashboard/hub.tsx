import { useListThreadTopics } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Code2 } from "lucide-react";

export default function Hub() {
  const { data: topics, isLoading, error } = useListThreadTopics();

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            Learning Hub
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Master the fundamentals of OS threading through interactive lessons and code examples.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : error ? (
          <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-md">
            Failed to load topics. Please try again later.
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full space-y-4">
            {topics?.map((topic) => (
              <AccordionItem key={topic.id} value={topic.id} className="border bg-card rounded-lg overflow-hidden">
                <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-accent/50 transition-colors">
                  <div className="flex flex-col items-start text-left gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-xl">{topic.title}</span>
                      <Badge variant={
                        topic.level === "Beginner" ? "default" :
                        topic.level === "Intermediate" ? "secondary" : "destructive"
                      }>{topic.level}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground font-normal">{topic.summary}</p>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6 pt-2">
                  <div className="space-y-6">
                    <div className="prose prose-slate dark:prose-invert max-w-none">
                      <p className="text-base leading-relaxed text-foreground">{topic.explanation}</p>
                    </div>

                    {topic.diagram && (
                      <div className="p-4 bg-accent/30 rounded-lg border border-border text-center font-mono text-sm whitespace-pre overflow-x-auto text-primary">
                        {topic.diagram}
                      </div>
                    )}

                    {topic.examples && topic.examples.length > 0 && (
                      <div className="mt-6 border border-border rounded-lg overflow-hidden bg-card">
                        <div className="bg-muted px-4 py-2 border-b border-border flex items-center gap-2">
                          <Code2 className="h-4 w-4" />
                          <span className="text-sm font-semibold">Code Examples</span>
                        </div>
                        <Tabs defaultValue={topic.examples[0].language} className="w-full">
                          <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent p-0">
                            {topic.examples.map((ex) => (
                              <TabsTrigger 
                                key={ex.language} 
                                value={ex.language}
                                className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4 py-2 uppercase text-xs tracking-wider font-mono"
                              >
                                {ex.language}
                              </TabsTrigger>
                            ))}
                          </TabsList>
                          {topic.examples.map((ex) => (
                            <TabsContent key={ex.language} value={ex.language} className="p-0 m-0">
                              <pre className="p-4 bg-zinc-950 text-zinc-50 overflow-x-auto text-sm font-mono m-0">
                                <code>{ex.code}</code>
                              </pre>
                            </TabsContent>
                          ))}
                        </Tabs>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
    </Layout>
  );
}