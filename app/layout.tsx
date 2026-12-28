import './globals.css';
import Providers from '@/components/Providers';
export const metadata = { title: 'LendLoop', description: 'Borrow what you need. Lend what you don’t.' };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
