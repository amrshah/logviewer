"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { ParsedLog } from "@/lib/log-parser";
import { cn } from "@/lib/utils";
import { MessageSquare, AlertCircle, Info, FileJson, ChevronDown, ChevronRight } from "lucide-react";
import React from "react";
import { Button } from "./ui/button";
import { JsonViewer } from "./json-viewer";

const levelConfig = {
    ERROR: {
        icon: AlertCircle,
        badgeClass: "bg-destructive/20 text-destructive border-destructive/50 hover:bg-destructive/30",
        iconClass: "text-destructive",
    },
    CONVERSATION: {
        icon: MessageSquare,
        badgeClass: "bg-chart-4/20 text-chart-4 border-chart-4/50 hover:bg-chart-4/30",
        iconClass: "text-chart-4",
    },
    PAYLOAD: {
        icon: FileJson,
        badgeClass: "bg-chart-2/20 text-chart-2 border-chart-2/50 hover:bg-chart-2/30",
        iconClass: "text-chart-2",
    },
    INFO: {
        icon: Info,
        badgeClass: "bg-muted/50 text-muted-foreground border-border",
        iconClass: "text-muted-foreground",
    },
};

const getHighlightedText = (text: string, highlight: string): React.ReactNode => {
    if (!highlight.trim() || !text) {
        return text;
    }
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return (
        <>
            {text.split(regex).map((part, i) =>
                regex.test(part) ? (
                    <mark key={i} className="bg-primary/40 text-primary-foreground p-0 m-0 rounded-sm">
                        {part}
                    </mark>
                ) : (
                    part
                )
            )}
        </>
    );
};

export function LogEntry({ log, searchTerm }: { log: ParsedLog, searchTerm: string }) {
    const [isExpanded, setIsExpanded] = useState(log.level === 'ERROR'); // Auto-expand errors
    const config = levelConfig[log.level] || levelConfig.INFO;
    const Icon = config.icon;

    const renderPayload = (data: any) => {
        if (!isExpanded) return null;

        if (typeof data !== 'object' || data === null) {
            // This case handles rawContent for non-JSON expandable logs (like stack traces)
            return (
                <div className="px-4 pb-4">
                    <pre className="font-code text-sm whitespace-pre-wrap p-4 bg-muted/30 rounded-lg">
                        {getHighlightedText(String(data), searchTerm)}
                    </pre>
                </div>
            );
        }

        if (data.contents && Array.isArray(data.contents)) {
            // Special rendering for conversation payloads
            return (
                 <div className="px-4 pb-4">
                    <div className="space-y-3 mt-2 border-t border-border/50 pt-4">
                        {data.contents.map((turn: any, index: number) => (
                            <div key={index} className={cn("p-3 rounded-lg border", turn.role === 'user' ? 'bg-secondary/30' : 'bg-muted/30')}>
                                <div className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-1">{turn.role}</div>
                                <pre className="font-code text-sm whitespace-pre-wrap">
                                    {turn.parts[0].text ? getHighlightedText(turn.parts[0].text, searchTerm) : ''}
                                </pre>
                            </div>
                        ))}
                        {data.generationConfig && (
                             <details className="mt-4">
                                <summary className="cursor-pointer text-sm text-muted-foreground">Generation Config</summary>
                                <pre className="font-code text-xs whitespace-pre-wrap p-3 bg-muted/30 rounded-lg mt-2">
                                    {getHighlightedText(JSON.stringify(data.generationConfig, null, 2), searchTerm)}
                                </pre>
                            </details>
                        )}
                    </div>
                </div>
            )
        }
        
        // Generic JSON rendering for Payloads and Errors with JSON
        return (
             <div className="px-4 pb-4">
                 <div className="font-code text-xs whitespace-pre-wrap p-4 bg-muted/30 rounded-lg mt-2 border-t border-border/50 pt-4">
                     <JsonViewer data={data} searchTerm={searchTerm} />
                 </div>
            </div>
        )
    };
    
    const hasExpandableContent = log.level === 'ERROR' || log.level === 'CONVERSATION' || log.level === 'PAYLOAD';

    return (
        <div className="w-full bg-card border rounded-lg shadow-sm overflow-hidden transition-all duration-200 hover:border-accent">
            <div className="p-4 flex items-start gap-4">
                 <Icon className={cn("h-5 w-5 flex-shrink-0 mt-0.5", config.iconClass)} aria-hidden="true" />
                 <div className="flex-grow overflow-hidden">
                    <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className={cn("font-mono text-xs", config.badgeClass)}>{log.level}</Badge>
                        <span className="font-mono text-xs text-muted-foreground flex-shrink-0">{log.timestamp}</span>
                    </div>
                    <p className="font-sans text-sm mt-1" title={log.message}>
                        {getHighlightedText(log.message, searchTerm)}
                    </p>
                 </div>
                 {hasExpandableContent && (
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => setIsExpanded(!isExpanded)}>
                        {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        <span className="sr-only">{isExpanded ? 'Collapse' : 'Expand'}</span>
                    </Button>
                 )}
            </div>
            {renderPayload(log.data)}
        </div>
    );
}