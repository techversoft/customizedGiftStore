export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/seller/',
        '/dashboard/',
        '/cart',
        '/checkout',
        '/login',
        '/signup',
        '/register',
        '/api/',
        '/api/auth/',
        '/session-lock',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
