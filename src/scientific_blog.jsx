import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Atom,
  BookOpen,
  Cpu,
  FlaskConical,
  Layers,
  Mail,
  Moon,
  Sun,
} from "lucide-react";
import MicroLab from "./micro_lab.jsx";

const CATEGORIES = [
  { id: "foundations", label: "Foundations & experiments", color: "var(--ch-indigo)", Icon: Atom },
  { id: "simulation", label: "Atomistic simulation", color: "var(--ch-amber)", Icon: FlaskConical },
  { id: "semiconductors", label: "Semiconductors & solar", color: "var(--ch-sage)", Icon: Layers },
  { id: "ml_ai", label: "Machine learning", color: "var(--ch-plum)", Icon: Cpu },
];

const CAT_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const BLOG_CHAPTERS = [
  {
    id: "electrons",
    chapter: 1,
    label: "Atoms World",
    category: "foundations",
    desc: "Quantum foundations, atomic orbitals, chemical bonding, and crystal properties.",
    scope: "Quantum mechanics to crystals",
  },
  {
    id: "synthesis",
    chapter: 2,
    label: "Materials Synthesis",
    category: "foundations",
    desc: "Step-by-step animated guides to CVD, PVD, sol-gel, ALD, MBE, spin coating, and hydrothermal routes.",
    scope: "Thin-film & bulk growth",
  },
  {
    id: "characterization",
    chapter: 3,
    label: "Materials Characterization",
    category: "foundations",
    desc: "Interactive walkthroughs of XRD, XPS, SEM, TEM, AFM, STM, Raman, and XANES.",
    scope: "Diffraction, microscopy, spectroscopy",
  },
  {
    id: "dft",
    chapter: 4,
    label: "DFT Basics",
    category: "simulation",
    desc: "Density functional theory from first principles: Kohn-Sham equations, exchange-correlation, and self-consistency.",
    scope: "First-principles electronic structure",
  },
  {
    id: "md",
    chapter: 5,
    label: "Molecular Dynamics",
    category: "simulation",
    desc: "Classical and ab initio molecular dynamics covering ensembles, thermostats, and time integration.",
    scope: "Finite-temperature dynamics",
  },
  {
    id: "phonons",
    chapter: 6,
    label: "Phonons",
    category: "simulation",
    desc: "Lattice vibrations from the atomic chain to real crystals: dispersion, density of states, heat capacity, anharmonic scattering, and lattice thermal conductivity.",
    scope: "Lattice dynamics & heat transport",
  },
  {
    id: "convexhull",
    chapter: 7,
    label: "Computational Phase Diagram",
    category: "simulation",
    desc: "Phase stability, convex hull construction, energy above hull, and chemical potential diagrams.",
    scope: "Thermodynamic stability",
  },
  {
    id: "catalysis",
    chapter: 8,
    label: "Catalysis",
    category: "simulation",
    desc: "Heterogeneous catalysis from adsorption and transition state theory to volcano plots, the d-band model, and CO₂ hydrogenation to methanol.",
    scope: "Surface reactions & catalyst design",
  },
  {
    id: "kmc",
    chapter: 9,
    label: "Kinetic Monte Carlo",
    category: "simulation",
    desc: "Rare-event simulation from transition state theory and random waiting times to the BKL algorithm, with lattice models of diffusion, adsorption, desorption, CO oxidation and thin-film growth that run in the browser.",
    scope: "Rare events & long time scales",
  },
  {
    id: "battery",
    chapter: 10,
    label: "Batteries & Ion Diffusion",
    category: "simulation",
    desc: "Lithium-ion cells from voltage and capacity to ion hopping, diffusion from molecular dynamics and lattice models, olivine and layered electrodes, solid electrolytes, lithium plating and ageing.",
    scope: "Electrodes, electrolytes & ion transport",
  },
  {
    id: "defectsemi",
    chapter: 11,
    label: "Defects in Semiconductors",
    category: "semiconductors",
    desc: "Point defect thermodynamics: formation energy, charge transition levels, equilibrium concentrations, and FNV correction.",
    scope: "Charged point defects",
  },
  {
    id: "cdtesolar",
    chapter: 12,
    label: "CdTe Solar Cell",
    category: "semiconductors",
    desc: "CdTe device physics, defect engineering, and thin-film photovoltaic performance optimization.",
    scope: "Thin-film photovoltaics",
  },
  {
    id: "sisolar",
    chapter: 13,
    label: "Silicon Solar Cells",
    category: "semiconductors",
    desc: "Crystalline silicon photovoltaics from light absorption, doping and the p–n junction to recombination, surface passivation, efficiency limits, cell designs and degradation.",
    scope: "Wafer-based photovoltaics",
  },
  {
    id: "forcefield",
    chapter: 14,
    label: "Force Fields",
    category: "simulation",
    desc: "Classical and machine-learned interatomic potentials from harmonic bonds to ReaxFF and EAM.",
    scope: "Interatomic potentials",
  },
  {
    id: "pipeline",
    chapter: 15,
    label: "MLFF Pipeline",
    category: "ml_ai",
    desc: "DefectNet force field: graph neural network architecture, active training, and deployment.",
    scope: "Graph neural force fields",
  },
  {
    id: "mlintro",
    chapter: 16,
    label: "Introduction to ML",
    category: "ml_ai",
    desc: "Machine learning foundations, supervised algorithms, neural networks, and applications in materials science.",
    scope: "Statistical & deep learning",
  },
];

