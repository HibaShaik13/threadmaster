import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout";
import { MessageSquare, Send, Bot, User, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useAskStudyBuddy } from "@workspace/api-client-react";
import type { ChatMessage } from "@workspace/api-client-react";

const SUGGESTED_QUESTIONS = [
  "What's the difference between a process and a thread?",
  "How does a mutex prevent race conditions?",
  "Can you explain deadlocks with a real-world analogy?",
  "Why use condition variables instead of spinning?"
];

export default function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hi! I'm your OS Threading Study Buddy. Ask me anything about concurrency, locks, or parallel programming." }
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const chatMutation = useAskStudyBuddy();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, chatMutation.isPending]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    const newMsg: ChatMessage = { role: "user", content: text };
    const history = [...messages];
    setMessages([...history, newMsg]);
    setInput("");

    chatMutation.mutate({ 
      data: { 
        message: text,
        history: history.filter(m => m.role === "user" || m.role === "assistant")
      } 
    }, {
      onSuccess: (data) => {
        setMessages(prev => [...prev, { role: "assistant", content: data.answer }]);
      },
      onError: (error) => {
        const message = error instanceof Error ? error.message : "The Study Buddy service is not responding.";
        setMessages(prev => [
          ...prev,
          {
            role: "assistant",
            content: `I couldn't reach the AI tutor just now. ${message}`,
          },
        ]);
      }
    });
  };

  return (
    <Layout>
      <div className="h-full flex flex-col max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-primary" />
            Study Buddy
          </h1>
          <p className="text-muted-foreground mt-2">
            Your personal AI tutor for OS concepts. Limited to threading/concurrency topics.
          </p>
        </div>

        <Card className="flex-1 flex flex-col overflow-hidden bg-card shadow-sm border-border">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-6 space-y-6"
          >
            {messages.map((msg, i) => (
              <div 
                key={i} 
                className={`flex gap-4 max-w-[80%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground border border-border'
                }`}>
                  {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={`p-4 rounded-2xl ${
                  msg.role === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                    : 'bg-muted text-foreground border border-border rounded-tl-sm'
                }`}>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            
            {chatMutation.isPending && (
              <div className="flex gap-4 max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground border border-border flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-2xl bg-muted border border-border rounded-tl-sm flex items-center gap-1">
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-border bg-card">
            {messages.length < 3 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <Button 
                    key={i} 
                    variant="outline" 
                    size="sm"
                    className="text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => handleSend(q)}
                  >
                    <Sparkles className="w-3 h-3 mr-1" />
                    {q}
                  </Button>
                ))}
              </div>
            )}
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
              className="flex gap-2"
            >
              <Input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about threads, locks, concurrency..."
                className="flex-1 bg-background"
                disabled={chatMutation.isPending}
              />
              <Button type="submit" disabled={!input.trim() || chatMutation.isPending}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </Layout>
  );
}