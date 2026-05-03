import "./globals.css";

export const metadata = {
  title: "Boodmo FBB Tracker",
  description: "Track Fulfilled-by-Boodmo parts inventory for Maruti Gypsy and Skoda Octavia",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
