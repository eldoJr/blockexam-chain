import React, { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './header';
import { Sidebar } from './sidebar';
import { Footer } from './footer';
import { useReveal } from '../../lib/motion';

interface AppLayoutProps {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** Shell for signed-in pages: fixed charcoal sidebar, sticky header, one entrance per page. */
export const AppLayout: React.FC<AppLayoutProps> = ({ title, description, actions, children }) => {
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useReveal(mainRef, [pathname]);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="fixed inset-y-0 left-0 z-20">
        <Sidebar />
      </div>

      <div className="pl-60 min-h-screen flex flex-col">
        <div className="sticky top-0 z-10">
          <Header />
        </div>

        <main ref={mainRef} className="flex-1 w-full max-w-[1520px] px-s5 pt-s5 pb-s5">
          <div data-reveal className="mb-s4 flex items-end justify-between gap-s4">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-ink">{title}</h1>
              {description && <p className="mt-s1 text-sm text-ink-2">{description}</p>}
            </div>
            {actions && <div className="flex items-center gap-s2 shrink-0">{actions}</div>}
          </div>
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
};

export default AppLayout;
