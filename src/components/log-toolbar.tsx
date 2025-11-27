"use client";

import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search } from 'lucide-react';

interface LogToolbarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  levelFilter: string;
  setLevelFilter: (level: string) => void;
  logCount: number;
  totalCount: number;
  isSearching: boolean;
}

export function LogToolbar({ searchTerm, setSearchTerm, levelFilter, setLevelFilter, logCount, totalCount, isSearching }: LogToolbarProps) {
  return (
    <div className="flex-shrink-0 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-lg border bg-card">
      <div className="relative w-full md:max-w-xs lg:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search logs..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
        {isSearching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin" />}
      </div>
      <div className="flex items-center gap-4 w-full md:w-auto justify-between">
        <Select value={levelFilter} onValueChange={setLevelFilter}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Filter by level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="conversation">Conversation</SelectItem>
            <SelectItem value="payload">Payload</SelectItem>
            <SelectItem value="info">Info</SelectItem>
          </SelectContent>
        </Select>
        <div className="text-sm text-muted-foreground text-right flex-shrink-0">
          {logCount} / {totalCount}
        </div>
      </div>
    </div>
  );
}
