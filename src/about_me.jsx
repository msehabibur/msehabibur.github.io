import { Fragment, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Atom,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  Flame,
  Hammer,
  Layers,
  Mail,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "education", label: "Education" },
  { id: "research", label: "Research" },
  { id: "publications", label: "Publications" },
  { id: "conferences", label: "Conferences" },
  { id: "awards", label: "Awards" },
  { id: "software", label: "Software" },
  { id: "blog", label: "MicroLab" },
];

const VALID_TABS = new Set(TABS.filter((t) => t.id !== "blog").map((t) => t.id));

const PUB_TOPICS = [
  { id: "defects", label: "Defect physics", color: "#a52a1a", Icon: Zap },
  { id: "ml_ai", label: "ML & AI", color: "#6b3f8a", Icon: Cpu },
  { id: "photovoltaics", label: "Photovoltaics", color: "#2f6b3a", Icon: Sparkles },
  { id: "dft", label: "First-principles DFT", color: "#b07d12", Icon: Atom },
  { id: "two_d", label: "2D & nanomaterials", color: "#2b5c8a", Icon: Layers },
  { id: "md_mech", label: "MD & mechanics", color: "#555049", Icon: Hammer },
  { id: "catalysis_thermal", label: "Catalysis & thermal", color: "#1f7a7a", Icon: Flame },
];

const TOPIC_BY_ID = Object.fromEntries(PUB_TOPICS.map((t) => [t.id, t]));

