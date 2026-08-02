'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, Medal, Crown, Flame } from 'lucide-react';

// Mock leaderboard data
const MOCK_LEADERBOARD = {
  daily: [
    { rank: 1, displayName: 'TypeScriptNinja', score: 120, streak: 15, correct: 89 },
    { rank: 2, displayName: 'BugHunter42', score: 100, streak: 7, correct: 76 },
    { rank: 3, displayName: 'CodeDetective', score: 100, streak: 12, correct: 72 },
    { rank: 4, displayName: 'DebugMaster', score: 80, streak: 3, correct: 68 },
    { rank: 5, displayName: 'SyntaxSleuth', score: 80, streak: 5, correct: 65 },
  ],
  weekly: [
    { rank: 1, displayName: 'BugHunter42', score: 840, streak: 7, correct: 52 },
    { rank: 2, displayName: 'TypeScriptNinja', score: 780, streak: 15, correct: 48 },
    { rank: 3, displayName: 'CodeDetective', score: 720, streak: 12, correct: 45 },
    { rank: 4, displayName: 'FullStackFred', score: 680, streak: 4, correct: 42 },
    { rank: 5, displayName: 'DebugMaster', score: 640, streak: 3, correct: 40 },
  ],
  allTime: [
    { rank: 1, displayName: 'TypeScriptNinja', score: 12480, streak: 45, correct: 312 },
    { rank: 2, displayName: 'BugHunter42', score: 11200, streak: 32, correct: 287 },
    { rank: 3, displayName: 'CodeDetective', score: 10840, streak: 28, correct: 271 },
    { rank: 4, displayName: 'FullStackFred', score: 9600, streak: 21, correct: 243 },
    { rank: 5, displayName: 'SyntaxSleuth', score: 8920, streak: 18, correct: 228 },
  ],
};

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState('daily');

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Medal className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="text-muted-foreground w-5 text-center">{rank}</span>;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Leaderboard</h1>
        <p className="text-muted-foreground">
          Top debuggers ranked by score and streak
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="daily">
            <Flame className="h-4 w-4 mr-2" />
            Daily
          </TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="allTime">All Time</TabsTrigger>
        </TabsList>

        {(['daily', 'weekly', 'allTime'] as const).map((period) => (
          <TabsContent key={period} value={period}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-primary" />
                  {period === 'daily' ? 'Today' : period === 'weekly' ? 'This Week' : 'All Time'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {MOCK_LEADERBOARD[period].map((entry) => (
                    <div
                      key={entry.rank}
                      className="flex items-center gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center justify-center w-8">
                        {getRankIcon(entry.rank)}
                      </div>
                      
                      <div className="flex-1">
                        <p className="font-medium">{entry.displayName}</p>
                        <p className="text-sm text-muted-foreground">
                          {entry.correct} correct answers
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <p className="font-bold text-lg">{entry.score}</p>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Flame className="h-3 w-3 text-orange-500" />
                          <span>{entry.streak} day streak</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
