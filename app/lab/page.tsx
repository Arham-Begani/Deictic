import Link from "next/link";
import { LabExperience } from "@/components/lab-experience";

export default function LabPage() {
  return <div className="lab-page"><div className="demo-header"><header className="site-header"><Link className="brand" href="/" aria-label="Deictic home"><span className="brand-mark" aria-hidden="true">D</span>Deictic</Link><nav className="header-nav" aria-label="Lab navigation"><Link className="button button-secondary" href="/demo">Core demo</Link></nav></header></div><LabExperience /><div className="demo-disclosure"><strong>Lab boundary:</strong> seeded energy frames use the same deterministic reference resolver. Custom video processing is browser-local metadata preparation plus real caption phrase detection; it does not claim automatic transcription or vision-model extraction.</div></div>;
}
