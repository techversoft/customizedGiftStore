export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function SessionLockLayout({ children }) {
  return <>{children}</>;
}
