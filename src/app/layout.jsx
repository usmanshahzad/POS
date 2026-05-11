import './globals.css';
import Providers from './providers';

export const metadata = {
  title: 'SwiftPOS — Point of Sale System',
  description: 'Professional POS System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
