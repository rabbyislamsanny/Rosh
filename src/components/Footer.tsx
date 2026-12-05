import { Link } from 'react-router-dom';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import type { WebsiteSettings } from '../types';

interface FooterProps {
  settings: WebsiteSettings;
  onOrderClick?: () => void;
}

export function Footer({ settings, onOrderClick }: FooterProps) {
  const cleanWhatsapp = (settings.whatsapp_number || '8801700000000').replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${cleanWhatsapp}`;

  return (
    <>
      <footer className="bg-[#56351E] text-[#FFF8ED] border-t border-[#56351E]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
              <span>{settings.brand_name_bn}</span>
              <span className="text-[#D6A64F] font-serif-en font-semibold">
                {settings.brand_name_en}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#FFF8ED]/80 max-w-sm">
              {settings.footer_description}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#D6A64F] mb-3">দ্রুত লিংক</h3>
            <ul className="space-y-2 text-sm text-[#FFF8ED]/85">
              <li>
                <a href="/#products" className="hover:text-[#D6A64F] transition-colors">
                  আমাদের পণ্যসমূহ
                </a>
              </li>
              <li>
                <a href="/#about" className="hover:text-[#D6A64F] transition-colors">
                  আমাদের গল্প ও ঐতিহ্য
                </a>
              </li>
              <li>
                <a href="/#process" className="hover:text-[#D6A64F] transition-colors">
                  গুড় তৈরির প্রক্রিয়া
                </a>
              </li>
              <li>
                <a href="/#faq" className="hover:text-[#D6A64F] transition-colors">
                  সাধারণ প্রশ্নোত্তর
                </a>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#D6A64F] transition-colors">
                  অ্যাডমিন পোর্টাল
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#D6A64F] mb-3">যোগাযোগ ও সোশ্যাল</h3>
            <div className="space-y-2 text-sm text-[#FFF8ED]/85">
              <p>ফোন: {settings.business_phone}</p>
              <p>ঠিকানা: {settings.business_address}</p>
              <div className="flex items-center gap-4 pt-2">
                {settings.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-[#D6A64F]"
                  >
                    Facebook
                  </a>
                )}
                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-[#D6A64F]"
                  >
                    Instagram
                  </a>
                )}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-[#D6A64F]"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#FFF8ED]/15">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 md:pr-68 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#FFF8ED]/70">
            <p>{settings.copyright_text}</p>
            <p>বাংলাদেশের ঐতিহ্যবাহী খেজুরের গুড়</p>
          </div>
        </div>
      </footer>

      {/* Desktop Floating WhatsApp + Order CTA */}
      <div className="hidden md:flex fixed bottom-5 right-5 z-40 items-center gap-3 no-print">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="হোয়াটসঅ্যাপে যোগাযোগ করুন"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#244D35] text-[#FFF8ED] text-sm font-semibold shadow-lg hover:bg-[#1B3B28] transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>হোয়াটসঅ্যাপ</span>
        </a>
        {onOrderClick && (
          <button
            type="button"
            onClick={onOrderClick}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#56351E] text-[#FFF8ED] text-sm font-semibold shadow-lg hover:bg-[#3F2615] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#D6A64F]" />
            <span>অর্ডার করুন</span>
          </button>
        )}
      </div>

      {/* Mobile Compact Bottom Action Bar (48px height, well below 15% cap) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 h-12 bg-[#FFF8ED]/95 backdrop-blur-sm border-t border-[#E8D9C5] px-3 flex items-center justify-between gap-2 no-print">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#244D35] text-[#244D35] text-xs font-semibold"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>হোয়াটসঅ্যাপ</span>
        </a>
        <button
          type="button"
          onClick={() => {
            if (onOrderClick) onOrderClick();
            else document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="flex-[1.5] h-9 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#244D35] text-[#FFF8ED] text-xs font-semibold"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>এখনই অর্ডার করুন</span>
        </button>
      </div>
    </>
  );
}