const PUBLICATIONS = [
  // 2026
  {
    id: "defect-ff-2026",
    authors: "Rahman, Md Habibur, Biswas, M., Mannodi-Kanakkithodi, A.",
    title: "DeFecT-FF: a machine learning force field framework for high throughput defect modeling in CdTe-based solar cells",
    journal: "Physical Chemistry Chemical Physics, 28, 10718-10730",
    year: "2026",
    citations: 8,
    topics: ["defects", "ml_ai", "photovoltaics"],
    link: "https://doi.org/10.1039/D6CP00170J",
    abstract: "The DeFecT-FF framework predicts energies and ground state configurations of native defects, extrinsic dopants and impurities, and defect complexes across Cd/Zn-Te/Se/S compounds, important for CdTe-based solar cells.",
    highlights: [
      "Presents DeFecT-FF, a machine learning force field framework for high-throughput defect modelling in CdTe-based solar cells",
      "Predicts energies and ground state configurations of native defects across Cd/Zn-Te/Se/S compounds",
      "Extends the same framework to extrinsic dopants, impurities and defect complexes",
      "Targets the defect chemistry that governs CdTe-based photovoltaic performance",
    ],
  },
  {
    id: "chalco-solar-2026",
    authors: "Rahman, Md Habibur, & Mannodi-Kanakkithodi, A.",
    title: "Data-driven discovery of novel chalcogenide semiconductors for solar absorption",
    journal: "EES Solar, 2, 984-1000",
    year: "2026",
    citations: 0,
    topics: ["photovoltaics", "ml_ai", "dft"],
    link: "https://doi.org/10.1039/D6EL00026F",
    abstract: "This framework combines high-throughput computations and machine learning to drive the discovery of stable and defect-tolerant chalcogenide semiconductor alloys with attractive optoelectronic properties.",
    highlights: [
      "Combines high-throughput computation with machine learning to search chalcogenide semiconductor alloys",
      "Screens for thermodynamic stability alongside optoelectronic quality",
      "Targets defect-tolerant compositions suited to solar absorption",
      "Delivers a reusable discovery framework across chalcogenide alloy space",
    ],
  },
  {
    id: "llm-hackathon-2026",
    authors: "Roy, A., Shen, K., MacBride, A., ... Rahman, Md Habibur, et al. (353 authors)",
    title: "From Knowledge to Action: Outcomes of the 2025 Large Language Model (LLM) Hackathon for Applications in Materials Science and Chemistry",
    journal: "arXiv:2605.03205",
    year: "2026",
    citations: 3,
    topics: ["ml_ai"],
    link: "https://arxiv.org/abs/2605.03205",
    abstract: "Large language models are rapidly changing how researchers in materials science and chemistry discover, organize and act on scientific knowledge. This paper analyses a broad set of community-developed LLM applications to identify emerging patterns across the research lifecycle, organised into knowledge infrastructure and agentic action.",
    highlights: [
      "Analyses a broad set of community-developed LLM applications across materials science and chemistry",
      "Organises the projects into knowledge infrastructure and action systems as two complementary categories",
      "Documents the shift from single-purpose LLM tools toward integrated multi-agent workflows combining retrieval, reasoning, tool use and domain validation",
      "Offers a practical taxonomy for understanding emerging LLM-enabled scientific workflows",
    ],
  },
  {
    id: "agentic-ai-2026",
    authors: "Lee, J., Neralla, H., Rhys Campbell, C., ... Rahman, Md Habibur, et al. (27 authors)",
    title: "Lessons learned from the 2025 agentic AI for science hackathon",
    journal: "Machine Learning: Science and Technology, 7, 040501",
    year: "2026",
    citations: 1,
    topics: ["ml_ai"],
    link: "https://doi.org/10.1088/2632-2153/ae7f6a",
    abstract: "The rapid emergence of agentic AI presents new opportunities and challenges for accelerating scientific discovery through tool-augmented reasoning, autonomous workflows and reproducible results. This paper reports what the community hackathon revealed about where such systems help and where they still fail.",
    highlights: [
      "Reports a model-agnostic community hackathon on agentic AI for science with 352 registered participants",
      "Benchmarks tool calling, asynchronous agents and multi-model reasoning across database retrieval, literature search and workflow automation",
      "Emphasises reproducibility, transparent tool usage and explicit agent-tool interaction over single-prompt question answering",
      "Identifies failure modes in contemporary chatbots and distils best practices for agent design in scientific contexts",
    ],
  },
  {
    id: "ood-ml-2026",
    authors: "Tenorio, M., Rahman, Md Habibur, Mannodi-Kanakkithodi, A., Chapman, J.",
    title: "Out-of-distribution machine learning for materials discovery: challenges and opportunities",
    journal: "Chemical Physics Reviews, 7 (1), 011317",
    year: "2026",
    citations: 6,
    topics: ["ml_ai"],
    link: "https://doi.org/10.1063/5.0228239",
    abstract: "This review examines the challenge of out-of-distribution (OOD) generalization in machine learning models for materials science. We survey methods for detecting and handling distribution shifts, discuss failure modes of ML models when extrapolating beyond training data, and highlight opportunities for robust materials discovery using uncertainty quantification, domain adaptation, and active learning strategies.",
    highlights: [
      "Reviews the challenge of out-of-distribution generalization in ML models for materials science",
      "Surveys methods for detecting and handling distribution shifts in materials property prediction",
      "Discusses failure modes of ML models when extrapolating beyond training data distributions",
      "Highlights opportunities using uncertainty quantification, domain adaptation, and active learning for materials discovery",
    ],
  },
  // 2025
  {
    id: "pvsc-2025",
    authors: "Rahman, Md Habibur, Agrawal, I., Mannodi-Kanakkithodi, A.",
    title: "Using Machine Learning to Explore Defect Configurations in Cd/Zn-Se/Te Compounds",
    journal: "2025 IEEE 53rd Photovoltaic Specialists Conference (PVSC), 0717-0719",
    year: "2025",
    citations: 3,
    topics: ["defects", "ml_ai", "photovoltaics"],
    link: "https://doi.org/10.1109/PVSC59419.2025.11133092",
    abstract: "To address the challenge of accurately and quickly predicting defect properties in semiconductors, we developed a workflow combining high-throughput density functional theory computations with active learning and crystal graph-based neural networks. Using a comprehensive DFT dataset of Cd/Zn-S/Se/Te configurations, we trained graph neural network models on over 6200 crystal structures to predict crystal formation energy for bulk and defective structures, then applied them to 13,000 hypothetical defects.",
    highlights: [
      "Combines high-throughput DFT with active learning and crystal graph neural networks to predict defect properties",
      "Trains ALIGNN models on more than 6200 Cd/Zn-S/Se/Te crystal structures",
      "Predicts crystal formation energy for both bulk and defective structures at high accuracy",
      "Applies the trained models to 13,000 hypothetical defects in Cd\u2093Zn\u2081\u208B\u2093Te",
    ],
  },
  {
    id: "cdsete-dopants-2025",
    authors: "Rahman, Md Habibur, Rojsatien, S., Krasikov, D., Chan, M.K.Y., Bertoni, M., Mannodi-Kanakkithodi, A.",
    title: "First principles investigation of dopants and defect complexes in CdSe\u2093Te\u2081\u208B\u2093",
    journal: "Solar Energy Materials and Solar Cells, 293, 113857",
    year: "2025",
    citations: 11,
    topics: ["defects", "photovoltaics", "dft"],
    link: "https://doi.org/10.1016/j.solmat.2025.113857",
    abstract: "We perform a first-principles study of extrinsic dopants and defect complexes in CdSe\u2093Te\u2081\u208B\u2093 alloys, key absorber materials for high-efficiency thin-film solar cells. Using hybrid DFT calculations, we map out the formation energies, charge transition levels, and binding energies of dopant-vacancy complexes across compositions, identifying optimal doping strategies for carrier concentration control and defect passivation.",
    highlights: [
      "First-principles study of extrinsic dopants and defect complexes in CdSe\u2093Te\u2081\u208B\u2093 alloys for thin-film solar cells",
      "Uses hybrid DFT to compute formation energies, charge transition levels, and binding energies of dopant-vacancy complexes",
      "Maps dopant behavior across compositions to identify optimal doping strategies for carrier concentration control",
      "Provides guidance on defect passivation approaches in CdSeTe absorber materials",
    ],
  },
  {
    id: "chalco-screen-2025",
    authors: "Rahman, Md Habibur, Mannodi-Kanakkithodi, A.",
    title: "High-throughput screening of ternary and quaternary chalcogenide semiconductors for photovoltaics",
    journal: "Computational Materials Science 249, 113654",
    year: "2025",
    citations: 8,
    topics: ["photovoltaics", "dft"],
    link: "https://doi.org/10.1016/j.commatsci.2024.113654",
    abstract: "We perform high-throughput first-principles calculations to screen ternary and quaternary chalcogenide semiconductors for photovoltaic applications. By computing band gaps, absorption spectra, and thermodynamic stability across a wide compositional space, we identify promising candidates with optimal optoelectronic properties for thin-film solar cells.",
    highlights: [
      "High-throughput first-principles screening of ternary and quaternary chalcogenide semiconductors for photovoltaics",
      "Computes band gaps, absorption spectra, and thermodynamic stability across a wide compositional space",
      "Identifies promising candidates with optimal optoelectronic properties for thin-film solar cell applications",
      "Covers a broad compositional space to systematically evaluate chalcogenides for PV suitability",
    ],
  },
  {
    id: "defect-review-2025",
    authors: "Rahman, Md Habibur, Mannodi-Kanakkithodi, A.",
    title: "Defect modeling in semiconductors: the role of first principles simulations and machine learning",
    journal: "Journal of Physics: Materials, 8 (2), 022001",
    year: "2025",
    citations: 23,
    topics: ["defects", "ml_ai", "dft"],
    link: "https://doi.org/10.1088/2515-7639/adb181",
    abstract: "This topical review covers the state-of-the-art in computational defect modeling for semiconductors. We discuss the theoretical foundations of defect thermodynamics, practical aspects of DFT supercell calculations including finite-size corrections, and emerging machine learning approaches that accelerate defect property predictions. The review bridges the gap between traditional first-principles methods and data-driven acceleration strategies.",
    highlights: [
      "Topical review covering state-of-the-art computational defect modeling for semiconductors",
      "Discusses theoretical foundations of defect thermodynamics and practical aspects of DFT supercell calculations",
      "Covers finite-size corrections and emerging ML approaches that accelerate defect property predictions",
      "Bridges the gap between traditional first-principles methods and data-driven acceleration strategies",
    ],
  },
  // 2024
  {
    id: "ion-migration-2024",
    authors: "Rahman, Md Habibur, Biswas, M., Mannodi-Kanakkithodi, A.",
    title: "Understanding Defect-Mediated Ion Migration in Semiconductors using Atomistic Simulations and Machine Learning",
    journal: "ACS Materials Au, 4 (6), 557-573",
    year: "2024",
    citations: 35,
    topics: ["defects", "ml_ai", "dft"],
    link: "https://doi.org/10.1021/acsmaterialsau.4c00095",
    abstract: "We investigate defect-mediated ion migration mechanisms in II-VI and halide perovskite semiconductors using a combination of nudged elastic band DFT calculations and machine learning models. By training graph neural networks on computed migration barriers, we enable rapid screening of diffusion pathways and identify compositional trends that govern ionic transport, critical for understanding device degradation and stability.",
    highlights: [
      "Investigates defect-mediated ion migration in II-VI and halide perovskite semiconductors using NEB DFT and ML",
      "Trains graph neural networks on computed migration barriers for rapid screening of diffusion pathways",
      "Identifies compositional trends governing ionic transport, critical for understanding device degradation",
      "Combines nudged elastic band calculations with ML to enable screening across multiple semiconductor families",
    ],
  },
  {
    id: "znin2s4-cocat-2024",
    authors: "Rahman, Md Habibur, Sun, Y., Mannodi-Kanakkithodi, A.",
    title: "High-throughput screening of single atom co-catalysts in ZnIn\u2082S\u2084 for photocatalysis",
    journal: "Materials Advances, 5 (21), 8673-8683",
    year: "2024",
    citations: 9,
    topics: ["dft", "catalysis_thermal"],
    link: "https://doi.org/10.1039/D4MA00726C",
    abstract: "We perform high-throughput DFT screening of 30+ transition metal single-atom co-catalysts embedded in ZnIn\u2082S\u2084, a promising photocatalyst for hydrogen evolution. By computing adsorption energies, charge transfer, and catalytic activity descriptors, we identify optimal co-catalyst species that enhance photocatalytic performance and provide design rules for rational catalyst engineering.",
    highlights: [
      "High-throughput DFT screening of 30+ transition metal single-atom co-catalysts embedded in ZnIn\u2082S\u2084",
      "Computes adsorption energies, charge transfer, and catalytic activity descriptors for hydrogen evolution",
      "Identifies optimal co-catalyst species that enhance photocatalytic performance for H\u2082 production",
      "Provides design rules for rational catalyst engineering on earth-abundant ZnIn\u2082S\u2084 photocatalysts",
    ],
  },
  {
    id: "gnn-defects-2024",
    authors: "Rahman, Md Habibur, Gollapalli, P., Manganaris, P., Yadav, S.K., Pilania, G., DeCost, B., Choudhary, K., Mannodi-Kanakkithodi, A.",
    title: "Accelerating defect predictions in semiconductors using graph neural networks",
    journal: "APL Machine Learning, 2, 016122",
    year: "2024",
    citations: 53,
    topics: ["defects", "ml_ai", "photovoltaics"],
    link: "https://doi.org/10.1063/5.0176333",
    abstract: "We develop a graph neural network framework for predicting point defect properties in semiconductors directly from crystal structure. Trained on a curated dataset of DFT-computed defect formation energies across multiple semiconductor families, the model achieves chemical accuracy while reducing computational cost by orders of magnitude, enabling rapid screening of defect-tolerant materials for optoelectronic applications.",
    highlights: [
      "Develops a graph neural network framework for predicting point defect properties directly from crystal structure",
      "Trained on a curated dataset of DFT-computed defect formation energies across multiple semiconductor families",
      "Achieves chemical accuracy while reducing computational cost by orders of magnitude compared with direct DFT",
      "Enables rapid screening of defect-tolerant materials for optoelectronic applications",
    ],
  },
  // 2023
  {
    id: "ketyl-radical-2023",
    authors: "Han, C., Han, G., Rahman, Md Habibur, Mannodi-Kanakkithodi, A., Sun, Y.",
    title: "Photocatalytic Ketyl Radical Initiated C-C Coupling on ZnIn\u2082S\u2084",
    journal: "Chemistry - A European Journal, e202203785",
    year: "2023",
    citations: 11,
    topics: ["dft", "catalysis_thermal"],
    link: "https://doi.org/10.1002/chem.202203785",
    abstract: "We demonstrate a photocatalytic strategy for C-C bond formation via ketyl radical intermediates on ZnIn\u2082S\u2084 semiconductor photocatalysts. Combined experimental and DFT studies reveal the mechanism of radical generation and coupling, providing insights into selective organic transformations driven by visible light on earth-abundant catalysts.",
    highlights: [
      "Demonstrates a photocatalytic C-C bond formation strategy via ketyl radical intermediates on ZnIn\u2082S\u2084",
      "Combined experimental and DFT studies reveal the mechanism of radical generation and coupling",
      "Provides insights into selective organic transformations driven by visible light on earth-abundant catalysts",
      "Establishes ZnIn\u2082S\u2084 as an effective semiconductor photocatalyst for ketyl radical-initiated C-C coupling",
    ],
  },
  {
    id: "znin2x4-defects-2023",
    authors: "Rahman, Md Habibur, Yang, J., Sun, Y., Mannodi-Kanakkithodi, A.",
    title: "Defect engineering in ZnIn\u2082X\u2084 (X=S, Se, Te) semiconductors for improved photocatalysis",
    journal: "Surfaces and Interfaces, 39, 102960",
    year: "2023",
    citations: 31,
    topics: ["defects", "dft", "catalysis_thermal"],
    link: "https://doi.org/10.1016/j.surfin.2023.102960",
    abstract: "We systematically investigate native point defects in ZnIn\u2082X\u2084 (X = S, Se, Te) photocatalysts using first-principles calculations. By mapping defect formation energies and charge transition levels across the three chalcogenides, we establish composition-dependent defect engineering strategies to optimize carrier concentrations and photocatalytic activity for water splitting applications.",
    highlights: [
      "Systematic first-principles investigation of native point defects in ZnIn\u2082X\u2084 (X = S, Se, Te) photocatalysts",
      "Maps defect formation energies and charge transition levels across the three chalcogenide compositions",
      "Establishes composition-dependent defect engineering strategies to optimize carrier concentrations",
      "Targets improved photocatalytic activity for water splitting applications through defect control",
    ],
  },
  {
    id: "jacs-2d-perovskite-2023",
    authors: "Singh, A., Yuan, B., Rahman, Md Habibur, et al.",
    title: "Two-Dimensional Halide Pb-Perovskite-Double Perovskite Epitaxial Heterostructures",
    journal: "J. Am. Chem. Soc., 145 (36), 19885-19893",
    year: "2023",
    citations: 55,
    topics: ["photovoltaics", "two_d", "dft"],
    link: "https://doi.org/10.1021/jacs.3c06127",
    abstract: "We report the first epitaxial heterostructures between 2D lead halide perovskites and lead-free double perovskites, achieving atomically sharp interfaces. Through a combination of advanced electron microscopy, spectroscopy, and DFT calculations, we characterize the interfacial band alignment and charge transfer properties, opening new possibilities for stable, efficient perovskite optoelectronic devices.",
    highlights: [
      "Reports the first epitaxial heterostructures between 2D lead halide perovskites and lead-free double perovskites",
      "Achieves atomically sharp interfaces characterized by advanced electron microscopy and spectroscopy",
      "DFT calculations characterize the interfacial band alignment and charge transfer properties",
      "Opens new possibilities for stable, efficient perovskite optoelectronic devices",
    ],
  },
  // 2022
  {
    id: "rbsnx3-2022",
    authors: "Rahman, Md Habibur, Jubair, Md, Rahaman, M.Z., Ahasan, M.S., Ostrikov, K.K., Roknuzzaman, Md",
    title: "RbSnX\u2083 (X=Cl, Br, I): promising lead-free metal halide perovskites for photovoltaics and optoelectronics",
    journal: "RSC Advances, 12 (12), 7497-7505",
    year: "2022",
    citations: 112,
    topics: ["photovoltaics", "dft"],
    link: "https://doi.org/10.1039/D2RA00414C",
    abstract: "We investigate RbSnX\u2083 (X = Cl, Br, I) as lead-free alternatives for perovskite photovoltaics using first-principles calculations. Analysis of structural, electronic, optical, and mechanical properties reveals favorable band gaps, strong optical absorption, and good mechanical stability, establishing these materials as promising candidates for environmentally sustainable optoelectronic applications.",
    highlights: [
      "First-principles investigation of RbSnX\u2083 (X = Cl, Br, I) as lead-free alternatives for perovskite photovoltaics",
      "Analysis of structural, electronic, optical, and mechanical properties reveals favorable band gaps",
      "Strong optical absorption and good mechanical stability established across all three compositions",
      "Identifies these materials as promising candidates for environmentally sustainable optoelectronic applications",
    ],
  },
  {
    id: "zno-re-2022",
    authors: "Rahman, Md Habibur, Rahaman, M.Z., Chowdhury, E.H., Motalab, M., Hossain, A.K.M.A., Roknuzzaman, Md",
    title: "Understanding the role of rare-earth metal doping on the electronic structure and optical characteristics of ZnO",
    journal: "Molecular Systems Design & Engineering, 7, 1516-1528",
    year: "2022",
    citations: 48,
    topics: ["dft", "catalysis_thermal"],
    link: "https://doi.org/10.1039/D2ME00093H",
    abstract: "Using density functional theory, we investigate the effects of rare-earth metal doping on the electronic and optical properties of ZnO. All tested RE-doped samples exhibit negative formation energies and mechanical stability. Doping with Ce, Nd, Pm, Sm, Eu, and Gd substantially increases absorption and optical conductivity in the visible range, while electronic band structure analysis reveals reduced effective bandgaps facilitating photoelectron transfer.",
    highlights: [
      "DFT study of rare-earth metal doping effects on electronic and optical properties of ZnO",
      "All RE-doped samples exhibit negative formation energies and mechanical stability",
      "Ce, Nd, Pm, Sm, Eu, and Gd doping substantially increases absorption and optical conductivity in the visible range",
      "Electronic band structure analysis reveals reduced effective bandgaps facilitating photoelectron transfer",
    ],
  },
  {
    id: "yx2si2-2022",
    authors: "Rahman, Md Habibur, Rahaman, M.Z., Motalab, M., Hossain, A.K.M.A.",
    title: "First-principles prediction of outstanding mechanical and thermodynamic properties of YX\u2082Si\u2082 (X= Pd and Rh) superconductors",
    journal: "Materials Today Communications 31, 103785",
    year: "2022",
    citations: 10,
    topics: ["dft", "catalysis_thermal"],
    link: "https://doi.org/10.1016/j.mtcomm.2022.103785",
    abstract: "We investigate the mechanical and thermodynamic properties of YX\u2082Si\u2082 (X = Pd, Rh) superconductors using first-principles calculations. Analysis of elastic constants, hardness, Debye temperature, and phonon properties reveals strong mechanical stability and favorable thermodynamic characteristics, establishing these materials as candidates for superconducting applications.",
    highlights: [
      "First-principles investigation of mechanical and thermodynamic properties of YX\u2082Si\u2082 (X = Pd, Rh) superconductors",
      "Analysis of elastic constants, hardness, Debye temperature, and phonon properties",
      "Reveals strong mechanical stability and favorable thermodynamic characteristics",
      "Establishes these materials as candidates for superconducting applications",
    ],
  },
  {
    id: "li-oxidation-2022",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Hong, S.",
    title: "Atomic-level investigation on the oxidation efficiency and corrosion resistance of lithium enhanced by the addition of two dimensional materials",
    journal: "RSC Advances 12 (9), 5458-5465",
    year: "2022",
    citations: 4,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1039/D1RA07659K",
    abstract: "We investigate the oxidation and corrosion resistance of lithium metal enhanced by two-dimensional material coatings using reactive molecular dynamics simulations. The addition of 2D materials such as graphene and hBN significantly improves the oxidation resistance of lithium surfaces, providing insights for designing protective coatings for lithium metal anodes in batteries.",
    highlights: [
      "Investigates oxidation and corrosion resistance of lithium metal enhanced by 2D material coatings",
      "Uses reactive molecular dynamics simulations to study Li surfaces coated with graphene and hBN",
      "2D material coatings significantly improve the oxidation resistance of lithium surfaces",
      "Provides insights for designing protective coatings for lithium metal anodes in batteries",
    ],
  },
  // 2021
  {
    id: "coolants-fem-2021",
    authors: "Redwan, D.A., Chowdhury, E.H., Rahman, Md Habibur, Prince, H.A.",
    title: "Numerical investigation on the electronic components' cooling for different coolants by finite element method",
    journal: "Heat Transfer, 50 (5), 4643-4655",
    year: "2021",
    citations: 5,
    topics: ["catalysis_thermal"],
    link: "https://doi.org/10.1002/htj.22093",
    abstract: "A numerical simulation of the cooling performance of an aluminium finned heat sink attached to a silicon chip in a rectangular chamber, cooled by convective heat transfer using nine commercially available gases.",
    highlights: [
      "Simulates the cooling performance of an aluminium finned heat sink attached to a silicon chip",
      "Places the heat sink in a rectangular chamber cooled by convective heat transfer",
      "Compares nine commercially available gases as coolants using the finite element method",
      "Identifies which coolant choices give the highest thermal performance for electronic components",
    ],
  },
  {
    id: "mos2-ox-2021",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Hong, S.",
    title: "High temperature oxidation of monolayer MoS\u2082 and its effect on mechanical properties: A ReaxFF molecular dynamics study",
    journal: "Surfaces and Interfaces 26, 101371",
    year: "2021",
    citations: 58,
    topics: ["two_d", "md_mech"],
    link: "https://www.sciencedirect.com/science/article/pii/S246802302100448X",
    abstract: "We investigate the oxidation kinetics of monolayer MoS\u2082 at elevated temperatures (1400-1800 K) using ReaxFF molecular dynamics. Oxidation starts by O\u2082 adsorption on S atoms and forms oxy-sulfide solid solution. Tensile simulations show oxidation notably degrades fracture strength, fracture strain, Young's modulus, and fracture toughness, with a phase transition from 2H to 1T phase observed in both pristine and oxidized MoS\u2082.",
    highlights: [
      "ReaxFF MD study of monolayer MoS\u2082 oxidation kinetics at elevated temperatures (1400-1800 K)",
      "Oxidation initiates by O\u2082 adsorption on S atoms, forming oxy-sulfide solid solution",
      "Tensile simulations show oxidation notably degrades fracture strength, fracture strain, Young's modulus, and fracture toughness",
      "Phase transition from 2H to 1T observed in both pristine and oxidized MoS\u2082 under tensile loading",
    ],
  },
  {
    id: "germanene-2021",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Redwan, D.A., Hong, S.",
    title: "Computational characterization of thermal and mechanical properties of single and bilayer germanene nanoribbon",
    journal: "Computational Materials Science, 190, 110272",
    year: "2021",
    citations: 40,
    topics: ["two_d", "md_mech", "catalysis_thermal"],
    link: "https://www.sciencedirect.com/science/article/abs/pii/S0927025620307229",
    abstract: "We employ equilibrium molecular dynamics simulations to reveal the mechanical strength, melting temperature, and phonon thermal conductivity of single-layer and bilayer germanene nanoribbon. Bilayer structures substantially reduce thermal conductivity compared to single-layer variants, while tensile strain increases phonon thermal conductivity. The study provides guidelines for engineering the thermal conductivity of germanene for flexible nanoelectronics and thermoelectric devices.",
    highlights: [
      "Equilibrium MD simulations reveal mechanical strength, melting temperature, and thermal conductivity of germanene nanoribbons",
      "Bilayer structures substantially reduce thermal conductivity compared to single-layer variants",
      "Tensile strain increases phonon thermal conductivity in germanene nanoribbons",
      "Provides guidelines for engineering thermal conductivity for flexible nanoelectronics and thermoelectrics",
    ],
  },
  {
    id: "silicene-2021",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Shahadat, M.R.B., Islam, M.M.",
    title: "Engineered defects to modulate the phonon thermal conductivity of silicene: A nonequilibrium molecular dynamics study",
    journal: "Computational Materials Science, 191, 110338",
    year: "2021",
    citations: 40,
    topics: ["defects", "two_d", "md_mech", "catalysis_thermal"],
    link: "https://doi.org/10.1016/j.commatsci.2021.110338",
    abstract: "We employ optimized Tersoff potential to investigate the thermal conductivity of pristine and defective silicene using non-equilibrium molecular dynamics simulations, analyzing the influence of temperature, carbon doping, and monovacancy concentration on phonon thermal conductivity along armchair and zigzag directions. The study offers a roadmap for engineering the thermal conductivity of silicene for the semiconductor industry.",
    highlights: [
      "NEMD with optimized Tersoff potential investigates thermal conductivity of pristine and defective silicene",
      "Analyzes influence of temperature, carbon doping, and monovacancy concentration on phonon thermal conductivity",
      "Studies thermal transport along both armchair and zigzag directions in silicene",
      "Offers a roadmap for engineering silicene thermal conductivity for the semiconductor industry",
    ],
  },
  {
    id: "cuni-creep-2021",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Redwan, D.A., Mitra, S., Hong, S.",
    title: "Nature of creep deformation in nanocrystalline cupronickel alloy: A molecular dynamics study",
    journal: "Results in Materials 10, 100191",
    year: "2021",
    citations: 26,
    topics: ["md_mech"],
    link: "https://www.sciencedirect.com/science/article/pii/S2590048X21000248",
    abstract: "We use molecular dynamics to study the tensile, thermodynamic, and creep resistance of nanocrystalline cupronickel alloy. As copper content increases from 0 to 100%, the steady-state creep rate exhibits approximately a 12% increment, and the Cu\u2080.\u2085Ni\u2080.\u2085 alloy's creep rate increases dramatically under elevated stress, temperature, and decreasing grain size.",
    highlights: [
      "MD study of tensile, thermodynamic, and creep resistance of nanocrystalline cupronickel alloy",
      "Steady-state creep rate exhibits approximately 12% increment as copper content increases from 0 to 100%",
      "Cu\u2080.\u2085Ni\u2080.\u2085 alloy creep rate increases dramatically under elevated stress, temperature, and decreasing grain size",
      "Provides fundamental understanding of creep deformation mechanisms in nanocrystalline CuNi systems",
    ],
  },
  {
    id: "stanene-hbn-2021",
    authors: "Rahman, Md Habibur, Islam, M.S., Islam, M.S., Chowdhury, E.H., Bose, P., Jayan, R., Islam, M.M.",
    title: "Phonon thermal conductivity of the stanene/hBN van der Waals heterostructure",
    journal: "Physical Chemistry Chemical Physics, 23 (18), 11028-11038",
    year: "2021",
    citations: 29,
    topics: ["two_d", "md_mech", "catalysis_thermal"],
    link: "https://doi.org/10.1039/D1CP00343G",
    abstract: "We employ classical non-equilibrium molecular dynamics to examine phonon thermal conductivity in hexagonal boron nitride-supported stanene. The bulk thermal conductivities at room temperature are ~15.20, ~550, and ~232 W m\u207B\u00B9 K\u207B\u00B9 for bare stanene, hBN, and stanene/hBN respectively, indicating intermediate thermal properties between constituents with applications in nanoelectronic and thermoelectric devices.",
    highlights: [
      "NEMD study of phonon thermal conductivity in hBN-supported stanene van der Waals heterostructure",
      "Room-temperature bulk thermal conductivities: ~15.20 (stanene), ~550 (hBN), ~232 W/mK (stanene/hBN)",
      "Heterostructure exhibits intermediate thermal properties between its constituent materials",
      "Relevant for nanoelectronic and thermoelectric device applications",
    ],
  },
  {
    id: "stanene-vdw-2021",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Redwan, D.A., Mitra, S., Hong, S.",
    title: "Characterization of the mechanical properties of van der Waals heterostructures of stanene adsorbed on graphene, hexagonal boron-nitride and silicon carbide",
    journal: "Physical Chemistry Chemical Physics, 23 (9), 5244-5253",
    year: "2021",
    citations: 21,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1039/D0CP06426B",
    abstract: "We employ molecular dynamics simulations to investigate tensile strength in van der Waals heterostructures combining stanene with graphene, hexagonal boron nitride, and silicon carbide under armchair and zigzag loading at varying strain rates. The Sn/SiC heterostructure exhibits the lowest tensile strength while zigzag loading demonstrates higher strain tolerance, providing design insights for electronic, optoelectronic, and energy storage applications.",
    highlights: [
      "MD simulations of tensile strength in stanene/graphene, stanene/hBN, and stanene/SiC van der Waals heterostructures",
      "Studies armchair and zigzag loading directions at varying strain rates",
      "Sn/SiC heterostructure exhibits the lowest tensile strength; zigzag loading shows higher strain tolerance",
      "Provides design insights for electronic, optoelectronic, and energy storage applications",
    ],
  },
  {
    id: "graphene-wse2-2021",
    authors: "Chowdhury, E.H., Rahman, Md Habibur, Fatema, S., Islam, M.M.",
    title: "Investigation of the mechanical properties and fracture mechanisms of graphene/WSe\u2082 vertical heterostructure: A molecular dynamics study",
    journal: "Computational Materials Science 188, 110231",
    year: "2021",
    citations: 48,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1016/j.commatsci.2020.110231",
    abstract: "We investigate the mechanical properties and fracture mechanisms of graphene/WSe\u2082 vertical heterostructures using molecular dynamics simulations. The effects of temperature, strain rate, and layer stacking on tensile behavior are systematically analyzed, revealing the role of interlayer interactions in determining the mechanical response of this 2D heterostructure.",
    highlights: [
      "MD investigation of mechanical properties and fracture mechanisms of graphene/WSe\u2082 vertical heterostructures",
      "Systematically analyzes effects of temperature, strain rate, and layer stacking on tensile behavior",
      "Reveals the role of interlayer interactions in determining heterostructure mechanical response",
      "Provides fundamental understanding of fracture mechanisms in this 2D heterostructure",
    ],
  },
  {
    id: "sic-2d-2021",
    authors: "Chowdhury, E.H., Rahman, Md Habibur, Hong, S.",
    title: "Tensile strength and fracture mechanics of two-dimensional nanocrystalline silicon carbide",
    journal: "Computational Materials Science 197, 110580",
    year: "2021",
    citations: 29,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1016/j.commatsci.2021.110580",
    abstract: "We investigate the tensile strength and fracture mechanics of two-dimensional nanocrystalline silicon carbide using molecular dynamics simulations. The effects of grain size, temperature, and strain rate on mechanical properties are systematically analyzed, providing insights into the deformation and failure mechanisms of this wide-bandgap semiconductor material.",
    highlights: [
      "MD investigation of tensile strength and fracture mechanics of 2D nanocrystalline silicon carbide",
      "Systematically analyzes effects of grain size, temperature, and strain rate on mechanical properties",
      "Provides insights into deformation and failure mechanisms of this wide-bandgap semiconductor",
      "Reveals fundamental fracture behavior relevant to SiC-based nanodevice applications",
    ],
  },
  {
    id: "nial-graded-2021",
    authors: "Mitra, S., Rahman, Md Habibur, Motalab, M., Rakib, T., Bose, P.",
    title: "Tuning the mechanical properties of functionally graded nickel and aluminium alloy at the nanoscale",
    journal: "RSC Advances 11 (49), 30705-30718",
    year: "2021",
    citations: 22,
    topics: ["md_mech"],
    link: "https://doi.org/10.1039/D1RA04571G",
    abstract: "We investigate the mechanical properties of functionally graded nickel-aluminium alloy at the nanoscale using molecular dynamics simulations. The effects of composition gradient, temperature, and strain rate on tensile behavior are systematically analyzed, revealing how functional grading can be used to tune mechanical properties for structural applications.",
    highlights: [
      "MD investigation of mechanical properties of functionally graded nickel-aluminium alloy at the nanoscale",
      "Analyzes effects of composition gradient, temperature, and strain rate on tensile behavior",
      "Reveals how functional grading can tune mechanical properties for structural applications",
      "Provides guidance on optimizing composition gradients for improved mechanical performance",
    ],
  },
  {
    id: "cdse-nw-2021",
    authors: "Chowdhury, E.H., Rahman, Md Habibur, Bose, P., Jayan, R., Islam, M.M.",
    title: "Atomistic investigation on the mechanical properties and failure behavior of zinc-blende cadmium selenide (CdSe) nanowire",
    journal: "Computational Materials Science, 186, 110001",
    year: "2021",
    citations: 34,
    topics: ["defects", "two_d", "md_mech"],
    link: "https://www.sciencedirect.com/science/article/abs/pii/S0927025620304924",
    abstract: "We investigate the mechanical properties and failure mechanism of zinc-blende CdSe nanowire at the atomistic level using molecular dynamics simulations. The effects of temperature (100-600 K), nanowire size, loading along different crystal directions, and vacancy defects on uniaxial tensile behavior are analyzed. Young's modulus and ultimate strength show inverse relationship with temperature and defects.",
    highlights: [
      "Atomistic MD study of mechanical properties and failure mechanism of zinc-blende CdSe nanowire",
      "Analyzes effects of temperature (100-600 K), nanowire size, crystal direction, and vacancy defects on tensile behavior",
      "Young's modulus and ultimate strength show inverse relationship with temperature and defect concentration",
      "Provides fundamental understanding of CdSe nanowire deformation and fracture at the atomic scale",
    ],
  },
  // 2020
  {
    id: "group4-tb-2020",
    authors: "Rahman, Md Habibur, Mitra, S., Redwan, D.A.",
    title: "Electronic Band Structure of Group IV 2D Materials: Graphene, Silicene, Germanene, Stanene using Tight Binding Approach",
    journal: "2020 2nd International Conference on Advanced Information and Communication Technology (ICAICT), 207-212",
    year: "2020",
    citations: 8,
    topics: ["two_d"],
    link: "https://doi.org/10.1109/ICAICT51780.2020.9333480",
    abstract: "2D nanomaterials such as graphene, silicene, germanene and stanene are among the emerging materials for transistor scaling, with potential application in electronic, semiconductor and optoelectronic devices. Here the nearest neighbour tight-binding approach is used to extract the electronic band structure of these analogous 2D nanomaterials across armchair nanoribbon widths.",
    highlights: [
      "Applies a nearest neighbour tight-binding approach to graphene, silicene, germanene and stanene nanoribbons",
      "Extracts bandgaps of 1.91, 0.79, 0.80 and 0.60 eV for the four narrow 4-atom armchair nanoribbons",
      "Shows the gap collapsing to 0.35, 0.15, 0.15 and 0.11 eV at the wider 25-atom ribbon width",
      "Frames the results against the needs of transistor scaling in group IV two-dimensional materials",
    ],
  },
  {
    id: "gan-nw-2020",
    authors: "Rahman, Md Habibur, Mitra, S., Motalab, M., Rakib, T.",
    title: "Investigation on the Temperature and Size Dependent Mechanical Properties and Failure Behavior of Zinc Blende (ZB) Gallium Nitride (GaN) Semiconducting Nanowire",
    journal: "2020 IEEE Region 10 Symposium (TENSYMP), 22-25",
    year: "2020",
    citations: 7,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1109/TENSYMP50017.2020.9230906",
    abstract: "The mechanical properties of gallium nitride nanowire have drawn attention because of its use as an electronic and semiconducting material in LEDs, transistors, radars and Li-Fi communication systems. Molecular dynamics simulations with the Stillinger-Weber potential are used to explore the temperature-dependent mechanical properties of zinc-blende GaN nanowire under tensile loading from 100 K to 600 K.",
    highlights: [
      "Uses molecular dynamics with the Stillinger-Weber potential to load zinc-blende GaN nanowire in tension",
      "Varies temperature from 100 K to 600 K and tracks the resulting mechanical response",
      "Separates the temperature dependence from the size dependence of strength and failure",
      "Connects the results to GaN device use in LEDs, transistors, radars and Li-Fi systems",
    ],
  },
  {
    id: "heat-exchanger-2020",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Redwan, D.A., Prince, H.A., Amin, M.R.",
    title: "Numerical Investigation of Convective Heat Transfer on a Dynamic Wall Heat Exchanger With Varying Amplitude and Frequency",
    journal: "ASME International Mechanical Engineering Congress and Exposition, Volume 11: Heat Transfer and Thermal Engineering",
    year: "2020",
    citations: 3,
    topics: ["catalysis_thermal"],
    link: "https://doi.org/10.1115/IMECE2020-23342",
    abstract: "A study of the thermo-hydraulic performance of a dynamic wall heat exchanger as the amplitude and frequency of the oscillating waveform are varied, with the lower wall under constant heat flux and the upper insulating wall deforming sinusoidally.",
    highlights: [
      "Investigates the thermo-hydraulic performance of a dynamic wall heat exchanger",
      "Varies both the amplitude and the frequency of the oscillating wall waveform",
      "Holds the lower wall at constant heat flux while the upper insulating wall deforms sinusoidally",
      "Maps how the oscillation parameters trade heat transfer against hydraulic cost",
    ],
  },
  {
    id: "nanofluid-solar-2020",
    authors: "Redwan, D.A., Rahman, Md Habibur, Prince, H.A., Chowdhury, E.H., Amin, M.R.",
    title: "Influence of Cu-Water and CNT-Water Nanofluid on Natural Convection Heat Transfer in a Triangular Solar Collector",
    journal: "ASME International Mechanical Engineering Congress and Exposition, Volume 11: Heat Transfer and Thermal Engineering",
    year: "2020",
    citations: 1,
    topics: ["catalysis_thermal"],
    link: "https://doi.org/10.1115/IMECE2020-23191",
    abstract: "A numerical study of natural convection heat transfer in a right triangular solar collector filled with CNT-water and Cu-water nanofluids, with the inclined and bottom walls held at different temperatures.",
    highlights: [
      "Studies natural convection heat transfer in a right triangular solar collector",
      "Compares CNT-water and Cu-water nanofluids as the working fluid",
      "Holds the inclined and bottom walls at different temperatures to drive the convection",
      "Quantifies how nanoparticle choice changes collector heat transfer performance",
    ],
  },
  {
    id: "ultrasound-fem-2020",
    authors: "Chowdhury, E.H., Rahman, Md Habibur, Prince, H.A., Redwan, D.A., Rozin, E.H.",
    title: "Investigation on High Frequency Based Ultrasound Tissue Therapy by Finite Element Method",
    journal: "2020 2nd International Conference on Advanced Information and Communication Technology (ICAICT), 1-6",
    year: "2020",
    citations: 1,
    topics: ["catalysis_thermal"],
    link: "https://doi.org/10.1109/ICAICT51780.2020.9333533",
    abstract: "High-intensity focused ultrasound is used both in cancer diagnosis and treatment and as a non-invasive cosmetic procedure for skin lifting and tightening. This model determines the effect of varying transducer frequency on the thermal response in the focal zone of a tissue phantom using multiphysics modelling.",
    highlights: [
      "Models high-intensity focused ultrasound therapy in a tissue phantom by finite element method",
      "Couples the Helmholtz pressure acoustic equation with Pennes' bio-heat and Stefan-Boltzmann equations",
      "Solves the coupled system using the Galerkin weighted residual finite element method",
      "Determines how transducer frequency changes the thermal response in the focal zone",
    ],
  },
  {
    id: "si-graphene-2020",
    authors: "Rahman, Md Habibur, Mitra, S., Motalab, M., Bose, P.",
    title: "Investigation on the mechanical properties and fracture phenomenon of silicon doped graphene by molecular dynamics simulation",
    journal: "RSC Advances 10 (52), 31318-31332",
    year: "2020",
    citations: 52,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1039/D0RA06085B",
    abstract: "We investigate the mechanical properties and fracture phenomenon of silicon-doped graphene using molecular dynamics simulations. The effects of silicon doping concentration, temperature, and strain rate on tensile behavior are systematically analyzed, revealing how silicon substitution modifies the mechanical response and fracture mechanisms of graphene.",
    highlights: [
      "MD investigation of mechanical properties and fracture of silicon-doped graphene",
      "Systematically analyzes effects of Si doping concentration, temperature, and strain rate on tensile behavior",
      "Reveals how silicon substitution modifies the mechanical response and fracture mechanisms of graphene",
      "Provides insights into doping-induced changes in graphene mechanical performance",
    ],
  },
  {
    id: "gesi-alloy-2020",
    authors: "Rahman, Md Habibur, Chowdhury, E.H., Islam, M.M.",
    title: "Understanding mechanical properties and failure mechanism of germanium-silicon alloy at nanoscale",
    journal: "Journal of Nanoparticle Research 22, 1-12",
    year: "2020",
    citations: 33,
    topics: ["two_d", "md_mech"],
    link: "https://doi.org/10.1007/s11051-020-05040-0",
    abstract: "We investigate the mechanical properties and failure mechanisms of germanium-silicon alloy at the nanoscale using molecular dynamics simulations. The effects of composition, temperature, and crystal orientation on tensile behavior are systematically analyzed, providing fundamental insights into the deformation and fracture of this semiconductor alloy.",
    highlights: [
      "MD investigation of mechanical properties and failure mechanisms of Ge-Si alloy at the nanoscale",
      "Analyzes effects of composition, temperature, and crystal orientation on tensile behavior",
      "Provides fundamental insights into deformation and fracture of this semiconductor alloy",
      "Covers the full composition range to establish structure-property relationships",
    ],
  },
  {
    id: "bismuthene-2020",
    authors: "Chowdhury, E.H., Rahman, Md Habibur, Bose, P., Jayan, R., Islam, M.M.",
    title: "Atomic-scale analysis of the physical strength and phonon transport mechanisms of monolayer \u03B2-bismuthene",
    journal: "Physical Chemistry Chemical Physics 22 (48), 28238-28255",
    year: "2020",
    citations: 30,
    topics: ["two_d", "md_mech", "catalysis_thermal"],
    link: "https://doi.org/10.1039/D0CP04785F",
    abstract: "We perform atomic-scale analysis of the physical strength and phonon transport mechanisms of monolayer \u03B2-bismuthene using molecular dynamics simulations. The mechanical properties, thermal conductivity, and phonon dispersion are systematically characterized, providing fundamental understanding of this topological insulator material for thermoelectric and spintronic applications.",
    highlights: [
      "Atomic-scale MD analysis of physical strength and phonon transport in monolayer \u03B2-bismuthene",
      "Systematically characterizes mechanical properties, thermal conductivity, and phonon dispersion",
      "Provides fundamental understanding of this topological insulator material",
      "Relevant for thermoelectric and spintronic applications",
    ],
  },
];

