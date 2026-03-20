'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { PASSWORDS_DO_NOT_MATCH } from '@/app/messages';
import { AUTH_ROUTES, HOME_ENDPOINT, PROTECTED_ROUTES } from '@/lib/constants';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import LogoLink from './logo-link';
import { AuthAction, AuthType } from './types';

interface AuthFormProps {
  authType: AuthType;
  handleSubmit: AuthAction;
}

export default function AuthForm({ authType, handleSubmit }: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const isLogin = authType === AuthType.LOGIN;

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    if (!isLogin && password !== confirmPassword) {
      toast.error(PASSWORDS_DO_NOT_MATCH);
      setLoading(false);
      return;
    }

    const { result, error } = await handleSubmit({ email, password });

    if (error) {
      toast.error(error);
      setLoading(false);
      return;
    }

    toast.success(result);

    if (isLogin) {
      window.location.replace(PROTECTED_ROUTES.DASHBOARD);
      return;
    }

    router.push(HOME_ENDPOINT);
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <LogoLink className="mx-auto mb-4" />
          <CardTitle className="text-xl">
            {isLogin ? 'Sign in to your account' : 'Create your account'}
          </CardTitle>
          <CardDescription>
            {isLogin
              ? 'Enter your email and password to continue'
              : 'Sign up to start parsing resumes in minutes'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleFormSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isLogin && (
                  <Link
                    href={AUTH_ROUTES.FORGOT_PASSWORD}
                    className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground hover:text-foreground"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <Input
                id="password"
                type="password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isLogin ? 'current-password' : 'new-password'}
              />
            </div>
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </div>
            )}
          </CardContent>
          <CardFooter className="mt-4 flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <Spinner /> : authType}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {isLogin ? (
                <>
                  Don&apos;t have an account?{' '}
                  <Link
                    href={AUTH_ROUTES.SIGNUP}
                    className="text-primary hover:underline"
                  >
                    Sign up
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <Link
                    href={AUTH_ROUTES.LOGIN}
                    className="text-primary hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
