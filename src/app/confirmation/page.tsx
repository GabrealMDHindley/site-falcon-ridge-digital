import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Reveal from "@/components/Reveal";
import VimeoEmbed from "@/components/VimeoEmbed";
import BookedTracker from "@/components/BookedTracker";
import { BOOKED_COOKIE } from "@/lib/booking";
import { confirmationVideo, site } from "@/data/site";

export const metadata: Metadata = {
  title: "You're Booked",
  robots: { index: false, follow: false },
};

const whatsNext = [
  {
    title: "A Google Calendar invite",
    body: "It's on its way to your inbox now. Accept it so the call is saved on your calendar.",
  },
  {
    title: "A text and an email from our team",
    body: "The Falcon Ridge Digital team will confirm your time by text and email, so you know exactly who to expect.",
  },
  {
    title: "A few friendly reminders",
    body: "We'll send you a couple of reminders before the call so it doesn't sneak up on you.",
  },
];

// Reached right after a booking (the /api/book cookie). Without it, visitors
// go back to the calendar. ?preview=1 shows the page for review only and
// fires no conversion.
export default async function ConfirmationPage({ searchParams }: PageProps<"/confirmation">) {
  const params = await searchParams;
  const preview = params.preview === "1";
  const cookieStore = await cookies();
  if (!preview && !cookieStore.get(BOOKED_COOKIE)?.value) {
    redirect("/#book");
  }

  return (
    <section className="px-6 pb-24 pt-36 sm:px-8 md:pb-32">
      {!preview && <BookedTracker />}
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-3xl text-ground">
            &#10003;
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-accent-deep">You&rsquo;re booked</p>
          <h1 className="mt-4 text-balance font-display text-4xl font-medium leading-tight sm:text-5xl">
            Your Free Strategy Call is confirmed.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-balance text-lg text-ink-dim">
            Thanks for booking a time with us. The whole Falcon Ridge Digital team is looking forward to meeting you and
            hearing about your park. We&rsquo;ll come ready with ideas.
          </p>
        </Reveal>

        {confirmationVideo.vimeoId && (
          <Reveal className="mt-12" delay={0.1}>
            <VimeoEmbed vimeoId={confirmationVideo.vimeoId} title={confirmationVideo.title} />
          </Reveal>
        )}

        <Reveal delay={0.15}>
          <div className="glass-card mt-12 p-6 text-left sm:p-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">What happens next</p>
            <ul className="mt-5 space-y-5">
              {whatsNext.map((w, i) => (
                <li key={w.title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/40 font-mono text-sm font-bold text-accent">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-display text-lg font-semibold">{w.title}</p>
                    <p className="mt-1 text-ink-dim">{w.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal delay={0.2}>
          <p className="mt-10 text-ink-dim">
            Can&rsquo;t find the invite? Check your spam or promotions folder. Need a different time? Just reply to our
            text or email, or call{" "}
            <a href={site.phoneHref} className="text-accent underline">
              {site.phone}
            </a>
            .
          </p>
          <p className="mt-6 font-display text-xl">See you soon.</p>
        </Reveal>
      </div>
    </section>
  );
}
