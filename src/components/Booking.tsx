import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";
import BookingForm from "./BookingForm";
import GhlBookingWidget from "./GhlBookingWidget";
import { ghlConfigured } from "@/lib/ghl";

// The on-page calendar every "Book Your Consultation" button scrolls to.
// GHL calendar connected (GHL_API_KEY + GHL_LOCATION_ID + GHL_CALENDAR_ID):
// the original on-page calendar and form. Until then: Bryce's GHL booking
// widget, so visitors can book on the real calendar. Setting the env vars
// and redeploying switches back automatically.
export default function Booking() {
  const useWidget = !ghlConfigured();
  return (
    <section id="book" className="relative overflow-x-clip scroll-mt-6 py-20 sm:py-28">
      <div className="mx-auto max-w-4xl px-6 sm:px-8">
        <SectionHeading
          eyebrow="Book your consultation"
          title="Pick a time that works for you."
          description="A 30 minute call with our team. We'll look at your park's bookings, listings and marketing and show you where the easy wins are."
        />
        <Reveal className="glass-card mt-12 p-6 sm:p-9" delay={0.1}>
          {useWidget ? <GhlBookingWidget /> : <BookingForm />}
        </Reveal>
      </div>
    </section>
  );
}
