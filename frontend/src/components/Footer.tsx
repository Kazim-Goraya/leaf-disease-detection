import Link from "next/link";
import { SITE } from "@/lib/site";

const link = "inline-block py-1.5 text-sage transition-colors duration-150 hover:text-white";

export function Footer() {
  return (
    <footer className="on-dark bg-canopy text-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="font-heading text-xl font-semibold">PhytoScan</p>
          <p className="mt-2 text-sage">Plant disease detection from a leaf photo.</p>
        </div>
        <nav aria-label="Explore">
          <p className="font-semibold">Explore</p>
          <ul className="mt-2">
            <li><Link className={link} href="/">Home</Link></li>
            <li><Link className={link} href="/diagnose">Diagnose</Link></li>
            <li><Link className={link} href="/crop-pulse">CropPulse</Link></li>
            <li><Link className={link} href="/about">About</Link></li>
          </ul>
        </nav>
        <nav aria-label="Project">
          <p className="font-semibold">Project</p>
          <ul className="mt-2">
            <li><a className={link} href={SITE.repoUrl}>GitHub</a></li>
            <li><a className={link} href={SITE.contactUrl}>Contact</a></li>
          </ul>
        </nav>
      </div>
      <div className="container-page">
        <div className="footer-bottom border-t border-white/20 py-6 text-[15px] text-sage">
          <p>Results are suggestions and may be wrong. Confirm with an agriculture expert before treating plants.</p>
          <p className="mt-2">© 2026 {SITE.author}</p>
        </div>
      </div>
    </footer>
  );
}
