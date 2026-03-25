import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  AUTH_ROUTES,
  AUTH_ROUTES_PREFIX,
  HOME_ENDPOINT,
  PROTECTED_ROUTES,
} from '@/lib/constants';

function refreshSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  return { supabase, getResponse: () => supabaseResponse };
}

function handleRedirects(
  request: NextRequest,
  user: { id: string } | null,
): NextResponse | null {
  const pathname = request.nextUrl.pathname;

  // Forward auth code from root to /auth/callback (Supabase redirects to site_url with ?code=)
  if (pathname === HOME_ENDPOINT && request.nextUrl.searchParams.has('code')) {
    const url = request.nextUrl.clone();
    url.pathname = AUTH_ROUTES.CALLBACK;
    return NextResponse.redirect(url);
  }

  // Redirect logged-in users away from auth pages (except callback and reset-password)
  if (
    user &&
    pathname.startsWith(AUTH_ROUTES_PREFIX) &&
    pathname !== AUTH_ROUTES.CALLBACK &&
    pathname !== AUTH_ROUTES.RESET_PASSWORD
  ) {
    const url = request.nextUrl.clone();
    url.pathname = PROTECTED_ROUTES.DASHBOARD;
    return NextResponse.redirect(url);
  }

  return null;
}

export async function updateSession(request: NextRequest) {
  const { supabase, getResponse } = refreshSession(request);

  // Refresh the session — do not remove this line
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirect = handleRedirects(request, user);
  if (redirect) {
    return redirect;
  }

  return getResponse();
}