const FEATURED_IDS = [
  "defect-ff-2026",
  "chalco-solar-2026",
  "defect-review-2025",
  "gnn-defects-2024",
];

const SUMMARY_ITEMS = [
  "4+ years of experience in data-driven materials discovery and atomistic modeling, with publications in top-tier journals.",
  "3+ years of developing and deploying AI models and open science tools on nanoHUB.",
  "Recipient of the 2025 MRS Graduate Student Award, Boston.",
  "Recipient of the Vashti L. Magoon Research Excellence Award from Purdue University.",
  "Recipient of high-performance computing allocations from NSF ACCESS and Argonne National Laboratory.",
  "Recipient of the Materials Informatics Fellowship from GE Aerospace for Summer 2025 internship.",
  "Toyota Research Institute Prize, 2025 AI & ML for Microscopy Hackathon.",
  "Abstrax Prize, 2025 LLM Hackathon for Applications in Materials Science and Engineering.",
  "First place, 2025 NanoArtography Competition promoting nanoscience through art.",
];

const RESEARCH_KEYWORDS = [
  { label: "Modelling & simulations of materials", color: "#2b5c8a", topic: "dft" },
  { label: "AI/ML for accelerated materials discovery", color: "#6b3f8a", topic: "ml_ai" },
  { label: "Defect engineering in semiconductors", color: "#a52a1a", topic: "defects" },
  { label: "Photovoltaics", color: "#2f6b3a", topic: "photovoltaics" },
  { label: "Agentic system design for simulations at scale", color: "#6b3f8a", topic: "ml_ai" },
  { label: "High-throughput DFT databases", color: "#b07d12", topic: "dft" },
  { label: "Graph neural networks (GNN)", color: "#6b3f8a", topic: "ml_ai" },
  { label: "Machine learning force fields", color: "#c2551f", topic: "ml_ai" },
  { label: "Active learning & uncertainty quantification", color: "#33566e", topic: "ml_ai" },
  { label: "LLM-based data mining (LangGraph)", color: "#1f7a7a", topic: "ml_ai" },
];

