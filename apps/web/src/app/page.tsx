'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bug, Code, Zap, Trophy, CheckCircle, ArrowRight, Terminal, GitBranch, Lock } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b">
        <div className="container mx-auto px-4 py-20 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm text-primary">
              <Bug className="h-4 w-4" />
              <span>Daily Debugging Challenges</span>
            </div>
            
            <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Can you spot the{' '}
              <span className="text-primary">bug</span>?
            </h1>
            
            <p className="mb-8 text-lg text-muted-foreground md:text-xl">
              One production-style coding problem every day. Find the failure, choose the best fix, and build your debugging streak.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/challenge/today">
                <Button size="lg" className="w-full sm:w-auto">
                  Play Today's Challenge
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="https://github.com/henrylee94/bug-hunt" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  View on GitHub
                </Button>
              </a>
            </div>
          </div>
        </div>
        
        {/* Decorative gradient */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/5 to-transparent" />
      </section>

      {/* How It Works */}
      <section className="py-20 border-b">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground">
              Four simple steps to sharpen your debugging skills
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              {
                step: '1',
                title: 'Inspect Code',
                description: 'Read through production-style code with a hidden bug',
                icon: Code,
              },
              {
                step: '2',
                title: 'Choose Diagnosis',
                description: 'Select what you think is causing the issue from multiple options',
                icon: GitBranch,
              },
              {
                step: '3',
                title: 'Learn',
                description: 'Get detailed explanations whether you got it right or wrong',
                icon: CheckCircle,
              },
              {
                step: '4',
                title: 'Build Streak',
                description: 'Earn points, unlock badges, and climb the leaderboard',
                icon: Trophy,
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <item.icon className="h-6 w-6" />
                </div>
                <div className="mb-2 text-sm font-medium text-primary">Step {item.step}</div>
                <h3 className="mb-2 font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Challenge Categories */}
      <section className="py-20 border-b bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Challenge Categories</h2>
            <p className="text-muted-foreground">
              Real bugs across the full stack
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              'TypeScript', 'Node.js', 'NestJS', 'SQL', 'Security',
              'API Design', 'Testing', 'Performance', 'Databases', 'Distributed Systems'
            ].map((category) => (
              <Card key={category} className="hover:border-primary/50 transition-colors">
                <CardContent className="p-4 text-center">
                  <p className="font-medium text-sm">{category}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Why These Bugs Matter */}
      <section className="py-20 border-b">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Why These Bugs Matter</h2>
            <p className="text-muted-foreground">
              The bugs you'll find aren't trivia — they're the kind that break production systems
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Lock,
                title: 'Security Vulnerabilities',
                description: 'SQL injection, XSS, authentication bypasses — the bugs that expose data',
              },
              {
                icon: Zap,
                title: 'Performance Pitfalls',
                description: 'N+1 queries, memory leaks, race conditions — the bugs that crash systems',
              },
              {
                icon: Terminal,
                title: 'Logic Errors',
                description: 'Off-by-one, null handling, async issues — the bugs that corrupt data',
              },
            ].map((item) => (
              <Card key={item.title}>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Engineering Quality */}
      <section className="py-20 border-b bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Built With Production Standards</h2>
            <p className="text-muted-foreground">
              This isn't a toy project — it's built like real software
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: 'Secure Sessions', desc: 'HttpOnly cookies, CSRF protection' },
              { label: 'Server Authority', desc: 'Scoring happens on the backend' },
              { label: 'Type Safety', desc: 'End-to-end TypeScript contracts' },
              { label: 'Tested', desc: 'Unit, integration, and E2E tests' },
              { label: 'RBAC', desc: 'Role-based access control' },
              { label: 'Audit Trail', desc: 'Every action is logged' },
              { label: 'Clean Architecture', desc: 'Modular, maintainable codebase' },
              { label: 'CI/CD Ready', desc: 'Automated testing and deployment' },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-success mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-sm">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Find Some Bugs?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Join developers who are sharpening their debugging skills with daily challenges.
          </p>
          <Link href="/challenge/today">
            <Button size="lg">
              Start Today's Challenge
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
