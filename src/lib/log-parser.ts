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
        const jsonStringMatch = str.match(/{[\s\S]*}/);
        if (!jsonStringMatch) return null;
        
        let jsonString = jsonStringMatch[0];
        
        // This is a simplified cleanup. For production, a more robust stripper for non-JSON content might be needed.
        jsonString = jsonString.replace(/\\r\\n/g, '\\n').replace(/\\"/g, '"');
        
        return JSON.parse(jsonString);
    } catch (e) {
        // It's common for parts of logs not to be perfect JSON, so we just warn.
        console.warn("Could not parse JSON from string segment:", e);
        return null;
    }
}

export const parseLog = (rawLog: string): ParsedLog[] => {
  if (!rawLog || !rawLog.trim()) return [];

  // Split by the timestamp pattern using a positive lookahead to keep the delimiter
  const logs = rawLog.split(/(?=\[\d{2}-\w{3}-\d{4} \d{2}:\d{2}:\d{2} UTC\])/g);

  const parsedLogs: ParsedLog[] = logs.map((log, index) => {
    const timestampMatch = log.match(/\[(\d{2}-\w{3}-\d{4} \d{2}:\d{2}:\d{2} UTC)\]/);
    const timestamp = timestampMatch ? timestampMatch[1] : `Entry ${index + 1}`;
    const rawContent = timestampMatch ? log.substring(timestampMatch[0].length).trim() : log.trim();

    let level: ParsedLog['level'] = 'INFO';
    let message = rawContent.split('\n')[0] || "Log Entry";
    let data: any = null;

    if (rawContent.includes('HTTP Code') || rawContent.includes('GEMINI_SERVER_ERROR') || rawContent.includes('"error":')) {
      level = 'ERROR';
      data = extractJson(rawContent);
      message = data?.error?.message || rawContent.split('\n')[0] || "Error";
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

    if (message.length > 120) {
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
  }).filter(log => log.rawContent); // Filter out any empty entries from splitting
  
  return parsedLogs.reverse(); // Show newest logs first for better user experience
};
