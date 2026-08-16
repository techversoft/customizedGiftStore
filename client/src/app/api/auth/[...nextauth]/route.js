import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import axios from 'axios';

const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          const { data } = await axios.post(`${backendUrl}/auth/login`, {
            email: credentials.email,
            password: credentials.password,
          });

          if (data && data.token) {
            return {
              id: data._id,
              name: data.name,
              email: data.email,
              role: data.role,
              token: data.token,
              phoneNumber: data.phoneNumber,
            };
          }
          return null;
        } catch (error) {
          throw new Error(error.response?.data?.message || 'Invalid email or password.');
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, trigger, session }) {
      if (user) {
        token.id = user._id || user.id;
        token.role = user.role;
        token.token = user.token;
        token.sellerApproved = user.sellerApproved;
        token.phoneNumber = user.phoneNumber;
      }
      
      if (trigger === 'update' && session?.user) {
        token.name = session.user.name;
        token.email = session.user.email;
        token.phoneNumber = session.user.phoneNumber;
      }
      
      if (account && account.provider === 'google') {
        try {
          const { data } = await axios.post(`${backendUrl}/auth/google-login`, {
            name: token.name,
            email: token.email,
            googleId: account.providerAccountId,
          });
          
          token.id = data._id;
          token.role = data.role;
          token.token = data.token;
          token.sellerApproved = data.sellerApproved;
          token.phoneNumber = data.phoneNumber;
        } catch (error) {
          // Sync error handling
        }
      }
      
      return token;
    },
    async session({ session, token }) {
      if (token) {
        if (!session.user) session.user = {};
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.token = token.token;
        session.user.sellerApproved = token.sellerApproved;
        session.user.phoneNumber = token.phoneNumber;
      }
      return session;
    },
    // Prevent NextAuth from appending ?callbackUrl to /admin/login
    async redirect({ url, baseUrl }) {
      // If redirecting to admin login, strip any callbackUrl to avoid loops
      if (url.includes('/admin/login')) return `${baseUrl}/admin/login`;
      // Allow relative URLs
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      // Allow same-origin URLs
      if (url.startsWith(baseUrl)) return url;
      return baseUrl;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
