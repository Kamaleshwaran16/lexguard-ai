'use client';

import * as React from 'react';
import Link from 'next/link';
import { signupAction } from '@/app/auth/actions';
import { APP_CONFIG } from '@/config/app';
import { Shield, AlertTriangle, ArrowRight, UserPlus, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

export default function SignupPage() {
  const [state, formAction, isPending] = React.useActionState(signupAction, null);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 items-center justify-center text-blue-400 mb-2">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">{APP_CONFIG.name}</h1>
          <p className="text-xs text-blue-400 font-medium">{APP_CONFIG.tagline}</p>
        </div>

        {/* Signup Form Card */}
        <Card className="bg-slate-900/80 border-slate-800 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-center">Create your Reviewer Account</CardTitle>
            <CardDescription className="text-center">
              Register to create your tenant organization and access AI contract review tools.
            </CardDescription>
          </CardHeader>

          <form action={formAction}>
            <CardContent className="space-y-4">
              {state?.error && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{state.error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="fullName">
                  Full Name
                </label>
                <Input
                  id="fullName"
                  name="fullName"
                  type="text"
                  placeholder="Jane Doe"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="email">
                  Work Email Address
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="reviewer@organization.com"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="password">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />
                <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                  <CheckCircle2 className="w-3 h-3 text-slate-500" />
                  <span>Minimum 8 characters long</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />
              </div>

              <Button variant="primary" size="lg" className="w-full" disabled={isPending}>
                <UserPlus className="w-4 h-4 mr-1.5" />
                <span>{isPending ? 'Creating Account...' : 'Create Account'}</span>
                {!isPending && <ArrowRight className="w-4 h-4 ml-1" />}
              </Button>
            </CardContent>
          </form>

          <CardFooter className="flex justify-center border-t border-slate-800 text-xs text-slate-400">
            <span>Already have an account?</span>
            <Link href="/login" className="ml-1.5 font-semibold text-blue-400 hover:underline">
              Sign In
            </Link>
          </CardFooter>
        </Card>

        {/* Legal Disclaimer */}
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 text-center flex items-center justify-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{APP_CONFIG.positioning.disclaimerText}</span>
        </div>
      </div>
    </div>
  );
}
