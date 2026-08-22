import Link from "next/link";
import { lectureFixture } from "@/data/fixture";
import { calculateProofMetrics } from "@/lib/deictic";

function ArrowIcon() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 15 15" fill="none">
      <path d="M2 7.5h10M8 3.5l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HomePage() {
  // Computed from the fixture at render time, never a copied-in constant.
  const metrics = calculateProofMetrics(lectureFixture);

  return (
    <div className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Deictic home">
          <span className="brand-mark" aria-hidden="true">D</span>
          Deictic
        </Link>
        <nav className="header-nav" aria-label="Main navigation">
          <a href="#why">Why it matters</a>
          <Link className="button button-primary" href="/demo">
            Open demo <ArrowIcon />
          </Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div>
            <div className="eyebrow">Accessible STEM / visual reference layer</div>
            <h1 id="landing-title" className="landing-title display">
              Captions say <em>what.</em><br />
              Deictic shows <em>which.</em>
            </h1>
            <p className="landing-lede">
              Deictic resolves the visual meaning hidden inside words like “this”, “that”, and “here” — so a deaf STEM learner can follow the equation the lecturer is pointing at.
            </p>
            <div className="landing-actions">
              <Link className="button button-primary" href="/demo">Try the seeded demo <ArrowIcon /></Link>
              <a className="button button-secondary" href="#why">See the barrier</a>
            </div>
            <div className="landing-note">
              <span className="landing-note-dot" aria-hidden="true" />
              <span>Built around one interaction: spoken reference → visual target → explicit caption → clickable highlight.</span>
            </div>
          </div>

          <div className="reference-card" aria-label="Example of a resolved reference">
            <div className="reference-card-top">
              <span className="live-chip">Core interaction</span>
              <span className="mono">00:30.0</span>
            </div>
            <div className="quote-label">Normal caption</div>
            <p className="quote"><span className="quote-mark">“</span>Now <span className="reference-emphasis">this</span> becomes negative.<span className="quote-mark">”</span></p>
            <div className="card-arrow"><span>visual referent</span><span className="card-arrow-line" aria-hidden="true" /><span className="mono">resolved</span></div>
            <div className="resolved-demo"><span>−v₀</span><small>equation term</small></div>
          </div>
        </section>

        <section id="why" className="landing-strip" aria-label="Product principles">
          <div className="landing-strip-item"><strong>One narrow barrier</strong><span>Visual references disappear when speech is captioned alone.</span></div>
          <div className="landing-strip-item"><strong>One concrete action</strong><span>Click the reference and the exact target lights up.</span></div>
          <div className="landing-strip-item"><strong>One honest proof</strong><span>Baseline, resolved, and adversarial metrics are replayable.</span></div>
        </section>

        <section className="landing-proof" aria-label="Measured result on the seeded fixture">
          <div className="landing-proof-head">
            <div className="eyebrow">Measured on the seeded fixture</div>
            <h2 className="display">The resolver has to choose, not just point.</h2>
            <p>
              Every frame carries several plausible targets. These numbers are recalculated from the fixture each time
              this page renders.
            </p>
          </div>
          <div className="landing-proof-grid">
            <div className="landing-proof-stat">
              <strong>{metrics.candidatesConsidered}</strong>
              <span>candidate targets weighed across {metrics.totalDeicticReferences} references</span>
            </div>
            <div className="landing-proof-stat">
              <strong>{metrics.baselineUnresolved}</strong>
              <span>unresolved with plain captions</span>
            </div>
            <div className="landing-proof-stat warn">
              <strong>{metrics.naiveUnresolved}</strong>
              <span>wrong with a naive &ldquo;biggest nearby&rdquo; heuristic</span>
            </div>
            <div className="landing-proof-stat good">
              <strong>{metrics.deicticUnresolved}</strong>
              <span>unresolved with Deictic ({metrics.correctlyResolved}/{metrics.totalDeicticReferences} correct)</span>
            </div>
          </div>
        </section>
        <section className="landing-lab-callout" aria-label="Explore the extension lab"><div><div className="eyebrow">For builders / bounded extensions</div><h2 className="display">Ready to test another domain?</h2><p>The extension lab adds energy-transfer fixtures, object targets, and a browser-local custom-video sandbox with explicit diagnostics.</p></div><Link className="button button-secondary" href="/lab">Open extension lab <ArrowIcon /></Link></section>
      </main>

      <footer className="footer">A focused prototype for deaf STEM learners. Deictic does not replace interpreters.</footer>
    </div>
  );
}
