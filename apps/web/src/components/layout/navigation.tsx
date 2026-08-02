'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/context';
import { Button } from '@/components/ui/button';
import { Menu, X, Bug, LogOut, User, Settings } from 'lucide-react';

export function Navigation() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <Bug className="h-6 w-6 text-primary" />
          <span>Bug Hunt</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/challenge/today" className="text-sm font-medium hover:text-primary transition-colors">
            Play
          </Link>
          <Link href="/leaderboard" className="text-sm font-medium hover:text-primary transition-colors">
            Leaderboard
          </Link>
          <Link href="/categories" className="text-sm font-medium hover:text-primary transition-colors">
            Categories
          </Link>
          <a 
            href="https://github.com/henrylee94/bug-hunt" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-sm font-medium hover:text-primary transition-colors"
          >
            GitHub
          </a>
        </nav>

        {/* Desktop Auth */}
        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors">
                Dashboard
              </Link>
              <div className="relative group">
                <button className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                </button>
                <div className="absolute right-0 top-full mt-2 w-48 bg-card border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <div className="p-2 border-b">
                    <p className="text-sm font-medium">{user?.profile?.displayName || user?.email}</p>
                    <p className="text-xs text-muted-foreground">{user?.profile?.displayName || user?.email}</p>
                  </div>
                  <div className="p-1">
                    <Link href="/profile" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent">
                      <User className="h-4 w-4" />
                      Profile
                    </Link>
                    <Link href="/settings" className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                    <button 
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent w-full text-left text-destructive"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Sign up</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 hover:bg-accent rounded-md"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-background">
          <nav className="container mx-auto px-4 py-4 flex flex-col gap-2">
            <Link 
              href="/challenge/today" 
              className="px-3 py-2 text-sm font-medium hover:bg-accent rounded-md"
              onClick={() => setMobileMenuOpen(false)}
            >
              Play
            </Link>
            <Link 
              href="/leaderboard" 
              className="px-3 py-2 text-sm font-medium hover:bg-accent rounded-md"
              onClick={() => setMobileMenuOpen(false)}
            >
              Leaderboard
            </Link>
            <Link 
              href="/categories" 
              className="px-3 py-2 text-sm font-medium hover:bg-accent rounded-md"
              onClick={() => setMobileMenuOpen(false)}
            >
              Categories
            </Link>
            
            {isAuthenticated ? (
              <>
                <div className="border-t my-2" />
                <Link 
                  href="/dashboard" 
                  className="px-3 py-2 text-sm font-medium hover:bg-accent rounded-md"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <Link 
                  href="/history" 
                  className="px-3 py-2 text-sm font-medium hover:bg-accent rounded-md"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  History
                </Link>
                <Link 
                  href="/badges" 
                  className="px-3 py-2 text-sm font-medium hover:bg-accent rounded-md"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Badges
                </Link>
                <button 
                  onClick={handleLogout}
                  className="px-3 py-2 text-sm font-medium text-destructive hover:bg-accent rounded-md text-left"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <div className="border-t my-2" />
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" className="w-full justify-start">Log in</Button>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">Sign up</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
