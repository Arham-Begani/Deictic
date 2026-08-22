import Link from "next/link";
import { LabExperience } from "@/components/lab-experience";

export default function LabPage() {
  return <div className="lab-page"><div className="demo-header"><header className="site-header"><Link className="brand" href="/" aria-label="Deictic home"><span className="brand-mark" aria-hidden="true">D</span>Deictic</Link><nav className="header-nav" aria-label="Lab navigation"><Link className="button button-secondary" href="/demo">Core demo</Link></nav></header></div><LabExperience /><div className="demo-disclosure"><strong>Lab boundary:</strong> the seeded energy frames run the same resolver and the same competing-target rule as the core demo. The custom-video path extracts frames and captures audio in your browser; transcription and visual target extraction call a server-side provider only when one is configured, and report the missing configuration rather than substituting a seeded result.</div></div>;
}
