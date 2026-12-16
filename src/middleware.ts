import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token =
    request.cookies.get('auth_token')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '') ||
    null;

  const publicRoutes = ['/auth'];
  const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route));

  const privateRoutes = [
    '/dashboard',
    '/check-in',
    '/insights',
    '/categories',
    '/transactions',
    '/recurring-transactions',
    '/overtime',
    '/profile',
    '/accounts',
    '/card-bills',
  ];
  const isPrivateRoute = privateRoutes.some((route) => pathname.startsWith(route));

  if (!token && isPrivateRoute) {
    const authUrl = new URL('/auth', request.url);
    authUrl.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(authUrl);
  }

  if (token && isPublicRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  if (token && pathname === '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  if (!token && pathname === '/') {
    return NextResponse.redirect(new URL('/auth', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
