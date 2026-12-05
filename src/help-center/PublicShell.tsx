import { useState } from 'react';
import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { BreadBrand } from './BreadBrand';
import { HeaderSearch } from './HeaderSearch';
import { ASK_ENABLED } from './askFlag';
import { CONTACT_SUPPORT_URL } from './links';
import type { PublicRoute } from './publicRoute';

export function PublicShell({ active, children }: { active: PublicRoute; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = <>
    <a href="/" aria-current={active === 'help' ? 'page' : undefined}>Help Center</a>
    <a href="/topics" aria-current={active === 'topics' ? 'page' : undefined}>All topics</a>
    {/* Not on the contact form itself, where it would lead back to the same form. */}
    {active !== 'contact' ? <a className="public-feedback-link" href={CONTACT_SUPPORT_URL}>Send feedback</a> : null}
  </>;
  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <a className="help-center-brand public-brand" href="/" aria-label="Bread Wallet Help Center home"><BreadBrand /><span className="help-center-visually-hidden">Bread Wallet</span></a>
          <div className="public-header-actions">
          <nav className="public-nav" aria-label="Primary navigation">{links}</nav>
          {/* The assistant is mounted on the Help Center pages only, not on All topics or the contact form. */}
          <HeaderSearch askAvailable={ASK_ENABLED && active === 'help'} />
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild><button type="button" className="public-menu-trigger" aria-label="Open site navigation"><Menu aria-hidden="true" /></button></Dialog.Trigger>
            <Dialog.Portal><Dialog.Overlay className="public-menu-overlay" /><Dialog.Content className="public-menu-content" aria-describedby={undefined}><div className="help-drawer-heading"><Dialog.Title>Help Center</Dialog.Title><Dialog.Close asChild><button type="button" className="help-drawer-close" aria-label="Close site navigation"><X aria-hidden="true" /></button></Dialog.Close></div><nav aria-label="Site navigation" onClick={() => setMenuOpen(false)}>{links}</nav></Dialog.Content></Dialog.Portal>
          </Dialog.Root>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
