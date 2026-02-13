import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-cream-50 p-8">
      <div className="max-w-md text-center">
        <h1 className="font-playfair text-5xl font-bold text-charcoal-900">
          Homestead
        </h1>
        <p className="mt-4 text-lg text-charcoal-600">
          Elegant home management for the modern household
        </p>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="rounded-lg bg-charcoal-900 px-8 py-3 font-medium text-cream-50 transition-colors hover:bg-charcoal-800"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="rounded-lg border-2 border-charcoal-900 px-8 py-3 font-medium text-charcoal-900 transition-colors hover:bg-charcoal-100"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-2 gap-6 text-left sm:grid-cols-3">
          <div>
            <h3 className="font-semibold text-charcoal-900">Tasks</h3>
            <p className="mt-1 text-sm text-charcoal-600">
              Track household chores and to-dos
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-charcoal-900">Calendar</h3>
            <p className="mt-1 text-sm text-charcoal-600">
              Schedule events and reminders
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-charcoal-900">Documents</h3>
            <p className="mt-1 text-sm text-charcoal-600">
              Store important files safely
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-charcoal-900">Maintenance</h3>
            <p className="mt-1 text-sm text-charcoal-600">
              Track home repairs and upkeep
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-charcoal-900">Members</h3>
            <p className="mt-1 text-sm text-charcoal-600">
              Manage household members
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-charcoal-900">Notifications</h3>
            <p className="mt-1 text-sm text-charcoal-600">
              Stay updated on activities
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
