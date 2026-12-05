import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  brandNameBn: string;
  onOrderClick?: () => void;
}

export function Header({ brandNameBn, onOrderClick }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOrderNow = () => {
    setMobileMenuOpen(false);
    if (onOrderClick) {
      onOrderClick();
      return;
    }
    handleSectionLink('checkout');
  };

  return (
    <header className="md:sticky md:top-0 z-40 bg-[#FFF8ED]/95 backdrop-blur-sm border-b border-[#E8D9C5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#56351E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244D35]"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="14" cy="14" r="13" fill="#56351E" />
            <path
              d="M14 6.5C11.2 10.2 9.2 13.4 9.2 16.5C9.2 19.2 11.35 21.3 14 21.3C16.65 21.3 18.8 19.2 18.8 16.5C18.8 13.4 16.8 10.2 14 6.5Z"
              fill="#D6A64F"
            />
          </svg>
          <span>{brandNameBn || 'রস ফ্যাক্টরি'}</span>
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-7 text-[15px] font-medium text-[#56351E]/85"
        >
          <button
            type="button"
            onClick={() => handleSectionLink('top')}
            className="hover:text-[#244D35] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            হোম
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('products')}
            className="hover:text-[#244D35] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            আমাদের পণ্য
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('about')}
            className="hover:text-[#244D35] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            আমাদের সম্পর্কে
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('contact')}
            className="hover:text-[#244D35] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            যোগাযোগ
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOrderNow}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] bg-[#244D35] hover:bg-[#1B3B28] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244D35]"
          >
            এখনই অর্ডার করুন
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E8D9C5] text-[#56351E] hover:bg-[#FAF0DF] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FFF8ED] border-t border-[#E8D9C5] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleSectionLink('top')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-[#56351E] hover:bg-[#FAF0DF]"
          >
            হোম
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('products')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-[#56351E] hover:bg-[#FAF0DF]"
          >
            আমাদের পণ্য
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('about')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-[#56351E] hover:bg-[#FAF0DF]"
          >
            আমাদের সম্পর্কে
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('contact')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-[#56351E] hover:bg-[#FAF0DF]"
          >
            যোগাযোগ
          </button>
          <button
            type="button"
            onClick={handleOrderNow}
            className="w-full mt-2 px-4 py-3 text-center text-sm font-semibold text-[#FFF8ED] bg-[#244D35] rounded-lg"
          >
            এখনই অর্ডার করুন
          </button>
        </div>
      )}
    </header>
  );
}
