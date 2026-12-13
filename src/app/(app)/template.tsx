// Re-mounts on every navigation, so the main panel fades in while the sidebar stays put.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
