import Link from "next/link";

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-[#f6f6f4]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {/* Tier 1: Balanced 4-Column Sitemap */}
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2">
              <img
                src="/images/messarea-logo.jpg"
                alt="messArea"
                className="h-8 w-8 rounded-md object-cover"
              />
              <span className="text-base font-bold tracking-tight text-[#141413]">
                messArea
              </span>
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-600">
              Verified student mess and hostel seats across Bangladesh with
              transparent monthly rent and instant online booking.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Dhaka, Bangladesh &middot; support@messarea.com
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#141413]">
              Discover
            </p>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
              <li>
                <Link href="/seats" className="hover:text-[#141413] hover:underline">
                  All Verified Seats
                </Link>
              </li>
              <li>
                <Link
                  href="/seats?area=Dhanmondi"
                  className="hover:text-[#141413] hover:underline"
                >
                  Seats in Dhanmondi
                </Link>
              </li>
              <li>
                <Link
                  href="/seats?area=Mirpur"
                  className="hover:text-[#141413] hover:underline"
                >
                  Seats in Mirpur
                </Link>
              </li>
              <li>
                <Link
                  href="/seats?area=Uttara"
                  className="hover:text-[#141413] hover:underline"
                >
                  Seats in Uttara
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#141413]">
              For Students
            </p>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
              <li>
                <Link
                  href="/seats?availableOnly=true"
                  className="hover:text-[#141413] hover:underline"
                >
                  Available Right Now
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/student"
                  className="hover:text-[#141413] hover:underline"
                >
                  My Bookings &amp; Receipts
                </Link>
              </li>
              <li>
                <Link
                  href="/register?role=student"
                  className="hover:text-[#141413] hover:underline"
                >
                  Student Sign Up
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#141413] hover:underline">
                  Student Log In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#141413]">
              For Hostels
            </p>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
              <li>
                <Link
                  href="/register?role=manager"
                  className="hover:text-[#141413] hover:underline"
                >
                  List Your Mess
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/manager"
                  className="hover:text-[#141413] hover:underline"
                >
                  Manager Workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/notifications"
                  className="hover:text-[#141413] hover:underline"
                >
                  Notifications
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/admin"
                  className="hover:text-[#141413] hover:underline"
                >
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Tier 2: Dedicated SSLCommerz Payment Trust Strip */}
        <div className="mt-10 border-t border-slate-200 pt-7">
          <div className="flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f766e]">
                Verified Payments
              </p>
              <p className="mt-1 text-sm font-semibold text-[#141413]">
                Pay securely with SSLCommerz
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Supports bKash, Nagad, Rocket, Upay, Visa, Mastercard &amp; 30+
                local banks in BDT.
              </p>
            </div>

            <div className="w-full max-w-[460px] shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-white p-1">
              <img
                src="/images/sslcommerz-banner.jpg"
                alt="Supported SSLCommerz payment methods including Visa, Mastercard, bKash, Nagad, and Rocket"
                className="h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>

        {/* Tier 3: Bottom Bar */}
        <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} messArea &middot; All rights reserved.</p>
          <p>Bangladesh &middot; BDT (&#2547;)</p>
        </div>
      </div>
    </footer>
  );
}
