'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Code, Shield, Database, Bug, GitBranch, TestTube, Gauge, Server, Layers } from 'lucide-react';

const CATEGORIES = [
  { name: 'TypeScript', icon: Code, count: 24, color: 'text-blue-500' },
  { name: 'Node.js', icon: Server, count: 18, color: 'text-green-500' },
  { name: 'NestJS', icon: Layers, count: 12, color: 'text-red-500' },
  { name: 'SQL', icon: Database, count: 15, color: 'text-purple-500' },
  { name: 'Security', icon: Shield, count: 20, color: 'text-yellow-500' },
  { name: 'API Design', icon: GitBranch, count: 14, color: 'text-cyan-500' },
  { name: 'Testing', icon: TestTube, count: 10, color: 'text-pink-500' },
  { name: 'Performance', icon: Gauge, count: 16, color: 'text-orange-500' },
  { name: 'Databases', icon: Database, count: 13, color: 'text-indigo-500' },
  { name: 'Distributed Systems', icon: Bug, count: 8, color: 'text-rose-500' },
];

export default function CategoriesPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Categories</h1>
        <p className="text-muted-foreground">
          Browse challenges by topic
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CATEGORIES.map((category) => (
          <Link key={category.name} href={`/categories/${category.name.toLowerCase().replace(/\s+/g, '-')}`}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg bg-muted ${category.color}`}>
                    <category.icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">{category.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      {category.count} challenges
                    </p>
                    <Badge variant="secondary">View Challenges</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