const CONFERENCES = [
  {
    title: "Data-Driven Discovery of Ternary and Quaternary Chalcogenide Semiconductors for Photovoltaics",
    venue: "2025 MRS Fall Meeting & Exhibit, Boston, MA",
    date: "Dec 2025",
    year: "2025",
    link: "https://www.mrs.org/meetings-events/annual-meetings/archive/meeting/presentations/view/2025-mrs-fall-meeting/2025-mrs-fall-meeting-4377025",
  },
  {
    title: "Learning Defect Thermodynamics in Chalcogenide Semiconductors Using a Graph Neural Network Force Field",
    venue: "2025 MRS Fall Meeting & Exhibit, Boston, MA",
    date: "Dec 2025",
    year: "2025",
    link: "https://www.mrs.org/meetings-events/annual-meetings/archive/meeting/presentations/view/2025-mrs-fall-meeting/2025-mrs-fall-meeting-4376462",
  },
  {
    title: "Rational Computational Design of Next-Generation Semiconductors (Invited Talk)",
    venue: "Cyberinfrastructure Symposium, Purdue University",
    date: "Oct 2025",
    year: "2025",
    link: "https://www.rcac.purdue.edu/symposiums/cyberinfrastructure/wl-2025",
  },
  {
    title: "Tailoring Semiconductor Defect Properties using Multi-fidelity Graph Neural Networks and Active Learning",
    venue: "APS Global Physics Summit, Anaheim, CA",
    date: "Mar 2025",
    year: "2025",
    link: "https://summit.aps.org/events/MAR-C49/5",
  },
  {
    title: "Data-Driven Discovery of Novel Chalcogenides for Photovoltaics",
    venue: "2024 MRS Fall Meeting & Exhibit, Boston, MA",
    date: "Dec 2024",
    year: "2024",
    link: "https://www.mrs.org/meetings-events/annual-meetings/2024-mrs-fall-meeting/symposium-sessions/presentations/view/2024-fall-meeting/2024-fall-meeting-4149616",
  },
  {
    title: "Tailoring Semiconductor Defect Properties Using Graph Neural Networks and Active Learning",
    venue: "2024 MRS Fall Meeting & Exhibit, Boston, MA",
    date: "Dec 2024",
    year: "2024",
    link: "https://www.mrs.org/meetings-events/annual-meetings/2024-mrs-fall-meeting/symposium-sessions/presentations/view/2024-fall-meeting/2024-fall-meeting-4148678",
  },
  {
    title: "Accelerating Defect Predictions in Semiconductors Using Crystal Graphs",
    venue: "MS&T Fall 2024 Meeting, Pittsburgh, PA",
    date: "Oct 2024",
    year: "2024",
    link: "https://www.programmaster.org/PM/PM.nsf/ApprovedAbstracts/C034017F310DDE4285258B0F00685A59?OpenDocument",
  },
  {
    title: "Accelerating Defect Predictions in Semiconductors Using Graph Neural Networks",
    venue: "AIMS, NIST",
    date: "July 2023",
    year: "2023",
  },
];

