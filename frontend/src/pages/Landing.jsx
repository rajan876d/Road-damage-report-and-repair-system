import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MapPin,
} from "lucide-react";
import { Link } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import ThemeToggle from "../components/ThemeToggle";
import { HeroSection } from "../components/ui/hero-section-2";
import "./Landing.css";

const features = [
  {
    icon: MapPin,
    title: "Report where it happens",
    description:
      "Share the location and details of potholes and other road damage so the right people can find it.",
  },
  {
    icon: ClipboardList,
    title: "Stay in the loop",
    description:
      "Check the status of your reports and see updates as they are reviewed and addressed.",
  },
  {
    icon: CheckCircle2,
    title: "See the difference",
    description:
      "Explore completed repairs and follow the progress your community is making together.",
  },
];

export default function Landing() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link aria-label="Sadak Sewa home" className="landing-brand" to="/">
          <BrandLogo className="landing-brand-mark" />
          <span>Sadak Sewa</span>
        </Link>
        <nav aria-label="Main navigation" className="landing-nav">
          <a href="#how-it-helps">How it helps</a>
          <Link to="/completed-facilities">Completed repairs</Link>
        </nav>
        <div className="landing-header-actions">
          <ThemeToggle />
          <Link className="landing-login" to="/login">
            Sign in
          </Link>
          <Link className="landing-button landing-button-small" to="/register">
            Get started <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </header>

      <HeroSection
        aria-label="Sadak Sewa introduction"
        backgroundImage="/images/Gemini_Generated_Image_twsuigtwsuigtwsu.jpg"
        backgroundImageAlt="A road in a local community"
        callToAction={{
          text: "REPORT ROAD DAMAGE",
          href: "/register",
        }}
        className="landing-integrated-hero"
        subtitle="Sadak Sewa makes it easy to report road damage, follow repair progress, and help your community get where it needs to go safely."
        title={
          <>
            A smoother journey
            <br />
            <span className="text-primary">starts on your street.</span>
          </>
        }
      />

      <section
        aria-labelledby="features-title"
        className="landing-features"
        id="how-it-helps"
      >
        <div className="landing-section-heading">
          <p className="landing-eyebrow">From report to repair</p>
          <h2 id="features-title">Your voice can move things forward.</h2>
          <p>
            A simple way to bring road problems to light and keep track of what
            happens next.
          </p>
        </div>
        <div className="landing-feature-grid">
          {features.map(({ icon: Icon, title, description }, index) => (
            <article className="landing-feature-card" key={title}>
              <span className="landing-feature-number">0{index + 1}</span>
              <span className="landing-feature-icon">
                <Icon aria-hidden="true" size={22} />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Get involved" className="landing-bottom-cta">
        <div>
          <p className="landing-eyebrow">Your community, your roads</p>
          <h2>Notice a road issue? Let’s get it on the map.</h2>
        </div>
        <Link className="landing-button landing-button-light" to="/register">
          Join Sadak Sewa <ArrowRight aria-hidden="true" size={18} />
        </Link>
      </section>

      <footer className="landing-footer">
        <Link aria-label="Sadak Sewa home" className="landing-brand" to="/">
          <BrandLogo className="landing-footer-mark" />
          <span>Sadak Sewa</span>
        </Link>
        <p>Working together for safer, better roads.</p>

      </footer>
    </main>
  );
}
