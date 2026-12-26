import { ArrowUpRight } from "lucide-react";

interface NavbarProps {
  onFocusScanner: () => void;
}

export function Navbar({ onFocusScanner }: NavbarProps) {
  return (
    <header className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-6">
      <nav
        aria-label="Primary navigation"
        className="glass-nav mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2 sm:px-6"
      >
        <a href="#scanner" className="flex items-center gap-2.5 text-slate-950">
          <img src="/logo.svg" alt="YetiLens logo" className="h-7 w-7 rounded-lg" />
          <span className="font-sans text-sm font-semibold tracking-tight uppercase">
            YetiLens
          </span>
        </a>

        <div className="hidden items-center gap-7 md:flex">
          <a
            href="#scanner"
            className="mono-label text-xs text-slate-700 transition hover:text-slate-950"
          >
            Scanner
          </a>
          <a
            href="#checks"
            className="mono-label text-xs text-slate-700 transition hover:text-slate-950"
          >
            Checks
          </a>
          <a
            href="#lifecycle"
            className="mono-label text-xs text-slate-700 transition hover:text-slate-950"
          >
            Pipeline
          </a>
          <a
            href="#faq"
            className="mono-label text-xs text-slate-700 transition hover:text-slate-950"
          >
            FAQ
          </a>
          <a
            href="https://docs.sui.io/"
            target="_blank"
            rel="noreferrer"
            className="mono-label inline-flex items-center gap-1 text-xs text-slate-700 transition hover:text-slate-950"
          >
            Sui Docs
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <button
          type="button"
          onClick={onFocusScanner}
          className="rounded-full bg-slate-950 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 sm:px-5"
        >
          Scan Package
        </button>
      </nav>
    </header>
  );
}