const AWARDS = [
  {
    year: "2025",
    title: "AI/ML for Microscopy Hackathon, Toyota Research Institute Prize",
    org: "DeepScan Pro",
    link: "https://kaliningroup.github.io/mic_hackathon_2/awards/",
    github: "https://github.com/msehabibur/mic-hackathon-25",
  },
  {
    year: "2025",
    title: "NanoArtography Competition Award",
    org: "Promoting nanoscience through art",
    link: "https://www.nanoartography.org/2025",
  },
  {
    year: "2025",
    title: "MRS Graduate Student Award",
    org: "Materials Research Society, Boston",
    link: "https://www.mrs.org/advancing-careers/award-central/spring-awards/graduate-student-awards/past-recipients",
  },
  {
    year: "2025",
    title: "LLM Hackathon for Applications in Materials Science & Chemistry, Abstrax Prize",
    org: "LLM Hackathon for Materials Science & Engineering",
    link: "https://llmhackathon.github.io/awards/",
    github: "https://github.com/msehabibur/gcxgc_peakcards",
  },
  {
    year: "2025",
    title: "Vashti L. Magoon Research Excellence Award",
    org: "Purdue University",
    link: "https://engineering.purdue.edu/Engr/People/Awards/Graduate/ptRecipientListing?group_id=237384&show_sub_groups=1",
  },
  {
    year: "2025",
    title: "Materials Informatics Fellowship",
    org: "GE Aerospace, Summer 2025 Internship",
  },
  {
    year: "2024",
    title: "Frederick N. Andrews Environmental Travel Grant ($1,500)",
    org: "Purdue University Graduate School. Selected from interdisciplinary applications across Purdue University for conference travel expenses.",
  },
];

const SOFTWARE = [
  {
    name: "DefectDB",
    subtitle: "An Open-Source Infrastructure for Defect Thermodynamics in II-VI Semiconductors",
    meta: "Rahman, Md Habibur & Mannodi-Kanakkithodi, A. · nanoHUB Tool (2026)",
    url: "https://nanohub.org/tools/defectdatabase",
    tags: [
      { label: "HSE+SOC DFT", color: "#a52a1a" },
      { label: "II-VI semiconductors", color: "#2f6b3a" },
    ],
    features: [
      "Curated database of defect formation energies and transition levels using HSE+SOC level of theory",
      "High-throughput DFT defect calculations for Cd/Zn-S/Se/Te compounds",
      "Interactive web interface for querying defect properties by composition",
      "Open-access deployment on nanoHUB for the research community",
    ],
  },
  {
    name: "ChalcoDB",
    subtitle: "An Open-Source Informatics Platform for Data-Driven Design of I-II-IV-VI and I-III-VI Semiconductors",
    meta: "Rahman, Md Habibur & Mannodi-Kanakkithodi, A. · nanoHUB Tool (2026)",
    url: "https://nanohub.org/resources/chalcodb",
    tags: [
      { label: "Chalcogenides", color: "#2f6b3a" },
      { label: "ML screening", color: "#6b3f8a" },
    ],
    features: [
      "DFT dataset covering multinary chalcogenide semiconductors",
      "Band gap, formation energy, and stability predictions across compositions",
      "ML models for rapid property screening beyond the training set",
      "Interactive platform for materials selection and visualization",
    ],
  },
  {
    name: "Materials Informatics Studio",
    subtitle: "An Integrated nanoHUB Platform for Computational Material Design",
    meta: "Rahman, Md Habibur; Desai, Rushik & Mannodi-Kanakkithodi, Arun Kumar · nanoHUB Tool (2026)",
    url: "https://nanohub.org/tools/mataistudio",
    tags: [
      { label: "ML force fields", color: "#b07d12" },
      { label: "Defects, surfaces & NEB", color: "#2b5c8a" },
    ],
    features: [
      "Interactive toolkit leveraging universal ML force fields (M3GNet, CHGNet, MACE-MP) for near-DFT accuracy at 3-4 orders of magnitude lower cost",
      "Universal Defect Simulator: end-to-end defect characterization with MD capabilities (NVT, NPT, Langevin ensembles)",
      "Surface Adsorption Simulator: automated slab generation, 50+ molecule library, and adsorption site detection for catalysis studies",
      "Diffusion Pathway Simulator: NEB methods with MLFF acceleration for migration barrier mapping and ion transport prediction",
    ],
  },
];

