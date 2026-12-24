import Link from "next/link";

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/images/messarea-logo.jpg"
                alt="messArea logo"
                className="h-8 w-8 rounded-md border border-neutral-200 object-cover"
              />
              <span className="text-base font-bold text-neutral-950">
                messArea
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Multi-tenant student mess and hostel seat booking platform with
              verified residences and server-verified SSLCommerz BDT payments.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-semibold text-neutral-900">Platform</p>
              <ul className="mt-2 space-y-1.5 text-neutral-600">
                <li>
                  <Link href="/seats" className="hover:text-neutral-950">
                    Browse Seats
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-neutral-950">
                    Student Sign Up
                  </Link>
                </li>
                <li>
                  <Link href="/register?role=manager" className="hover:text-neutral-950">
                    List Your Mess
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-neutral-900">Account</p>
              <ul className="mt-2 space-y-1.5 text-neutral-600">
                <li>
                  <Link href="/login" className="hover:text-neutral-950">
                    Log In
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/student" className="hover:text-neutral-950">
                    Student Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/manager" className="hover:text-neutral-950">
                    Manager Dashboard
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-neutral-900">
              Verified Payments via SSLCommerz
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Pay safely with bKash, Nagad, Rocket, cards, and local banks in BDT.
            </p>
            <div className="mt-3 overflow-hidden rounded-lg border border-neutral-200 bg-white p-2">
              <img
                src="/images/sslcommerz-banner.jpg"
                alt="Supported SSLCommerz payment methods including Visa, Mastercard, bKash, Nagad, Rocket"
                className="h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-neutral-200 pt-6 text-xs text-neutral-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} messArea. All rights reserved.</p>
          <p>Built with Next.js, Express, PostgreSQL &amp; SSLCommerz Sandbox.</p>
        </div>
      </div>
    </footer>
  );
}
