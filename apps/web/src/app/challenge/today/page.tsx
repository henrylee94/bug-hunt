'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, Tag, CheckCircle } from 'lucide-react';

// Mock challenge data - will be replaced with API call
const MOCK_CHALLENGE = {
  id: '1',
  title: 'The Vanishing User Session',
  category: 'Security',
  difficulty: 'MEDIUM' as const,
  tags: ['authentication', 'sessions', 'cookie'],
  problemStatement: `A production API is experiencing intermittent authentication failures. Users report being logged out randomly, especially during peak hours. The issue is reproducible but intermittent.`,
  code: `async function refreshSession(req: Request, res: Response) {
  const refreshToken = req.cookies.refreshToken;
  
  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token' });
  }

  const session = await db.session.findOne({
    where: { token: refreshToken }
  });

  if (!session) {
    return res.status(401).json({ error: 'Invalid session' });
  }

  // Generate new tokens
  const newAccessToken = generateAccessToken(session.userId);
  const newRefreshToken = generateRefreshToken();

  // Update session
  await db.session.update(
    { token: refreshToken },
    { token: newRefreshToken }
  );

  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict'
  });

  return res.json({ accessToken: newAccessToken });
}`,
  options: [
    {
      id: 0,
      text: 'The refresh token rotation is not atomic, causing race conditions under concurrent requests',
    },
    {
      id: 1,
      text: 'The cookie is missing the "path" attribute, causing it to not be sent on refresh',
    },
    {
      id: 2,
      text: 'The findOne query should use a transaction to prevent token reuse attacks',
    },
    {
      id: 3,
      text: 'The secure flag should be conditional based on the environment',
    },
  ],
};

export default function ChallengePage() {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (selectedOption === null) return;
    
    setIsLoading(true);
    // TODO: API call to submit attempt
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSubmitted(true);
    setIsLoading(false);
  };

  const difficultyColor = {
    EASY: 'bg-success/10 text-success',
    MEDIUM: 'bg-warning/10 text-warning',
    HARD: 'bg-destructive/10 text-destructive',
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Badge className={difficultyColor[MOCK_CHALLENGE.difficulty]}>
            {MOCK_CHALLENGE.difficulty}
          </Badge>
          <Badge variant="outline">{MOCK_CHALLENGE.category}</Badge>
        </div>
        
        <h1 className="text-3xl font-bold mb-2">{MOCK_CHALLENGE.title}</h1>
        
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>Daily Challenge</span>
          </div>
          <div className="flex items-center gap-1">
            <Tag className="h-4 w-4" />
            <span>{MOCK_CHALLENGE.tags.join(', ')}</span>
          </div>
        </div>
      </div>

      {/* Problem Statement */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Problem</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{MOCK_CHALLENGE.problemStatement}</p>
        </CardContent>
      </Card>

      {/* Code Block */}
      <Card className="mb-6 overflow-hidden">
        <CardHeader className="bg-muted/50 py-3">
          <CardTitle className="text-sm font-mono">code.ts</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <pre className="overflow-x-auto p-4 text-sm font-mono bg-code-background text-code-foreground">
            <code>{MOCK_CHALLENGE.code}</code>
          </pre>
        </CardContent>
      </Card>

      {/* Answer Options */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">What's the bug?</CardTitle>
          <CardDescription>Select the most likely cause of the issue</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {MOCK_CHALLENGE.options.map((option) => (
            <button
              key={option.id}
              onClick={() => !isSubmitted && setSelectedOption(option.id)}
              disabled={isSubmitted}
              className={`w-full text-left p-4 rounded-lg border transition-all ${
                selectedOption === option.id
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50 hover:bg-muted/50'
              } ${isSubmitted ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  selectedOption === option.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground'
                }`}>
                  {selectedOption === option.id && (
                    <CheckCircle className="h-3 w-3" />
                  )}
                </div>
                <p className="text-sm">{option.text}</p>
              </div>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Submit */}
      {!isSubmitted ? (
        <div className="flex justify-end">
          <Button 
            onClick={handleSubmit} 
            disabled={selectedOption === null || isLoading}
            size="lg"
          >
            {isLoading ? 'Submitting...' : 'Submit Answer'}
          </Button>
        </div>
      ) : (
        <Card className="border-success">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle className="h-6 w-6 text-success" />
              <h3 className="text-lg font-semibold">Answer Submitted!</h3>
            </div>
            <p className="text-muted-foreground">
              Your answer has been recorded. Check back tomorrow for the next challenge.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
