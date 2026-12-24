import Link from "next/link";

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-[#f6f6f4]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2">
              <img
                src="/images/messarea-logo.jpg"
                alt="messArea"
                className="h-7 w-7 rounded object-cover"
              />
              <span className="text-base font-bold tracking-tight text-[#141413]">
                messArea
              </span>
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-600">
              Verified student mess and hostel seats across Bangladesh.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#141413]">Explore</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/seats" className="hover:text-[#141413] hover:underline">
                  All Seats
                </Link>
              </li>
              <li>
                <Link
                  href="/seats?area=Dhanmondi"
                  className="hover:text-[#141413] hover:underline"
                >
                  Dhanmondi
                </Link>
              </li>
              <li>
                <Link
                  href="/seats?area=Mirpur"
                  className="hover:text-[#141413] hover:underline"
                >
                  Mirpur
                </Link>
              </li>
              <li>
                <Link
                  href="/seats?area=Uttara"
                  className="hover:text-[#141413] hover:underline"
                >
                  Uttara
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#141413]">Hosting</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link
                  href="/register?role=manager"
                  className="hover:text-[#141413] hover:underline"
                >
                  List your mess
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/manager"
                  className="hover:text-[#141413] hover:underline"
                >
                  Manager workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/student"
                  className="hover:text-[#141413] hover:underline"
                >
                  Student bookings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#141413]">Account</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/login" className="hover:text-[#141413] hover:underline">
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#141413] hover:underline">
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>&copy; {new Date().getFullYear()} messArea</span>
            <span>&middot;</span>
            <span>Bangladesh</span>
            <span>&middot;</span>
            <span>Verified BDT Payments</span>
          </div>

          <div className="w-fit max-w-full overflow-hidden rounded-md border border-slate-200 bg-white px-2.5 py-1.5">
            <img
              src="/images/sslcommerz-banner.jpg"
              alt="Supported SSLCommerz payment methods"
              className="h-10 w-auto object-contain"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
