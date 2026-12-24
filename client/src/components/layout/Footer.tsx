import Link from "next/link";

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-[#f6f6f4]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2">
              <img
                src="/images/messarea-logo.jpg"
                alt="messArea"
                className="h-7 w-7 rounded object-cover"
              />
              <span className="text-base font-bold text-[#141413]">
                messArea
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-5 text-xs font-medium text-slate-600">
              <Link href="/seats" className="hover:text-[#141413]">
                Explore Seats
              </Link>
              <Link href="/register?role=student" className="hover:text-[#141413]">
                Student Sign Up
              </Link>
              <Link href="/register?role=manager" className="hover:text-[#141413]">
                List Your Mess
              </Link>
              <Link href="/login" className="hover:text-[#141413]">
                Log In
              </Link>
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
              <img
                src="/images/sslcommerz-banner.jpg"
                alt="Supported SSLCommerz payment methods"
                className="h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} messArea</p>
          <p>Verified Student Residences &middot; Bangladesh</p>
        </div>
      </div>
    </footer>
  );
}
