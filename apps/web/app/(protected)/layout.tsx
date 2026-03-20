import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AUTH_ROUTES } from '@/lib/constants';

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  return <>{children}</>;
}
