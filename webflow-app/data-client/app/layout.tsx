// Minimal root layout. The data-client serves API routes + a small
// install-landing UI; the real UX lives in the Designer Extension.
export const metadata = {
  title: "Signalor for Webflow",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
