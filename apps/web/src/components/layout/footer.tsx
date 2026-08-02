'use client';

import React from 'react';
import Link from 'next/link';
import { Bug, ExternalLink } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <Bug className="h-6 w-6 text-primary" />
              <span>Bug Hunt</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Can you spot the bug? One production-style coding problem every day.
            </p>
          </div>

          {/* Product */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">Product</h4>
            <nav className="flex flex-col gap-2">
              <Link href="/challenge/today" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Play Today
              </Link>
              <Link href="/leaderboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Leaderboard
              </Link>
              <Link href="/categories" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Categories
              </Link>
            </nav>
          </div>

          {/* Account */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">Account</h4>
            <nav className="flex flex-col gap-2">
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Log in
              </Link>
              <Link href="/register" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Sign up
              </Link>
              <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Dashboard
              </Link>
            </nav>
          </div>

          {/* Engineering */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">Engineering</h4>
            <nav className="flex flex-col gap-2">
              <a 
                href="https://github.com/henrylee94/bug-hunt" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                GitHub
              </a>
              <Link href="/docs/architecture" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Architecture
              </Link>
              <Link href="/docs/api" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                API Docs
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Bug Hunt. Built with Next.js, NestJS, and PostgreSQL.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/docs/security" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Security
            </Link>
            <Link href="/docs/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