const YEARS = [...new Set(PUBLICATIONS.map((p) => p.year))].sort((a, b) => Number(b) - Number(a));
const CONF_YEARS = [...new Set(CONFERENCES.map((c) => c.year))].sort((a, b) => Number(b) - Number(a));

function BrandMark() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" strokeWidth="5.5" />
      <line x1="50" y1="7" x2="50" y2="39" stroke="currentColor" strokeWidth="2.4" />
      <line x1="50" y1="61" x2="50" y2="93" stroke="currentColor" strokeWidth="2.4" />
      <line x1="7" y1="50" x2="39" y2="50" stroke="currentColor" strokeWidth="2.4" />
      <line x1="61" y1="50" x2="93" y2="50" stroke="currentColor" strokeWidth="2.4" />
      <polygon
        points="50,20 76,65 24,65"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinejoin="miter"
      />
      <circle cx="50" cy="50" r="6.5" fill="var(--accent)" />
    </svg>
  );
}

function isFirstAuthor(pub) {
  return pub.authors.startsWith("Rahman,");
}

function computeStats(pubs) {
  const citations = pubs.map((p) => p.citations || 0).sort((a, b) => b - a);
  const totalCitations = citations.reduce((sum, n) => sum + n, 0);
  let hIndex = 0;
  for (let i = 0; i < citations.length; i += 1) {
    if (citations[i] >= i + 1) hIndex = i + 1;
  }
  const i10Index = citations.filter((n) => n >= 10).length;
  const firstAuthor = pubs.filter(isFirstAuthor).length;
  return { totalCitations, hIndex, i10Index, firstAuthor };
}

