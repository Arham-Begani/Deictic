import Link from "next/link";
import { DemoExperience } from "@/components/demo-experience";

export default function DemoPage() {
  return (
    <div className="demo-page">
      <div className="demo-header">
        <header className="site-header">
          <Link className="brand" href="/" aria-label="Deictic home">
            <span className="brand-mark" aria-hidden="true">D</span>
            Deictic
          </Link>
          <nav className="header-nav" aria-label="Demo navigation">
            <Link className="mono" href="/lab">Explore the lab</Link>
            <Link className="button button-secondary" href="/">About</Link>
          </nav>
        </header>
      </div>
      <DemoExperience />
      <div className="demo-disclosure"><strong>Prototype boundary:</strong> this public path uses a deterministic, synthetic lecture fixture. The resolver, highlighting, verification metrics, and adversarial invalidation run in the browser; no external API key or live model call is required.</div>
    </div>
  );
}
