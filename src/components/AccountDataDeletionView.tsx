import React from 'react';
import Link from 'next/link';
import DeletionRequestForm from '@/components/DeletionRequestForm';

type AccountDataDeletionViewProps = {
  mode: 'account' | 'data';
};

export default function AccountDataDeletionView({
  mode,
}: AccountDataDeletionViewProps) {
  const isDataOnly = mode === 'data';

  return (
    <div className="min-h-screen bg-[color:var(--surface)] text-[color:var(--ink)] font-sans flex flex-col">
      <main className="flex-1 max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-orange-600">
            Sadhak App &bull; Data Privacy &amp; Safety
          </span>
          <h1 className="text-3xl sm:text-4xl font-light text-[color:var(--ink)]">
            {isDataOnly ? (
              <>
                Sadhak App <span className="font-semibold">Data Deletion Request</span>
              </>
            ) : (
              <>
                Sadhak App <span className="font-semibold">Account &amp; Data Deletion</span>
              </>
            )}
          </h1>
          <p className="text-sm text-[color:var(--muted)] font-light max-w-2xl mx-auto">
            Official account deletion and personal data erasure portal for the{' '}
            <strong className="font-semibold text-[color:var(--ink)]">Sadhak</strong>{' '}
            mobile application (Google Play package{' '}
            <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-[color:var(--border)]">
              org.sahajayoga.telangana
            </code>
            ), published on Google Play by{' '}
            <strong className="font-semibold text-[color:var(--ink)]">
              Pranav Vallabhaneni
            </strong>{' '}
            in coordination with{' '}
            <strong className="font-semibold text-[color:var(--ink)]">
              Sahaja Yoga Telangana Trust
            </strong>
            .
          </p>
        </div>

        {/* Google Play Entity Identification Card */}
        <section
          aria-label="Application and Developer Information"
          className="bg-white border border-[color:var(--border)] rounded-2xl p-5 sm:p-6 shadow-sm"
        >
          <div className="text-[11px] font-bold uppercase tracking-widest text-orange-600 mb-3">
            Verified Google Play Store App &amp; Developer Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted)] font-semibold">
                App Name
              </div>
              <div className="font-semibold text-[color:var(--ink)] mt-0.5">Sadhak</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted)] font-semibold">
                Developer Name
              </div>
              <div className="font-semibold text-[color:var(--ink)] mt-0.5">
                Pranav Vallabhaneni
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted)] font-semibold">
                Organization / Publisher
              </div>
              <div className="font-semibold text-[color:var(--ink)] mt-0.5">
                Sahaja Yoga Telangana Trust
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted)] font-semibold">
                Android Package ID
              </div>
              <div className="font-mono text-[11px] text-[color:var(--ink)] mt-0.5">
                org.sahajayoga.telangana
              </div>
            </div>
          </div>
        </section>

        <div className="grid md:grid-cols-2 gap-8 items-start">
          {/* Interactive Deletion Form Card */}
          <div className="bg-white border border-[color:var(--border)] rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
            <div className="border-b border-[color:var(--border)] pb-3">
              <h2 className="text-base font-semibold">
                Submit Account or Data Deletion Request
              </h2>
              <p className="text-xs text-[color:var(--muted)] mt-1">
                You may request full deletion of your Sadhak account and associated data, or
                delete specific personal data categories without closing your account.
              </p>
            </div>

            <DeletionRequestForm defaultType={mode} />
          </div>

          {/* Steps, Data Types Deleted & Retention Policy Card */}
          <div className="bg-white border border-[color:var(--border)] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div>
              <h2 className="text-base font-semibold border-b border-[color:var(--border)] pb-2 mb-3">
                How to Request Deletion (Sadhak App)
              </h2>
              <ol className="list-decimal pl-5 space-y-2 text-xs text-[color:var(--ink)] leading-relaxed">
                <li>
                  <strong>From the Sadhak Android / iOS app:</strong> Open{' '}
                  <span className="font-medium">Profile &rarr; Legal &rarr; Delete Account</span>{' '}
                  to open this portal directly.
                </li>
                <li>
                  <strong>Online form:</strong> Choose{' '}
                  <em>Delete Entire Account</em> or <em>Delete Specific Data Only</em> on this page,
                  enter your registered email or phone number, and submit.
                </li>
                <li>
                  <strong>By email:</strong> Send a request from your registered address to{' '}
                  <a
                    href="mailto:sahajogtelangana@gmail.com?subject=Sadhak%20(org.sahajayoga.telangana)%20Account%20%2F%20Data%20Deletion%20Request"
                    className="text-orange-600 font-semibold underline"
                  >
                    sahajogtelangana@gmail.com
                  </a>{' '}
                  mentioning your registered name and phone/email.
                </li>
              </ol>
            </div>

            <div className="space-y-3 text-xs text-[color:var(--muted)] leading-relaxed">
              <h3 className="text-sm font-semibold text-[color:var(--ink)] border-b border-[color:var(--border)] pb-1.5">
                Data Deleted vs. Data Retained &amp; Retention Period
              </h3>
              <p>
                Upon verification (within <strong>48 hours</strong>, and full erasure completed within{' '}
                <strong>30 days</strong>), the following Sadhak data is permanently deleted:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[color:var(--ink)]">
                <li>User account profile (Full Name, Email, Mobile Phone Number, Date of Birth, City, State, Preferred Language).</li>
                <li>Volunteer profile credentials, Yuva Connect profile, mentorship requests, and seeker follow-up notes/assignments.</li>
                <li>Event registrations, RSVPs, mobile authentication tokens, and push notification device tokens.</li>
              </ul>
              <p className="text-[11px] bg-zinc-50 border border-[color:var(--border)] rounded-xl p-3 text-[color:var(--ink)]">
                <strong>Retention &amp; Exceptions:</strong> Once processed, we do not retain personal
                account profiles, contact details, or location data. Minimum event payment/receipt
                ledger records (if an event fee was paid via UPI) may be retained solely in
                anonymized statutory trust accounting records for up to 7 years as required by
                applicable tax/trust compliance regulations.
              </p>
            </div>

            <div className="p-4 bg-[color:var(--surface)] border border-[color:var(--border)] rounded-xl space-y-1.5">
              <span className="text-[11px] font-bold text-orange-600 uppercase block tracking-wider">
                Direct Privacy Contact (Pranav Vallabhaneni / Sahaja Yoga Telangana Trust)
              </span>
              <p className="text-[11px] text-[color:var(--muted)]">
                Email our privacy &amp; support team directly:
              </p>
              <a
                href="mailto:sahajogtelangana@gmail.com?subject=Sadhak%20App%20Data%20Deletion%20Request"
                className="text-xs font-bold text-orange-600 hover:underline block"
              >
                sahajogtelangana@gmail.com
              </a>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-[color:var(--border)] py-8 px-8 bg-white mt-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 text-xs text-[color:var(--muted)]">
          <div>
            &copy; 2026 Sadhak App (Pranav Vallabhaneni &bull; Sahaja Yoga Telangana Trust). All Rights Reserved.
          </div>
          <div className="flex gap-6">
            <Link href="/" className="hover:text-orange-600 transition-colors">
              Home
            </Link>
            <Link href="/privacy-policy" className="hover:text-orange-600 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/delete-account" className="hover:text-orange-600 transition-colors">
              Account Deletion
            </Link>
            <Link href="/delete-data" className="hover:text-orange-600 transition-colors">
              Data Deletion
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