function BrandMark() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M18 22 V78 M50 22 V78 M12 22 H26 M12 78 H26 M44 22 H66 C78 22 84 29 84 38 C84 47 78 53 66 53 H50 M62 53 L83 78 M75 78 H89 M44 78 H57"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="6.5"
        strokeLinecap="square"
        strokeLinejoin="round"
      />
      <line x1="18" y1="50" x2="50" y2="50" stroke="var(--accent)" strokeWidth="6.5" />
    </svg>
  );
}

export default function ScientificBlog() {
  const { chapterId } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("all");
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const param = new URLSearchParams(window.location.search).get("theme");
    if (param === "dark") return true;
    if (param === "light") return false;
    try {
      return window.localStorage.getItem("msehabibur-theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    try {
      window.localStorage.setItem("msehabibur-theme", dark ? "dark" : "light");
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }, [dark]);

  const counts = useMemo(() => {
    const map = {};
    for (const c of CATEGORIES) map[c.id] = 0;
    for (const ch of BLOG_CHAPTERS) map[ch.category] = (map[ch.category] || 0) + 1;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BLOG_CHAPTERS.filter((ch) => {
      if (activeCat !== "all" && ch.category !== activeCat) return false;
      if (!q) return true;
      const hay = `${ch.label} ${ch.desc} ${ch.scope} chapter ${ch.chapter}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, activeCat]);

  if (chapterId && BLOG_CHAPTERS.some((ch) => ch.id === chapterId)) {
    return <MicroLab initialModule={chapterId} blogMode />;
  }

  return (
    <div className="sbb-shell">
      <div className="sbb-page">
        <header className="sbb-header">
          <Link className="sbb-brand" to="/">
            <BrandMark />
            <span>Habibur Rahman</span>
          </Link>
          <div className="sbb-nav-wrap">
            <nav className="sbb-nav" aria-label="Main">
              <Link to="/">Overview</Link>
              <Link to="/?tab=education">Education</Link>
              <Link to="/?tab=research">Research</Link>
              <Link to="/?tab=publications">Publications</Link>
              <Link to="/?tab=conferences">Conferences</Link>
              <Link to="/?tab=awards">Awards</Link>
              <Link to="/?tab=software">Tools</Link>
              <Link to="/blog" aria-current="page">Scientific Blog</Link>
            </nav>
            <button
              type="button"
              className="sbb-theme-btn"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
              <span>{dark ? "Light" : "Dark"}</span>
            </button>
          </div>
        </header>

        <main id="main">
          <header className="sbb-board-head">
            <h1 className="sbb-page-title">Scientific Blog</h1>
            <p className="sbb-sub">
              Interactive learning modules across computational materials science, from quantum foundations to ML force fields.
            </p>
            <details className="sbb-legend">
              <summary>What each chapter includes</summary>
              <p>
                Every chapter is a self-contained module with plain-language analogies, interactive SVG figures, worked numerical examples, and primary literature references.
              </p>
            </details>
          </header>

          <input
            type="search"
            className="sbb-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters or methods, e.g. DFT, XRD, CdTe, ReaxFF, ML"
            aria-label="Search Scientific Blog chapters"
          />

          <div className="sbb-pills" role="group" aria-label="Filter chapters by topic">
            <button
              type="button"
              className="sbb-pill sbb-pill-all"
              aria-pressed={activeCat === "all"}
              onClick={() => setActiveCat("all")}
            >
              <span>All</span>
              <span className="sbb-n">{BLOG_CHAPTERS.length}</span>
            </button>
            {CATEGORIES.map(({ id, label, color, Icon }) => (
              <button
                key={id}
                type="button"
                className="sbb-pill"
                style={{ "--dom": color }}
                aria-pressed={activeCat === id}
                onClick={() => setActiveCat(activeCat === id ? "all" : id)}
              >
                <Icon size={13} strokeWidth={2} />
                <span>{label}</span>
                <span className="sbb-n">{counts[id]}</span>
              </button>
            ))}
          </div>

          <div className="sbb-toolbar">
            <span className="sbb-count">
              {filtered.length === BLOG_CHAPTERS.length
                ? `${BLOG_CHAPTERS.length} chapters`
                : `${filtered.length} of ${BLOG_CHAPTERS.length} chapters`}
            </span>
            {(query || activeCat !== "all") && (
              <button
                type="button"
                className="sbb-clear-btn"
                onClick={() => {
                  setQuery("");
                  setActiveCat("all");
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="sbb-table-scroll">
            <table className="sbb-table">
              <thead>
                <tr>
                  <th style={{ width: 44 }}>#</th>
                  <th style={{ width: "26%" }}>Chapter</th>
                  <th>Topics covered</th>
                  <th style={{ width: 120, textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ch) => {
                  const cat = CAT_BY_ID[ch.category];
                  const CatIcon = cat.Icon;
                  return (
                    <tr
                      key={ch.id}
                      className="sbb-row-link"
                      onClick={() => navigate(`/blog/${ch.id}`)}
                    >
                      <td className="sbb-c-id">{ch.chapter}</td>
                      <td>
                        <div className="sbb-row-title">{ch.label}</div>
                        <div className="sbb-row-authors">{ch.scope}</div>
                      </td>
                      <td>
                        <div className="sbb-blog-desc" style={{ lineHeight: 1.48 }}>{ch.desc}</div>
                        <div className="sbb-cats">
                          <button
                            type="button"
                            className="sbb-cat-tag"
                            style={{ "--dom": cat.color }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveCat(activeCat === ch.category ? "all" : ch.category);
                            }}
                          >
                            <CatIcon size={12} strokeWidth={2} />
                            <span>{cat.label}</span>
                          </button>
                        </div>
                      </td>
                      <td className="sbb-c-stat">
                        <span className="sbb-stat-val sbb-stat-new">
                          <BookOpen size={13} strokeWidth={2} />
                          <span>Open</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="sbb-sans sbb-muted" style={{ padding: "24px 0" }}>
                      No chapters match this search. Clear the filter to view all chapters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="sbb-outro">
            Return to <Link to="/">Habibur Rahman</Link> for publications, research background, and open source tools.
          </p>
        </main>

        <footer className="sbb-footer">
          <span>Habibur Rahman · Lawrence Berkeley National Laboratory</span>
          <span className="sbb-footer-links">
            <a href="mailto:mhrahman@lbl.gov">
              <Mail size={13} strokeWidth={1.8} />
              <span>mhrahman@lbl.gov</span>
            </a>
            <span>·</span>
            <a href="https://github.com/msehabibur" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <span>·</span>
            <a
              href="https://scholar.google.com/citations?user=vkAPzB0AAAAJ&hl=en"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Scholar
            </a>
          </span>
        </footer>
      </div>
    </div>
  );
}
