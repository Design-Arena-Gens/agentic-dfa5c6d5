export const metadata = {
  title: "Best Forex Scanner",
  description: "Fast forex scanner with top movers, volatility, RSI, and sparklines.",
};

import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
