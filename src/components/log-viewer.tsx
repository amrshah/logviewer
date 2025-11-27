"use client";

import { useState, useMemo, useTransition } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { parseLog, type ParsedLog } from '@/lib/log-parser';
import { LogToolbar } from '@/components/log-toolbar';
import { LogEntry } from '@/components/log-entry';
import { ScrollArea } from '@/components/ui/scroll-area';
import { sampleLog } from '@/lib/sample-log';
import { FileWarning, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';

export function LogViewer() {
  const [logText, setLogText] = useState<string>(sampleLog);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const parsedLogs = useMemo(() => {
    if (!logText) return [];
    try {
      return parseLog(logText);
    } catch (e) {
      console.error("Failed to parse logs:", e);
      toast({
        variant: "destructive",
        title: "Parsing Error",
        description: "Could not parse the log data. Please check the format.",
      });
      return [];
    }
  }, [logText, toast]);

  const filteredLogs = useMemo(() => {
    return parsedLogs.filter(log => {
      const levelMatch = levelFilter === 'all' || log.level.toLowerCase() === levelFilter;
      const searchMatch = !searchTerm || log.rawContent.toLowerCase().includes(searchTerm.toLowerCase());
      return levelMatch && searchMatch;
    });
  }, [parsedLogs, searchTerm, levelFilter]);
  
  const handleClear = () => {
    setLogText('');
  }

  const handleSearchChange = (value: string) => {
    startTransition(() => {
      setSearchTerm(value);
    });
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground p-4 gap-4">
      <header className="flex-shrink-0 flex justify-between items-center">
        <div>
            <h1 className="text-3xl font-bold font-headline text-foreground">LogLook</h1>
            <p className="text-muted-foreground">Paste, parse, and analyze your logs with ease.</p>
        </div>
        <Button onClick={handleClear} variant="outline">Clear Logs</Button>
      </header>
      
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 flex-grow min-h-0">
        <Card className="lg:col-span-1 flex flex-col">
            <CardHeader>
                <CardTitle>Log Input</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow flex">
                <Textarea
                    value={logText}
                    onChange={(e) => setLogText(e.target.value)}
                    placeholder="Paste your log data here..."
                    className="w-full h-full min-h-[300px] md:min-h-0 resize-none flex-grow font-code text-xs"
                    aria-label="Log input area"
                />
            </CardContent>
        </Card>

        <div className="md:col-span-1 lg:col-span-2 flex flex-col gap-4 min-h-0">
            <LogToolbar 
                searchTerm={searchTerm} 
                setSearchTerm={handleSearchChange}
                levelFilter={levelFilter}
                setLevelFilter={setLevelFilter}
                logCount={filteredLogs.length}
                totalCount={parsedLogs.length}
                isSearching={isPending}
            />
            <Card className="flex-grow flex flex-col min-h-0">
                <CardHeader>
                    <CardTitle>Parsed Logs</CardTitle>
                </CardHeader>
                <CardContent className="flex-grow p-0 overflow-hidden">
                    <ScrollArea className="h-full">
                        <div className="p-6 pt-0">
                          {filteredLogs.length > 0 ? (
                            <div className="space-y-4">
                              {filteredLogs.map(log => (
                                <LogEntry key={log.id} log={log} searchTerm={searchTerm} />
                              ))}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center text-center text-muted-foreground h-full min-h-[300px]">
                              <FileWarning className="w-16 h-16 mb-4" />
                              <h3 className="text-xl font-semibold">No Logs Found</h3>
                              <p className="text-sm mt-1">
                                {logText ? "Try adjusting your filters or search term." : "Paste some log data to get started."}
                              </p>
                            </div>
                          )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
