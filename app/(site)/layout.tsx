import { ChatWidget } from '@/components/chat-widget';
import { SiteFooter } from '@/components/site-footer';
import { TabBar } from '@/components/site-nav';

// Layout halaman tamu. Navbar dipasang tiap halaman di dalam hero fotonya (SiteHeader).
export default function SiteLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="pb-28 md:pb-0">
      {children}
      <SiteFooter />
      <TabBar />
      <ChatWidget />
    </div>
  );
}
