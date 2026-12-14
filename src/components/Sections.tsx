import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import CtaButton from "./CtaButton";
import { faqs, offer, ownersMath, problem, proof, steps } from "@/data/site";

const card = "glass-card h-full p-6 sm:p-7";

export function Problem() {
  return (
    <section className="relative overflow-x-clip border-b border-white/5 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <SectionHeading eyebrow={problem.eyebrow} title={problem.title} description={problem.body} />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {problem.points.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <div className={card}>
                <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-coral">0{i + 1}</p>
                <h3 className="font-display text-xl font-semibold">{p.title}</h3>
                <p className="mt-2 text-ink-dim">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Offer() {
  return (
    <section className="relative overflow-x-clip border-b border-white/5 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <SectionHeading eyebrow={offer.eyebrow} title={offer.title} description={offer.body} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {offer.pieces.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06}>
              <div className={card}>
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-accent/40 font-mono text-sm font-bold text-accent">
                  {i + 1}
                </div>
                <h3 className="font-display text-xl font-semibold">{p.title}</h3>
                <p className="mt-2 text-ink-dim">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-12 flex justify-center">
          <CtaButton location="offer" />
        </div>
      </div>
    </section>
  );
}

export function Steps() {
  return (
    <section className="relative overflow-x-clip border-b border-white/5 py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-6 sm:px-8">
        <SectionHeading eyebrow="How it works" title="Three steps to more direct bookings." />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08}>
              <li className={card}>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent-deep">Step {i + 1}</p>
                <h3 className="mt-2 font-display text-xl font-semibold">{s.label}</h3>
                <p className="mt-2 text-ink-dim">{s.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Proof() {
  return (
    <section className="relative overflow-x-clip border-b border-white/5 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <SectionHeading eyebrow={proof.eyebrow} title={proof.title} description={proof.body} />
        <div className="mt-12 grid grid-cols-2 gap-5 md:grid-cols-4">
          {proof.stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06}>
              <div className={`${card} text-center`}>
                <p className="font-display text-3xl font-bold text-accent sm:text-4xl">{s.value}</p>
                <p className="mt-2 text-sm text-ink-dim">{s.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.1}>
          <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-accent/30 bg-accent/5 p-6 text-center sm:p-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">{ownersMath.title}</p>
            <p className="mt-3 font-display text-lg sm:text-xl">{ownersMath.body}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="relative overflow-x-clip border-b border-white/5 py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-6 sm:px-8">
        <SectionHeading eyebrow="Questions" title="What owners ask us first." />
        <dl className="mt-12 space-y-4">
          {faqs.map((f, i) => (
            <Reveal key={f.q} delay={i * 0.05}>
              <div className="glass-card p-6">
                <dt className="font-display text-lg font-semibold">{f.q}</dt>
                <dd className="mt-2 text-ink-dim">{f.a}</dd>
              </div>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
