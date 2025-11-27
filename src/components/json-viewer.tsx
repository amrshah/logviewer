"use client";

import React from 'react';

interface JsonViewerProps {
    data: any;
    searchTerm: string;
}

const getHighlightedText = (text: string, highlight: string): React.ReactNode => {
    if (!highlight.trim()) {
        return text;
    }
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.split(regex).map((part, i) =>
        regex.test(part) ? (
            <mark key={i} className="bg-primary/40 text-primary-foreground p-0 m-0 rounded-sm">
                {part}
            </mark>
        ) : (
            part
        )
    );
};

export const JsonViewer: React.FC<JsonViewerProps> = ({ data, searchTerm }) => {
    const jsonString = JSON.stringify(data, null, 2);

    const highlightedJson = React.useMemo(() => {
        const lines = jsonString.split('\n');
        return lines.map((line, lineIndex) => {
            const trimmedLine = line.trim();
            const indentMatch = line.match(/^\s*/);
            const indent = indentMatch ? indentMatch[0] : '';
            
            if (trimmedLine.startsWith('{') || trimmedLine.startsWith('}') || trimmedLine.startsWith('[') || trimmedLine.startsWith(']')) {
                return <span key={lineIndex}>{getHighlightedText(line, searchTerm)}<br /></span>;
            }

            const parts = trimmedLine.split(/(".*?")/g).filter(Boolean);

            return (
                <span key={lineIndex}>
                    {indent}
                    {parts.map((part, partIndex) => {
                        if (part.startsWith('"') && part.endsWith('"')) {
                            // This is a string literal or a key
                            const isKey = line.trim().endsWith(part) || line.trim().endsWith(`${part},`);
                            
                            if (isKey) {
                                return (
                                    <span key={partIndex} className="text-chart-4">
                                        {getHighlightedText(part, searchTerm)}
                                    </span>
                                );
                            } else { // It is a value
                                 return (
                                    <span key={partIndex} className="text-green-400">
                                        {getHighlightedText(part, searchTerm)}
                                    </span>
                                );
                            }
                        } else if (['true', 'false'].includes(part.trim().replace(',', ''))) {
                             return (
                                <span key={partIndex} className="text-orange-400">
                                    {getHighlightedText(part, searchTerm)}
                                </span>
                            );
                        } else if (!isNaN(parseFloat(part.trim().replace(',', '')))) {
                            return (
                               <span key={partIndex} className="text-blue-400">
                                   {getHighlightedText(part, searchTerm)}
                               </span>
                           );
                        }
                        return getHighlightedText(part, searchTerm);
                    })}
                    <br />
                </span>
            );
        });
    }, [jsonString, searchTerm]);

    return <pre className="font-code text-xs whitespace-pre-wrap">{highlightedJson}</pre>;
};