export default function AboutMeModule({ dark, onToggleDark }) {
  const [tab, setTab] = useState(() => {
    if (typeof window === "undefined") return "overview";
    const t = new URLSearchParams(window.location.search).get("tab");
    return t && VALID_TABS.has(t) ? t : "overview";
  });

  // Publications board state
  const [pubQuery, setPubQuery] = useState("");
  const [pubTopic, setPubTopic] = useState("all");
  const [pubAuthorship, setPubAuthorship] = useState("all");
  const [pubYears, setPubYears] = useState([]);
  const [pubSort, setPubSort] = useState("newest");
  const [moreOpen, setMoreOpen] = useState(false);
  const [expandedPubId, setExpandedPubId] = useState(null);

  // Conferences board state
  const [confQuery, setConfQuery] = useState("");
  const [confYear, setConfYear] = useState("all");

  const stats = useMemo(() => computeStats(PUBLICATIONS), []);

  const featuredPubs = useMemo(
    () => FEATURED_IDS.map((id) => PUBLICATIONS.find((p) => p.id === id)).filter(Boolean),
    []
  );

  const topicCounts = useMemo(() => {
    const map = {};
    for (const t of PUB_TOPICS) map[t.id] = 0;
    for (const p of PUBLICATIONS) {
      for (const tid of p.topics) map[tid] = (map[tid] || 0) + 1;
    }
    return map;
  }, []);

  const activeExtraFilterCount = (pubAuthorship !== "all" ? 1 : 0) + (pubYears.length > 0 ? 1 : 0);

  const filteredPubs = useMemo(() => {
    const q = pubQuery.trim().toLowerCase();
    const list = PUBLICATIONS.filter((p) => {
      if (pubTopic !== "all" && !p.topics.includes(pubTopic)) return false;
      if (pubAuthorship === "first" && !isFirstAuthor(p)) return false;
      if (pubAuthorship === "co" && isFirstAuthor(p)) return false;
      if (pubYears.length > 0 && !pubYears.includes(p.year)) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.authors} ${p.journal} ${p.year} ${p.abstract || ""}`.toLowerCase();
      return hay.includes(q);
    });
    if (pubSort === "cited") {
      return [...list].sort((a, b) => (b.citations || 0) - (a.citations || 0) || Number(b.year) - Number(a.year));
    }
    if (pubSort === "oldest") {
      return [...list].sort((a, b) => Number(a.year) - Number(b.year));
    }
    return list;
  }, [pubQuery, pubTopic, pubAuthorship, pubYears, pubSort]);

  const filteredConfs = useMemo(() => {
    const q = confQuery.trim().toLowerCase();
    return CONFERENCES.filter((c) => {
      if (confYear !== "all" && c.year !== confYear) return false;
      if (!q) return true;
      return `${c.title} ${c.venue} ${c.date}`.toLowerCase().includes(q);
    });
  }, [confQuery, confYear]);

  const selectTab = (nextTab) => {
    setTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "overview") url.searchParams.delete("tab");
      else url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  };

  useEffect(() => {
    const onPop = () => {
      const t = new URLSearchParams(window.location.search).get("tab");
      setTab(t && VALID_TABS.has(t) ? t : "overview");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const jumpToPub = (id) => {
    setPubQuery("");
    setPubTopic("all");
    setPubAuthorship("all");
    setPubYears([]);
    setExpandedPubId(id);
    selectTab("publications");
  };

  const jumpToTopic = (topicId) => {
    setPubQuery("");
    setPubTopic(topicId);
    setPubAuthorship("all");
    setPubYears([]);
    setExpandedPubId(null);
    selectTab("publications");
  };

  const toggleYear = (yr) => {
    setPubYears((prev) => (prev.includes(yr) ? prev.filter((y) => y !== yr) : [...prev, yr]));
  };

  const clearPubFilters = () => {
    setPubQuery("");
    setPubTopic("all");
    setPubAuthorship("all");
    setPubYears([]);
  };

  const hasPubFilters = pubQuery.trim() !== "" || pubTopic !== "all" || pubAuthorship !== "all" || pubYears.length > 0;

  return (
    <div className="sbb-page">
      {/* Compact editorial top bar (SBB /board/ header) */}
      <header className="sbb-header">
        <button
          type="button"
          className="sbb-brand"
          onClick={() => selectTab("overview")}
          aria-label="Md Habibur Rahman, Overview"
        >
          <BrandMark />
          <span>Md Habibur Rahman</span>
        </button>

        <div className="sbb-nav-wrap">
          <nav className="sbb-nav" aria-label="Main">
            {TABS.map((t) =>
              t.id === "blog" ? (
                <a key={t.id} href="/blog">
                  <span>{t.label}</span>
                  <ArrowUpRight size={13} strokeWidth={1.8} />
                </a>
              ) : (
                <button
                  key={t.id}
                  type="button"
                  aria-current={tab === t.id ? "page" : undefined}
                  onClick={() => selectTab(t.id)}
                >
                  {t.label}
                </button>
              )
            )}
          </nav>

          {onToggleDark && (
            <button
              type="button"
              className="sbb-theme-btn"
              onClick={onToggleDark}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
              <span>{dark ? "Light" : "Dark"}</span>
            </button>
          )}
        </div>
      </header>

      <main id="main">
        {/* ═══ OVERVIEW ═══ */}
        {tab === "overview" && (
          <>
            <section className="sbb-lead">
              <div>
                <div className="sbb-identity">
                  <img
                    src="/habibur.jpeg?v=2"
                    alt="Md Habibur Rahman"
                    className="sbb-portrait"
                  />
                  <div>
                    <h1 className="sbb-lead-title">Md Habibur Rahman</h1>
                    <p className="sbb-role">
                      Postdoctoral Researcher, Lawrence Berkeley National Laboratory
                    </p>
                  </div>
                </div>

                <p className="sbb-lede">
                  Computational materials discovery at atomic scale.{" "}
                  <span className="sbb-lede-accent">
                    Semiconductor defect physics, machine learning force fields, and agentic simulation workflows.
                  </span>
                </p>

                <div className="sbb-ctas">
                  <button
                    type="button"
                    className="sbb-btn solid"
                    onClick={() => selectTab("publications")}
                  >
                    <span>Browse publications</span>
                    <ArrowRight size={15} strokeWidth={1.8} />
                  </button>
                  <a className="sbb-btn" href="/blog">
                    <span>Open MicroLab</span>
                    <ArrowUpRight size={15} strokeWidth={1.8} />
                  </a>
                </div>

                <div className="sbb-links-bar">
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
                  <span>·</span>
                  <a
                    href="https://www.linkedin.com/in/habibur-rahman-918466411/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    LinkedIn
                  </a>
                  <span>·</span>
                  <a
                    href="https://nanohub.org/members/274968/contributions"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    nanoHUB
                  </a>
                  <span>·</span>
                  <a
                    href="https://github.com/msehabibur/DeepMSE"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Tutorial
                  </a>
                </div>

                <div className="sbb-links-bar">
                  <a href="mailto:mhrahman@lbl.gov">mhrahman@lbl.gov</a>
                  <span>·</span>
                  <a href="mailto:rahma103@purdue.edu">rahma103@purdue.edu</a>
                  <span>·</span>
                  <a href="mailto:imd.habiburrahman@gmail.com">imd.habiburrahman@gmail.com</a>
                </div>
              </div>

              {/* Right rail matching SBB homepage "Most wanted" */}
              <div className="sbb-wanted">
                <h2 className="sbb-kick">Selected publications</h2>
                <ul>
                  {featuredPubs.map((pub) => (
                    <li key={pub.id}>
                      <button
                        type="button"
                        className="sbb-wanted-btn"
                        onClick={() => jumpToPub(pub.id)}
                      >
                        <span className="sbb-wt-yr">{pub.year}</span>
                        <span>
                          <span className="sbb-wt-title">{pub.title}</span>
                          <span className="sbb-wt-meta">{pub.journal}</span>
                        </span>
                        <span className="sbb-wt-cit">
                          {pub.citations > 0 ? `${pub.citations} cit.` : "2026"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="sbb-more-link"
                  onClick={() => selectTab("publications")}
                >
                  <span>See all {PUBLICATIONS.length} publications</span>
                  <ArrowRight size={13} strokeWidth={2} />
                </button>
              </div>
            </section>

            {/* 3-column tinted summary band (exact SBB .parts) */}
            <section className="sbb-parts" aria-label="Research record overview">
              <button
                type="button"
                className="sbb-part"
                onClick={() => selectTab("publications")}
              >
                <span className="sbb-part-label">Publications</span>
                <span className="sbb-part-stat">{PUBLICATIONS.length} papers</span>
                <span className="sbb-part-desc">
                  {stats.totalCitations} citations, h-index {stats.hIndex}, and i10-index {stats.i10Index} across defect physics, ML force fields, and photovoltaics.
                </span>
              </button>

              <button
                type="button"
                className="sbb-part"
                onClick={() => selectTab("software")}
              >
                <span className="sbb-part-label">Open software</span>
                <span className="sbb-part-stat">{SOFTWARE.length} nanoHUB tools</span>
                <span className="sbb-part-desc">
                  DefectDB, ChalcoDB, and Materials Informatics Studio deployed for community screening.
                </span>
              </button>

              <a className="sbb-part" href="/blog">
                <span className="sbb-part-label">Interactive modules</span>
                <span className="sbb-part-stat">12 MicroLab chapters</span>
                <span className="sbb-part-desc">
                  Self-contained visual guides from quantum mechanics and DFT to ML force fields.
                </span>
              </a>
            </section>

            {/* 2-column main + aside */}
            <section className="sbb-grid-main">
              <div>
                <h2 className="sbb-section-head">Summary & honors</h2>
                <ol className="sbb-summary-list">
                  {SUMMARY_ITEMS.map((item, i) => (
                    <li key={i}>
                      <span className="sbb-summary-idx">{String(i + 1).padStart(2, "0")}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <aside className="sbb-aside">
                <h2 className="sbb-section-head">Research keywords</h2>
                <div className="sbb-dom-grid">
                  {RESEARCH_KEYWORDS.map((kw) => (
                    <button
                      key={kw.label}
                      type="button"
                      className="sbb-dom"
                      style={{ "--dom": kw.color }}
                      onClick={() => jumpToTopic(kw.topic)}
                      title="Filter publications in this area"
                    >
                      {kw.label}
                    </button>
                  ))}
                </div>

                <div className="sbb-box">
                  <div className="sbb-box-hd">
                    <span>Doctoral thesis</span>
                    <span>Purdue University, 2026</span>
                  </div>
                  <div className="sbb-box-bd">
                    <div style={{ fontFamily: "var(--serif)", fontSize: 15.5, color: "var(--ink)", marginBottom: 8 }}>
                      Simulating and Understanding Defects in Semiconductors Using Density Functional Theory and Machine Learning
                    </div>
                    <div style={{ marginBottom: 10, color: "var(--muted)", fontSize: 12.5 }}>
                      PhD in Materials Engineering · CGPA 3.91 / 4.00
                    </div>
                    <a
                      href="https://hammer.purdue.edu/articles/thesis/SIMULATING_AND_UNDERSTANDING_DEFECTS_IN_SEMICONDUCTORS_USING_DENSITY_FUNCTIONAL_THEORY_AND_MACHINE_LEARNING/32336814"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sbb-btn sbb-btn-sm"
                    >
                      <span>Read dissertation</span>
                      <ExternalLink size={12} strokeWidth={1.8} />
                    </a>
                  </div>
                </div>
              </aside>
            </section>
          </>
        )}

        {/* ═══ EDUCATION ═══ */}
        {tab === "education" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Education</h1>
              <p className="sbb-sub">Academic degrees in materials and mechanical engineering.</p>
            </header>

            <ul className="sbb-timeline">
              <li>
                <span className="sbb-tl-date">Aug 2022 to May 2026</span>
                <div>
                  <div className="sbb-tl-title">Purdue University</div>
                  <div className="sbb-tl-place">West Lafayette, Indiana, USA</div>
                  <div className="sbb-tl-body">
                    <div>
                      <strong>PhD in Materials Engineering</strong> · CGPA 3.91 / 4.00
                    </div>
                    <div style={{ marginTop: 8 }}>
                      Thesis:{" "}
                      <a
                        href="https://hammer.purdue.edu/articles/thesis/SIMULATING_AND_UNDERSTANDING_DEFECTS_IN_SEMICONDUCTORS_USING_DENSITY_FUNCTIONAL_THEORY_AND_MACHINE_LEARNING/32336814"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "var(--accent)" }}
                      >
                        Simulating and Understanding Defects in Semiconductors Using Density Functional Theory and Machine Learning
                      </a>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <a
                        href="https://engineering.purdue.edu/MSE/people/ptGradStudent?id=277454"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sbb-btn sbb-btn-sm"
                      >
                        <span>View Purdue profile</span>
                        <ExternalLink size={12} strokeWidth={1.8} />
                      </a>
                    </div>
                  </div>
                </div>
              </li>

              <li>
                <span className="sbb-tl-date">Mar 2016 to Mar 2021</span>
                <div>
                  <div className="sbb-tl-title">
                    Bangladesh University of Engineering and Technology (BUET)
                  </div>
                  <div className="sbb-tl-place">Dhaka, Bangladesh</div>
                  <div className="sbb-tl-body">
                    <strong>Bachelor of Science in Mechanical Engineering</strong>
                  </div>
                </div>
              </li>
            </ul>
          </section>
        )}

        {/* ═══ RESEARCH ═══ */}
        {tab === "research" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Research</h1>
              <p className="sbb-sub">
                Atomistic simulations, machine learning force fields, and agentic workflows for materials discovery.
              </p>
            </header>

            <h2 className="sbb-section-head">Atomistic simulations & AI workflow</h2>
            <div className="sbb-workflow">
              <div className="sbb-wf-pair">
                <div className="sbb-box" style={{ marginBottom: 0 }}>
                  <div className="sbb-box-hd">
                    <span>First-principles simulations</span>
                    <span className="sbb-muted">Quantum scale</span>
                  </div>
                  <div className="sbb-box-bd">
                    <div>Density functional theory (VASP)</div>
                    <div>GGA and HSE06 hybrid functionals</div>
                  </div>
                </div>

                <div className="sbb-box" style={{ marginBottom: 0 }}>
                  <div className="sbb-box-hd">
                    <span>Classical simulations</span>
                    <span className="sbb-muted">Atomistic scale</span>
                  </div>
                  <div className="sbb-box-bd">
                    <div>Molecular dynamics (LAMMPS)</div>
                    <div>ReaxFF and EAM interatomic potentials</div>
                  </div>
                </div>
              </div>

              <div className="sbb-wf-arrow" aria-hidden="true">
                <ArrowDown size={18} strokeWidth={1.8} />
              </div>

              <div className="sbb-box" style={{ marginBottom: 0 }}>
                <div className="sbb-box-hd">
                  <span>Data-driven modeling & AI</span>
                  <span className="sbb-muted">Surrogate learning & automation</span>
                </div>
                <div className="sbb-box-bd">
                  <div className="sbb-dom-grid" style={{ marginBottom: 0 }}>
                    <span className="sbb-dom" style={{ "--dom": "#b07d12", cursor: "default" }}>
                      High-throughput DFT databases
                    </span>
                    <span className="sbb-dom" style={{ "--dom": "#6b3f8a", cursor: "default" }}>
                      Graph neural networks (GNN)
                    </span>
                    <span className="sbb-dom" style={{ "--dom": "#c2551f", cursor: "default" }}>
                      Machine learning force fields
                    </span>
                    <span className="sbb-dom" style={{ "--dom": "#2b5c8a", cursor: "default" }}>
                      Active learning & uncertainty quantification
                    </span>
                    <span className="sbb-dom" style={{ "--dom": "#1f7a7a", cursor: "default" }}>
                      LLM-based data mining (LangGraph)
                    </span>
                  </div>
                </div>
              </div>

              <div className="sbb-wf-arrow" aria-hidden="true">
                <ArrowDown size={18} strokeWidth={1.8} />
              </div>

              <div className="sbb-wf-outcome">
                <div>
                  <div className="sbb-kick sbb-kick-accent" style={{ marginBottom: 3 }}>
                    Outcome
                  </div>
                  <div style={{ fontFamily: "var(--serif-display)", fontSize: 22, fontWeight: 700 }}>
                    Data-driven materials design
                  </div>
                </div>
                <button
                  type="button"
                  className="sbb-btn solid sbb-btn-sm"
                  onClick={() => selectTab("publications")}
                >
                  <span>Inspect published studies</span>
                  <ArrowRight size={14} strokeWidth={1.8} />
                </button>
              </div>
            </div>

            <h2 className="sbb-section-head">Research experience</h2>
            <ul className="sbb-timeline">
              <li>
                <span className="sbb-tl-date">2026 to Present</span>
                <div>
                  <div className="sbb-tl-title">
                    Postdoctoral Researcher, Lawrence Berkeley National Laboratory
                  </div>
                  <div className="sbb-tl-place">Berkeley, California</div>
                  <div className="sbb-tl-body">
                    Agentic system design for simulations at scale, spanning high-throughput DFT databases, graph neural networks, machine learning force fields, active learning and uncertainty quantification, and LLM-based data mining.
                  </div>
                </div>
              </li>

              <li>
                <span className="sbb-tl-date">May 2025 to Aug 2025</span>
                <div>
                  <div className="sbb-tl-title">Material Informatics Fellow Intern, GE Aerospace</div>
                  <div className="sbb-tl-place">Niskayuna, New York</div>
                  <div className="sbb-tl-body">
                    AI-driven discovery of thermal barrier coatings and coolants for aerospace applications.
                  </div>
                </div>
              </li>

              <li>
                <span className="sbb-tl-date">Aug 2022 to May 2026</span>
                <div>
                  <div className="sbb-tl-title">Graduate Research Assistant, Purdue University</div>
                  <div className="sbb-tl-place">West Lafayette, Indiana</div>
                  <div className="sbb-tl-body">
                    Modeling and simulations of semiconductors for photovoltaics, point defect thermodynamics, and machine-learned interatomic potentials.
                  </div>
                </div>
              </li>
            </ul>
          </section>
        )}

        {/* ═══ PUBLICATIONS BOARD (SBB /board/ architecture) ═══ */}
        {tab === "publications" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Publications</h1>
              <p className="sbb-sub">
                Peer-reviewed journal articles, preprints, and conference papers ({stats.totalCitations} citations, h-index {stats.hIndex}, i10-index {stats.i10Index}).
              </p>
              <details className="sbb-legend">
                <summary>What the columns and tags mean</summary>
                <p>
                  <b>First author</b> marks papers led by Md Habibur Rahman ({stats.firstAuthor} of {PUBLICATIONS.length}).{" "}
                  <b>Citations</b> reflect counts recorded from Google Scholar. Select any row to read the abstract, key contributions, and direct paper link.
                </p>
              </details>
            </header>

            <input
              type="search"
              className="sbb-search"
              value={pubQuery}
              onChange={(e) => setPubQuery(e.target.value)}
              placeholder="Search titles, authors, journals, or compounds, e.g. CdTe, GNN, ReaxFF, 2026"
              aria-label="Search publications"
            />

            <div className="sbb-pills" role="group" aria-label="Filter publications by topic">
              <button
                type="button"
                className="sbb-pill sbb-pill-all"
                aria-pressed={pubTopic === "all"}
                onClick={() => setPubTopic("all")}
              >
                <span>All</span>
                <span className="sbb-n">{PUBLICATIONS.length}</span>
              </button>
              {PUB_TOPICS.map(({ id, label, color, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className="sbb-pill"
                  style={{ "--dom": color }}
                  aria-pressed={pubTopic === id}
                  onClick={() => setPubTopic(pubTopic === id ? "all" : id)}
                >
                  <Icon size={13} strokeWidth={2} />
                  <span>{label}</span>
                  <span className="sbb-n">{topicCounts[id]}</span>
                </button>
              ))}
            </div>

            <div className="sbb-toolbar">
              <span className="sbb-count">
                {filteredPubs.length === PUBLICATIONS.length
                  ? `${PUBLICATIONS.length} publications`
                  : `${filteredPubs.length} of ${PUBLICATIONS.length} publications`}
              </span>

              {hasPubFilters && (
                <button type="button" className="sbb-clear-btn" onClick={clearPubFilters}>
                  Clear filters
                </button>
              )}

              <button
                type="button"
                className={`sbb-more-btn${moreOpen ? " open" : ""}`}
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((o) => !o)}
              >
                <SlidersHorizontal size={13} strokeWidth={2} />
                <span>More filters</span>
                {activeExtraFilterCount > 0 && (
                  <span className="sbb-badge-n">{activeExtraFilterCount}</span>
                )}
              </button>

              <label className="sbb-sort">
                <span>Sort by</span>
                <select value={pubSort} onChange={(e) => setPubSort(e.target.value)}>
                  <option value="newest">Newest first</option>
                  <option value="cited">Most cited</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </label>
            </div>

            {moreOpen && (
              <div className="sbb-more-tray">
                <fieldset>
                  <legend>Authorship</legend>
                  <div className="sbb-opts">
                    {[
                      { id: "all", label: `All (${PUBLICATIONS.length})` },
                      { id: "first", label: `First author (${stats.firstAuthor})` },
                      { id: "co", label: `Co-author (${PUBLICATIONS.length - stats.firstAuthor})` },
                    ].map((opt) => (
                      <label key={opt.id} className="sbb-opt">
                        <input
                          type="radio"
                          name="authorship"
                          checked={pubAuthorship === opt.id}
                          onChange={() => setPubAuthorship(opt.id)}
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend>Publication year</legend>
                  <div className="sbb-opts">
                    {YEARS.map((yr) => (
                      <label key={yr} className="sbb-opt">
                        <input
                          type="checkbox"
                          checked={pubYears.includes(yr)}
                          onChange={() => toggleYear(yr)}
                        />
                        <span>{yr}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            )}

            <div className="sbb-table-scroll">
              <table className="sbb-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>#</th>
                    <th style={{ width: 72 }}>Year</th>
                    <th style={{ width: "44%" }}>Publication</th>
                    <th>Journal & topics</th>
                    <th style={{ width: 112, textAlign: "right" }}>Citations</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPubs.map((pub, idx) => {
                    const isOpen = expandedPubId === pub.id;
                    const first = isFirstAuthor(pub);
                    return (
                      <Fragment key={pub.id}>
                        <tr
                          className={`sbb-row-link${isOpen ? " sbb-row-open" : ""}`}
                          onClick={() => setExpandedPubId(isOpen ? null : pub.id)}
                          aria-expanded={isOpen}
                        >
                          <td className="sbb-c-id">{idx + 1}</td>
                          <td className="sbb-c-year">{pub.year}</td>
                          <td>
                            <div className="sbb-row-title">{pub.title}</div>
                            <div className="sbb-row-authors">{pub.authors}</div>
                          </td>
                          <td>
                            <div className="sbb-row-journal">{pub.journal}</div>
                            <div className="sbb-cats">
                              {pub.topics.map((tid) => {
                                const t = TOPIC_BY_ID[tid];
                                const TIcon = t.Icon;
                                return (
                                  <button
                                    key={tid}
                                    type="button"
                                    className="sbb-cat-tag"
                                    style={{ "--dom": t.color }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPubTopic(pubTopic === tid ? "all" : tid);
                                    }}
                                  >
                                    <TIcon size={11} strokeWidth={2} />
                                    <span>{t.label}</span>
                                  </button>
                                );
                              })}
                              {first && <span className="sbb-badge-plain">First author</span>}
                            </div>
                          </td>
                          <td className="sbb-c-stat">
                            <span
                              className={`sbb-stat-val ${pub.citations > 0 ? "sbb-stat-cited" : "sbb-stat-new"}`}
                            >
                              <span>{pub.citations > 0 ? pub.citations : "New"}</span>
                              {isOpen ? (
                                <ChevronUp size={14} strokeWidth={2} />
                              ) : (
                                <ChevronDown size={14} strokeWidth={2} />
                              )}
                            </span>
                            {pub.citations > 0 && (
                              <span className="sbb-stat-sub">
                                {pub.citations === 1 ? "citation" : "citations"}
                              </span>
                            )}
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="sbb-detail-row">
                            <td colSpan={5}>
                              <div className="sbb-detail-grid">
                                <div>
                                  <div className="sbb-detail-hd">Abstract</div>
                                  <p className="sbb-detail-abs">{pub.abstract}</p>
                                  <div className="sbb-detail-actions">
                                    {pub.link && (
                                      <a
                                        href={pub.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="sbb-btn solid sbb-btn-sm"
                                      >
                                        <span>Read paper</span>
                                        <ExternalLink size={13} strokeWidth={1.8} />
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      className="sbb-btn sbb-btn-sm"
                                      onClick={() => setExpandedPubId(null)}
                                    >
                                      Close details
                                    </button>
                                  </div>
                                </div>

                                {pub.highlights && (
                                  <div>
                                    <div className="sbb-detail-hd">Key contributions</div>
                                    <ul className="sbb-detail-list">
                                      {pub.highlights.map((h, i) => (
                                        <li key={i}>{h}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}

                  {filteredPubs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="sbb-sans sbb-muted" style={{ padding: "24px 0" }}>
                        No publications match these filters. Clear the query or selected topics to view all {PUBLICATIONS.length} papers.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="sbb-outro">
              Complete citation record on{" "}
              <a
                href="https://scholar.google.com/citations?user=vkAPzB0AAAAJ&hl=en"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Scholar
              </a>
              .
            </p>
          </section>
        )}

        {/* ═══ CONFERENCES ═══ */}
        {tab === "conferences" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Conferences</h1>
              <p className="sbb-sub">
                Selected conference talks and invited seminars (10+ presentations).
              </p>
            </header>

            <input
              type="search"
              className="sbb-search"
              value={confQuery}
              onChange={(e) => setConfQuery(e.target.value)}
              placeholder="Search talks or venues, e.g. MRS, APS, chalcogenides, Purdue"
              aria-label="Search conference presentations"
            />

            <div className="sbb-pills" role="group" aria-label="Filter presentations by year">
              <button
                type="button"
                className="sbb-pill sbb-pill-all"
                aria-pressed={confYear === "all"}
                onClick={() => setConfYear("all")}
              >
                <span>All</span>
                <span className="sbb-n">{CONFERENCES.length}</span>
              </button>
              {CONF_YEARS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  className="sbb-pill"
                  style={{ "--dom": "#2b5c8a" }}
                  aria-pressed={confYear === yr}
                  onClick={() => setConfYear(confYear === yr ? "all" : yr)}
                >
                  <span>{yr}</span>
                  <span className="sbb-n">{CONFERENCES.filter((c) => c.year === yr).length}</span>
                </button>
              ))}
            </div>

            <div className="sbb-toolbar">
              <span className="sbb-count">
                {filteredConfs.length === CONFERENCES.length
                  ? `${CONFERENCES.length} listed presentations`
                  : `${filteredConfs.length} of ${CONFERENCES.length} presentations`}
              </span>
              {(confQuery || confYear !== "all") && (
                <button
                  type="button"
                  className="sbb-clear-btn"
                  onClick={() => {
                    setConfQuery("");
                    setConfYear("all");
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
                    <th style={{ width: 42 }}>#</th>
                    <th style={{ width: 108 }}>Date</th>
                    <th>Presentation</th>
                    <th style={{ width: "30%" }}>Venue</th>
                    <th style={{ width: 132, textAlign: "right" }}>Record</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredConfs.map((conf, i) => (
                    <tr key={i} className="sbb-row-link" style={{ cursor: "default" }}>
                      <td className="sbb-c-id">{i + 1}</td>
                      <td className="sbb-c-year">{conf.date}</td>
                      <td>
                        <div className="sbb-row-title">{conf.title}</div>
                      </td>
                      <td className="sbb-sans sbb-muted" style={{ fontSize: 13.5, paddingTop: 15 }}>
                        {conf.venue}
                      </td>
                      <td className="sbb-c-stat">
                        {conf.link ? (
                          <a
                            href={conf.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="sbb-stat-val sbb-stat-new"
                            style={{ textDecoration: "none" }}
                          >
                            <span>Abstract</span>
                            <ArrowUpRight size={13} strokeWidth={2} />
                          </a>
                        ) : (
                          <span className="sbb-sans sbb-muted" style={{ fontSize: 12.5 }}>
                            Presented
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ═══ AWARDS ═══ */}
        {tab === "awards" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Awards & honors</h1>
              <p className="sbb-sub">
                Research fellowships, graduate distinctions, and scientific hackathon prizes.
              </p>
            </header>

            <div className="sbb-table-scroll">
              <table className="sbb-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>#</th>
                    <th style={{ width: 76 }}>Year</th>
                    <th style={{ width: "38%" }}>Award</th>
                    <th>Organization & context</th>
                    <th style={{ width: 156, textAlign: "right" }}>Links</th>
                  </tr>
                </thead>
                <tbody>
                  {AWARDS.map((award, i) => (
                    <tr key={i} className="sbb-row-link" style={{ cursor: "default" }}>
                      <td className="sbb-c-id">{i + 1}</td>
                      <td className="sbb-c-year">{award.year}</td>
                      <td>
                        <div className="sbb-row-title">{award.title}</div>
                      </td>
                      <td className="sbb-sans sbb-muted" style={{ fontSize: 13.5, lineHeight: 1.5, paddingTop: 15 }}>
                        {award.org}
                      </td>
                      <td className="sbb-c-stat">
                        <div style={{ display: "inline-flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          {award.link && (
                            <a
                              href={award.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sbb-stat-val sbb-stat-new"
                              style={{ textDecoration: "none", fontSize: 13 }}
                            >
                              <span>Details</span>
                              <ArrowUpRight size={12} strokeWidth={2} />
                            </a>
                          )}
                          {award.github && (
                            <a
                              href={award.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sbb-stat-val sbb-stat-cited"
                              style={{ textDecoration: "none", fontSize: 13 }}
                            >
                              <span>Code</span>
                              <ArrowUpRight size={12} strokeWidth={2} />
                            </a>
                          )}
                          {!award.link && !award.github && (
                            <span className="sbb-sans sbb-muted" style={{ fontSize: 12.5 }}>
                              Awarded
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ═══ SOFTWARE ═══ */}
        {tab === "software" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Open source software</h1>
              <p className="sbb-sub">
                Community databases and atomistic simulation interfaces hosted on nanoHUB.
              </p>
            </header>

            <div>
              {SOFTWARE.map((tool) => (
                <article key={tool.name} className="sbb-sw-item">
                  <div>
                    <h2 className="sbb-sw-name">{tool.name}</h2>
                    <p className="sbb-sw-sub">{tool.subtitle}</p>
                    <p className="sbb-sw-meta">{tool.meta}</p>
                    <div className="sbb-dom-grid" style={{ marginBottom: 18 }}>
                      {tool.tags.map((tg) => (
                        <span
                          key={tg.label}
                          className="sbb-dom"
                          style={{ "--dom": tg.color, cursor: "default" }}
                        >
                          {tg.label}
                        </span>
                      ))}
                    </div>
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sbb-btn solid sbb-btn-sm"
                    >
                      <span>Visit on nanoHUB</span>
                      <ExternalLink size={13} strokeWidth={1.8} />
                    </a>
                  </div>

                  <div>
                    <div className="sbb-detail-hd">Capabilities</div>
                    <ul className="sbb-detail-list">
                      {tool.features.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Editorial footer (SBB .site-footer) */}
      <footer className="sbb-footer">
        <span>Md Habibur Rahman · Lawrence Berkeley National Laboratory</span>
        <span className="sbb-footer-links">
          <a href="mailto:mhrahman@lbl.gov" title="mhrahman@lbl.gov">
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
          <span>·</span>
          <a
            href="https://nanohub.org/members/274968/contributions"
            target="_blank"
            rel="noopener noreferrer"
          >
            nanoHUB
          </a>
          <span>·</span>
          <a href="/blog">MicroLab</a>
        </span>
      </footer>
    </div>
  );
}
