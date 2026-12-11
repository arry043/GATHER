import Link from 'next/link';
import { APP_NAME, APP_TAGLINE } from '@gather/shared';

export function PublicFooter() {
  return (
    <footer className="w-full border-t border-hairline bg-paper-white py-s40">
      <div className="max-w-container mx-auto px-s16 sm:px-s32 flex flex-col sm:flex-row items-center justify-between gap-s16">
        <span className="font-body text-body-md font-medium text-ink-black">{APP_NAME}</span>
        <p className="font-label text-label-sm text-slate-gray text-center sm:text-left">
          {APP_TAGLINE}
        </p>
        <div className="flex items-center gap-s24 font-label text-label-sm text-slate-gray">
          <Link
            href="/about"
            className="hover:text-ink-black transition-colors duration-state-change"
          >
            About
          </Link>
          <Link
            href="/dashboard"
            className="hover:text-ink-black transition-colors duration-state-change"
          >
            Org Shell
          </Link>
          <Link
            href="/admin"
            className="hover:text-ink-black transition-colors duration-state-change"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
