export interface ParsedLog {
  id: number;
  timestamp: string;
  rawContent: string;
  level: 'INFO' | 'ERROR' | 'PAYLOAD' | 'CONVERSATION';
  message: string;
  data?: any;
}

const extractJson = (str: string): object | null => {
    try {
        // Look for the first curly brace and the last one to get the JSON object
        const jsonStringMatch = str.match(/{[\s\S]*}/);
        if (!jsonStringMatch) return null;
        
        let jsonString = jsonStringMatch[0];
        
        // Basic cleanup for escaped characters.
        jsonString = jsonString.replace(/\\r\\n/g, '\\n').replace(/\\"/g, '"');
        
        return JSON.parse(jsonString);
    } catch (e) {
        console.warn("Could not parse JSON from string segment:", e);
        return null;
    }
}

export const parseLog = (rawLog: string): ParsedLog[] => {
  if (!rawLog || !rawLog.trim()) return [];

  // Regex to split by timestamp, handles different timestamp formats like `[... UTC]` or `[...]`
  const logSplitRegex = /(?=\[\d{2,4}-\w{2,3}-\d{4} \d{2}:\d{2}:\d{2} UTC\]|\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}\])/g;
  const logs = rawLog.split(logSplitRegex);

  const parsedLogs: ParsedLog[] = logs.map((log, index) => {
    // Regex for different timestamp formats
    const timestampMatch = log.match(/\[(\d{2}-\w{3}-\d{4} \d{2}:\d{2}:\d{2} UTC)\]|\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2})\]/);
    const timestamp = timestampMatch ? (timestampMatch[1] || timestampMatch[2]) : `Entry ${index + 1}`;
    
    // Get content after the timestamp, and trim it
    const rawContent = timestampMatch ? log.substring(timestampMatch[0].length).trim() : log.trim();
    const firstLine = rawContent.split('\n')[0] || "Log Entry";

    let level: ParsedLog['level'] = 'INFO';
    let message = firstLine;
    let data: any = null;

    if (rawContent.includes('HTTP Code') || rawContent.includes('GEMINI_SERVER_ERROR') || rawContent.includes('"error":') || rawContent.toLowerCase().includes('exception:')) {
      level = 'ERROR';
      data = extractJson(rawContent) || rawContent; // Fallback to raw content if JSON parsing fails
      if(typeof data === 'object' && data?.error?.message) {
          message = data.error.message;
      } else {
          message = firstLine;
      }
    } else if (rawContent.includes('Calling Gemini API with this payload:')) {
      data = extractJson(rawContent);
      if (data && data.contents) {
        level = 'CONVERSATION';
        const userTurns = data.contents.filter((c: any) => c.role === 'user');
        const lastUserTurn = userTurns[userTurns.length - 1];
        const lastUserText = lastUserTurn?.parts[0]?.text || '';
        message = `API Call - ${data.contents.length} turns. Last user input: "${lastUserText.substring(0, 50)}..."`;
      } else {
        level = 'PAYLOAD';
        message = 'API Call with JSON payload';
      }
    }

    if (message.length > 120 && !message.includes('\n')) {
        message = message.substring(0, 120) + '...';
    }

    return {
      id: index,
      timestamp,
      rawContent,
      level,
      message,
      data,
    };
  }).filter(log => log.rawContent); // Filter out any empty entries
  
  return parsedLogs.reverse(); // Show newest logs first
};
