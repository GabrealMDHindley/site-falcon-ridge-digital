import Hero from "@/components/Hero";
import { Problem, Offer, Steps, Proof, Faq } from "@/components/Sections";
import CtaButton from "@/components/CtaButton";
import Booking from "@/components/Booking";

// One page, one action. No loading screen, no menu, no other links: every
// button is "Book Your Consultation" and scrolls to the calendar (#book).
export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <Offer />
      <Steps />
      <Proof />
      <Faq />
      <div className="flex justify-center border-b border-white/5 py-14">
        <CtaButton location="pre-calendar" />
      </div>
      <Booking />
    </>
  );
}
