import { Fragment, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Mail,
  Moon,
  SlidersHorizontal,
  Sun,
} from "lucide-react";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "education", label: "Education" },
  { id: "research", label: "Research" },
  { id: "publications", label: "Publications" },
  { id: "conferences", label: "Conferences" },
  { id: "awards", label: "Awards" },
  { id: "software", label: "Tools" },
  { id: "blog", label: "Scientific Blog" },
];

const VALID_TABS = new Set(TABS.filter((t) => t.id !== "blog").map((t) => t.id));

const PUBLICATIONS = [
  // 2026
  {
    id: "defect-ff-2026",
    authors: "Rahman, Md Habibur, Biswas, M., Mannodi-Kanakkithodi, A.",
    title: "DeFecT-FF: a machine learning force field framework for high throughput defect modeling in CdTe-based solar cells",
    journal: "Physical Chemistry Chemical Physics, 28, 10718-10730",
    year: "2026",
    citations: 12,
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
    citations: 12,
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
    citations: 4,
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
    citations: 10,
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
    citations: 34,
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
    citations: 48,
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
    citations: 10,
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
    citations: 58,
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
    citations: 12,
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
    citations: 35,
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
    citations: 60,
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
    citations: 123,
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
    citations: 58,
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
    citations: 12,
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
    citations: 5,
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
    citations: 64,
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
    citations: 41,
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
    citations: 42,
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
    citations: 50,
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
    citations: 23,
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
    citations: 55,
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

const SUMMARY_ITEMS = [
  "5+ years of experience in data-driven materials discovery and atomistic modeling, with publications in top-tier journals.",
  "5+ Open Source tools and AI models developed and deployed on nanoHUB and GitHub.",
  "Recipient of the 2025 MRS Graduate Student Award, Boston.",
  "Recipient of the Vashti L. Magoon Research Excellence Award from Purdue University.",
  "Recipient of high-performance computing allocations from NSF ACCESS and Argonne National Laboratory.",
  "Recipient of the Materials Informatics Fellowship from GE Aerospace for Summer 2025 internship.",
  "Toyota Research Institute Prize, 2025 AI & ML for Microscopy Hackathon.",
  "Abstrax Prize, 2025 LLM Hackathon for Applications in Materials Science and Engineering.",
  "First place, 2025 NanoArtography Competition promoting nanoscience through art.",
];

const RESEARCH_KEYWORDS = [
  { label: "Atomistic modeling", color: "var(--muted)" },
  { label: "Defect physics", color: "var(--muted)" },
  { label: "Photovoltaics", color: "var(--muted)" },
  { label: "First-principles DFT", color: "var(--muted)" },
  { label: "ML force fields", color: "var(--muted)" },
  { label: "Graph neural networks", color: "var(--muted)" },
  { label: "Active learning", color: "var(--muted)" },
  { label: "Materials discovery", color: "var(--muted)" },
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

function SolarCellDesignSchematic() {
  return (
    <svg
      className="sbb-schematic-svg"
      viewBox="0 0 1080 572"
      role="img"
      aria-label="Schematic connecting four distinct computational methods with plot schematics to a central solar cell design: DFT defect formation energy and NEB barrier, MLIP parity plot, LeTID and damp heat degradation curves, and LLM-built defect database"
    >
      <defs>
        <marker
          id="sbb-arr-ink"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--ink)" />
        </marker>
        <marker
          id="sbb-arr-acc"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent)" />
        </marker>
      </defs>

      {/* ═══ PANEL 1 (TOP-LEFT): First-principles DFT — Ef(EF) + NEB barrier plots ═══ */}
      <g>
        <rect
          x="10"
          y="16"
          width="334"
          height="244"
          fill="var(--field)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <rect
          x="10"
          y="16"
          width="334"
          height="36"
          fill="var(--paper-2)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <text
          x="24"
          y="39"
          fontFamily="var(--sans)"
          fontSize="13.5"
          fontWeight="600"
          fill="var(--ink)"
        >
          1. First-principles DFT: defects &amp; migration
        </text>
        <text
          x="24"
          y="72"
          fontFamily="var(--sans)"
          fontSize="12"
          fontWeight="600"
          fill="var(--muted)"
        >
          Quantum scale
        </text>

        <rect
          x="24"
          y="84"
          width="306"
          height="134"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Mini plot 1A: Defect formation energy Ef vs EF */}
        <g>
          <text
            x="104"
            y="101"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--ink)"
          >
            Defect formation energy
          </text>
          {/* Plot axes */}
          <line x1="50" y1="110" x2="50" y2="192" stroke="var(--ink)" strokeWidth="1.15" />
          <line x1="50" y1="192" x2="158" y2="192" stroke="var(--ink)" strokeWidth="1.15" />
          {/* Band edges (VBM & CBM) */}
          <line x1="154" y1="110" x2="154" y2="192" stroke="var(--rule)" strokeWidth="1" strokeDasharray="3 2" />
          {/* Piecewise linear hull: q=+1 -> q=0 -> q=-1 */}
          <polyline
            points="52,178 86,144 124,144 152,174"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
          />
          {/* Second defect line (shallow donor) */}
          <polyline
            points="52,158 106,120 152,120"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          {/* Charge transition dots */}
          <circle cx="86" cy="144" r="3" fill="var(--accent)" />
          <circle cx="124" cy="144" r="3" fill="var(--accent)" />
          {/* Slope / charge labels */}
          <text x="82" y="172" textAnchor="middle" fontFamily="var(--sans)" fontSize="9.5" fill="var(--accent-ink)">+1</text>
          <text x="105" y="138" textAnchor="middle" fontFamily="var(--sans)" fontSize="9.5" fill="var(--accent-ink)">0</text>
          <text x="128" y="172" textAnchor="middle" fontFamily="var(--sans)" fontSize="9.5" fill="var(--accent-ink)">-1</text>
          {/* Axis labels */}
          <text
            x="38"
            y="151"
            textAnchor="middle"
            fontFamily="var(--serif)"
            fontSize="11.5"
            fontStyle="italic"
            fill="var(--ink)"
          >
            E<tspan dy="-4" fontSize="8" fontStyle="normal">f</tspan>
          </text>
          <text x="53" y="206" fontFamily="var(--sans)" fontSize="9.5" fill="var(--muted)">VBM</text>
          <text x="104" y="207" textAnchor="middle" fontFamily="var(--serif)" fontSize="11" fontStyle="italic" fill="var(--ink)">
            E<tspan dy="2.5" fontSize="8">F</tspan>
          </text>
          <text x="155" y="206" textAnchor="end" fontFamily="var(--sans)" fontSize="9.5" fill="var(--muted)">CBM</text>
        </g>

        {/* Subtle vertical divider between 1A and 1B */}
        <line x1="176" y1="94" x2="176" y2="208" stroke="var(--rule)" strokeWidth="1" />

        {/* Mini plot 1B: NEB migration barrier */}
        <g>
          <text
            x="254"
            y="101"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--ink)"
          >
            NEB migration barrier
          </text>
          {/* Axes */}
          <line x1="196" y1="110" x2="196" y2="192" stroke="var(--ink)" strokeWidth="1.15" />
          <line x1="196" y1="192" x2="314" y2="192" stroke="var(--ink)" strokeWidth="1.15" />
          {/* Baseline from initial minimum */}
          <line x1="202" y1="178" x2="278" y2="178" stroke="var(--rule)" strokeWidth="1" strokeDasharray="2.5 2" />
          {/* Smooth saddle curve */}
          <path
            d="M 204 178 C 222 178 232 122 254 122 C 276 122 286 168 306 168"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.8"
          />
          {/* NEB image points */}
          <circle cx="204" cy="178" r="2.8" fill="var(--ink)" />
          <circle cx="222" cy="166" r="2.8" fill="var(--ink)" />
          <circle cx="238" cy="136" r="2.8" fill="var(--ink)" />
          <circle cx="254" cy="122" r="3.4" fill="var(--accent)" />
          <circle cx="270" cy="135" r="2.8" fill="var(--ink)" />
          <circle cx="288" cy="161" r="2.8" fill="var(--ink)" />
          <circle cx="306" cy="168" r="2.8" fill="var(--ink)" />
          {/* Barrier height arrow Ea */}
          <line
            x1="254"
            y1="176"
            x2="254"
            y2="128"
            stroke="var(--accent)"
            strokeWidth="1.3"
            markerEnd="url(#sbb-arr-acc)"
          />
          <text
            x="266"
            y="156"
            fontFamily="var(--serif)"
            fontSize="11.5"
            fontStyle="italic"
            fill="var(--accent-ink)"
          >
            E<tspan dy="2.5" fontSize="8">a</tspan>
          </text>
          {/* Axis labels */}
          <text
            x="187"
            y="151"
            textAnchor="middle"
            fontFamily="var(--serif)"
            fontSize="11"
            fontStyle="italic"
            fill="var(--ink)"
          >
            E
          </text>
          <text
            x="255"
            y="207"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="9.5"
            fill="var(--muted)"
          >
            Migration path
          </text>
        </g>

        <text
          x="177"
          y="243"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="12.5"
          fill="var(--accent-ink)"
          fontWeight="600"
        >
          Gives doping limits, deep traps &amp; ion barriers
        </text>
      </g>

      {/* ═══ PANEL 2 (TOP-RIGHT): MLIP — 3D unit cell -> Parity plot ═══ */}
      <g>
        <rect
          x="736"
          y="16"
          width="334"
          height="244"
          fill="var(--field)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <rect
          x="736"
          y="16"
          width="334"
          height="36"
          fill="var(--paper-2)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <text
          x="746"
          y="39"
          fontFamily="var(--sans)"
          fontSize="12"
          fontWeight="600"
          fill="var(--ink)"
        >
          2. Machine learning interatomic potentials (MLIP)
        </text>
        <text
          x="750"
          y="72"
          fontFamily="var(--sans)"
          fontSize="12"
          fontWeight="600"
          fill="var(--muted)"
        >
          Equivariant &amp; charged MLIPs with active learning
        </text>

        <rect
          x="750"
          y="84"
          width="306"
          height="134"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Left: Clean 3D cubic/tetrahedral crystal cell */}
        <g>
          <text
            x="803"
            y="101"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--ink)"
          >
            Defect supercell
          </text>
          {/* Back face edges */}
          <rect
            x="788"
            y="118"
            width="44"
            height="44"
            fill="none"
            stroke="var(--rule)"
            strokeWidth="1.15"
            strokeDasharray="2.5 2"
          />
          {/* Depth edges */}
          <line x1="788" y1="118" x2="772" y2="134" stroke="var(--rule)" strokeWidth="1.15" />
          <line x1="832" y1="118" x2="816" y2="134" stroke="var(--ink)" strokeWidth="1.15" />
          <line x1="788" y1="162" x2="772" y2="178" stroke="var(--rule)" strokeWidth="1.15" strokeDasharray="2.5 2" />
          <line x1="832" y1="162" x2="816" y2="178" stroke="var(--ink)" strokeWidth="1.15" />
          {/* Front face */}
          <rect
            x="772"
            y="134"
            width="44"
            height="44"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.25"
          />
          {/* Tetrahedral bonds to central defect site */}
          <line x1="802" y1="148" x2="772" y2="134" stroke="var(--accent)" strokeWidth="1.4" />
          <line x1="802" y1="148" x2="816" y2="178" stroke="var(--accent)" strokeWidth="1.4" />
          <line x1="802" y1="148" x2="832" y2="118" stroke="var(--accent)" strokeWidth="1.4" />
          <line x1="802" y1="148" x2="788" y2="162" stroke="var(--accent)" strokeWidth="1.25" opacity="0.7" />
          {/* Atoms */}
          <circle cx="788" cy="118" r="3.3" fill="var(--muted)" />
          <circle cx="832" cy="118" r="3.6" fill="var(--ink)" />
          <circle cx="788" cy="162" r="3.3" fill="var(--muted)" />
          <circle cx="832" cy="162" r="3.6" fill="var(--ink)" />
          <circle cx="802" cy="148" r="5" fill="var(--accent)" stroke="var(--paper)" strokeWidth="1.1" />
          <circle cx="772" cy="134" r="3.9" fill="var(--ink)" />
          <circle cx="816" cy="134" r="3.9" fill="var(--ink)" />
          <circle cx="772" cy="178" r="3.9" fill="var(--ink)" />
          <circle cx="816" cy="178" r="3.9" fill="var(--ink)" />
          <text
            x="803"
            y="204"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="9.5"
            fill="var(--muted)"
          >
            Atomic coordinates
          </text>
        </g>

        {/* Flow arrow from crystal cell to parity plot */}
        <line
          x1="846"
          y1="152"
          x2="876"
          y2="152"
          stroke="var(--ink)"
          strokeWidth="1.4"
          markerEnd="url(#sbb-arr-ink)"
        />
        <text
          x="861"
          y="144"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="9.5"
          fontWeight="600"
          fill="var(--accent-ink)"
        >
          MLIP
        </text>

        {/* Right: MLIP vs DFT parity plot */}
        <g>
          <text
            x="968"
            y="101"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--ink)"
          >
            MLIP vs DFT parity
          </text>
          {/* Plot box */}
          <rect
            x="916"
            y="110"
            width="106"
            height="82"
            fill="var(--field)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          {/* Subtle parity grid */}
          {[130, 151, 172].map((gy) => (
            <line key={`hg${gy}`} x1="916" y1={gy} x2="1022" y2={gy} stroke="var(--rule)" strokeWidth="0.6" opacity="0.45" />
          ))}
          {[942, 969, 996].map((gx) => (
            <line key={`vg${gx}`} x1={gx} y1="110" x2={gx} y2="192" stroke="var(--rule)" strokeWidth="0.6" opacity="0.45" />
          ))}
          {/* Ideal parity diagonal */}
          <line
            x1="918"
            y1="190"
            x2="1020"
            y2="112"
            stroke="var(--ink)"
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity="0.45"
          />
          {/* Rich 5-charge scatter cloud (q = +2, +1, 0, -1, -2) hugging parity line */}
          {[
            [923, 187, "#2b5c8a"], [926, 184, "#b04a14"], [929, 182, "#2e7266"],
            [932, 179, "#d08a22"], [935, 178, "#6f685c"], [937, 174, "#b04a14"],
            [940, 175, "#2b5c8a"], [943, 170, "#2e7266"], [945, 171, "#d08a22"],
            [948, 166, "#6f685c"], [950, 167, "#b04a14"], [953, 162, "#2b5c8a"],
            [955, 163, "#2e7266"], [958, 158, "#d08a22"], [960, 159, "#6f685c"],
            [962, 155, "#b04a14"], [965, 156, "#2b5c8a"], [967, 151, "#2e7266"],
            [970, 152, "#d08a22"], [972, 147, "#6f685c"], [975, 149, "#b04a14"],
            [977, 144, "#2b5c8a"], [980, 145, "#2e7266"], [982, 140, "#d08a22"],
            [985, 141, "#6f685c"], [988, 136, "#b04a14"], [990, 138, "#2b5c8a"],
            [993, 133, "#2e7266"], [996, 132, "#d08a22"], [999, 127, "#6f685c"],
            [1002, 128, "#b04a14"], [1005, 124, "#2b5c8a"], [1008, 122, "#2e7266"],
            [1012, 118, "#d08a22"], [1016, 115, "#b04a14"],
          ].map(([px, py, col], idx) => (
            <circle
              key={idx}
              cx={px}
              cy={py}
              r="2.2"
              fill={col}
              opacity="0.9"
            />
          ))}
          {/* Compact charge-state legend (q = +2 to -2) */}
          <g>
            {[
              { q: "q = +2", col: "#b04a14", y: 120 },
              { q: "+1", col: "#d08a22", y: 129 },
              { q: "0", col: "#6f685c", y: 138 },
              { q: "-1", col: "#2e7266", y: 147 },
              { q: "-2", col: "#2b5c8a", y: 156 },
            ].map((item) => (
              <g key={item.q}>
                <circle cx="924" cy={item.y - 2.5} r="2.2" fill={item.col} />
                <text x="929" y={item.y} fontFamily="var(--mono)" fontSize="7.2" fill="var(--ink)">
                  {item.q}
                </text>
              </g>
            ))}
          </g>
          {/* Axis labels */}
          <text
            x="904"
            y="151"
            textAnchor="middle"
            fontFamily="var(--serif)"
            fontSize="10.5"
            fontStyle="italic"
            fill="var(--ink)"
            transform="rotate(-90 904 151)"
          >
            E<tspan dy="2" fontSize="7.5" fontStyle="normal">MLIP</tspan>
          </text>
          <text
            x="969"
            y="207"
            textAnchor="middle"
            fontFamily="var(--serif)"
            fontSize="10.5"
            fontStyle="italic"
            fill="var(--ink)"
          >
            E<tspan dy="2" fontSize="7.5" fontStyle="normal">DFT</tspan>
            <tspan dy="-2" fontFamily="var(--sans)" fontStyle="normal" fontSize="9.5" fill="var(--muted)"> (energy &amp; forces)</tspan>
          </text>
        </g>

        <text
          x="903"
          y="243"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="12.5"
          fill="var(--accent-ink)"
          fontWeight="600"
        >
          Screens thousands of defects at DFT accuracy
        </text>
      </g>

      {/* ═══ PANEL 3 (BOTTOM-LEFT): Physics-based PV degradation curves ═══ */}
      <g>
        <rect
          x="10"
          y="312"
          width="334"
          height="244"
          fill="var(--field)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <rect
          x="10"
          y="312"
          width="334"
          height="36"
          fill="var(--paper-2)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <text
          x="24"
          y="335"
          fontFamily="var(--sans)"
          fontSize="13.5"
          fontWeight="600"
          fill="var(--ink)"
        >
          3. Physics-based PV degradation models
        </text>
        <text
          x="24"
          y="368"
          fontFamily="var(--sans)"
          fontSize="12"
          fontWeight="600"
          fill="var(--muted)"
        >
          Chamber &amp; field reliability (LeTID, damp heat, PID)
        </text>

        <rect
          x="24"
          y="380"
          width="306"
          height="134"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Power retention P/P0 vs time schematic plot */}
        <g>
          <text
            x="177"
            y="397"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="9.5"
            fontWeight="600"
            fill="var(--ink)"
          >
            Power under temperature, relative humidity, light &amp; bias
          </text>
          {/* Plot area */}
          <rect
            x="64"
            y="406"
            width="248"
            height="84"
            fill="var(--field)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          {/* Horizontal 100% baseline */}
          <line x1="64" y1="418" x2="312" y2="418" stroke="var(--rule)" strokeWidth="1" strokeDasharray="3 2" />
          {/* LeTID U-shaped degradation -> regeneration curve */}
          <path
            d="M 66 418 C 96 420 120 452 154 452 C 194 452 238 431 308 426"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.1"
          />
          {/* Damp heat / PID monotonic decay curve */}
          <path
            d="M 66 418 C 122 420 184 431 236 451 C 268 463 290 473 308 480"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          {/* Small field data dots on LeTID curve */}
          <circle cx="104" cy="435" r="2.5" fill="var(--accent)" />
          <circle cx="154" cy="452" r="2.5" fill="var(--accent)" />
          <circle cx="212" cy="440" r="2.5" fill="var(--accent)" />
          <circle cx="268" cy="429" r="2.5" fill="var(--accent)" />
          {/* Direct inline curve labels */}
          <text x="134" y="467" textAnchor="middle" fontFamily="var(--sans)" fontSize="10" fontWeight="600" fill="var(--accent-ink)">
            LeTID (degrade → recover)
          </text>
          <text x="224" y="483" textAnchor="middle" fontFamily="var(--sans)" fontSize="10" fontWeight="600" fill="var(--ink)">
            Damp heat / PID
          </text>
          {/* Axis labels */}
          <text x="58" y="422" textAnchor="end" fontFamily="var(--mono)" fontSize="9" fill="var(--muted)">1.0</text>
          <text x="58" y="488" textAnchor="end" fontFamily="var(--mono)" fontSize="9" fill="var(--muted)">0.8</text>
          <text
            x="40"
            y="448"
            textAnchor="middle"
            fontFamily="var(--serif)"
            fontSize="11"
            fontStyle="italic"
            fill="var(--ink)"
            transform="rotate(-90 40 448)"
          >
            P / P<tspan dy="2" fontSize="8" fontStyle="normal">0</tspan>
          </text>
          <text
            x="188"
            y="505"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="9.5"
            fill="var(--muted)"
          >
            Exposure time (chamber hours / field years)
          </text>
        </g>

        <text
          x="177"
          y="539"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="12.5"
          fill="var(--accent-ink)"
          fontWeight="600"
        >
          Predicts chamber &amp; outdoor module power loss
        </text>
      </g>

      {/* ═══ PANEL 4 (BOTTOM-RIGHT): LLM-built defect database ═══ */}
      <g>
        <rect
          x="736"
          y="312"
          width="334"
          height="244"
          fill="var(--field)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <rect
          x="736"
          y="312"
          width="334"
          height="36"
          fill="var(--paper-2)"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />
        <text
          x="750"
          y="335"
          fontFamily="var(--sans)"
          fontSize="13.5"
          fontWeight="600"
          fill="var(--ink)"
        >
          4. Large language model data mining
        </text>
        <text
          x="750"
          y="368"
          fontFamily="var(--sans)"
          fontSize="12"
          fontWeight="600"
          fill="var(--muted)"
        >
          Multi-LLM literature extraction &amp; cross-validation
        </text>

        <rect
          x="750"
          y="380"
          width="306"
          height="134"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Top strip: Literature --LLM--> Curated database */}
        <g>
          <rect x="760" y="390" width="88" height="22" fill="var(--field)" stroke="var(--ink)" strokeWidth="1.1" />
          <text x="804" y="405" textAnchor="middle" fontFamily="var(--sans)" fontSize="10.5" fontWeight="600" fill="var(--ink)">
            Literature
          </text>
          <line x1="848" y1="401" x2="898" y2="401" stroke="var(--ink)" strokeWidth="1.3" markerEnd="url(#sbb-arr-ink)" />
          <text x="873" y="395" textAnchor="middle" fontFamily="var(--sans)" fontSize="9" fontWeight="600" fill="var(--accent-ink)">
            LLM
          </text>
          <rect x="902" y="390" width="144" height="22" fill="var(--paper-2)" stroke="var(--accent)" strokeWidth="1.2" />
          <text x="974" y="405" textAnchor="middle" fontFamily="var(--sans)" fontSize="10.5" fontWeight="600" fill="var(--accent)">
            Curated database
          </text>
        </g>

        {/* Bottom mini-plot: Extracted band-gap transition levels across hosts */}
        <g>
          <rect
            x="788"
            y="424"
            width="258"
            height="68"
            fill="var(--field)"
            stroke="var(--ink)"
            strokeWidth="1.1"
          />
          {/* VBM / CBM band lines */}
          <line x1="788" y1="436" x2="1046" y2="436" stroke="var(--rule)" strokeWidth="1" strokeDasharray="3 2" />
          <line x1="788" y1="480" x2="1046" y2="480" stroke="var(--rule)" strokeWidth="1" strokeDasharray="3 2" />
          <text x="783" y="439" textAnchor="end" fontFamily="var(--sans)" fontSize="8.5" fill="var(--muted)">CBM</text>
          <text x="783" y="483" textAnchor="end" fontFamily="var(--sans)" fontSize="8.5" fill="var(--muted)">VBM</text>

          {/* Host columns with defect level bars */}
          {[
            { name: "Si", cx: 822, levels: [447, 463, 471] },
            { name: "CdTe", cx: 886, levels: [443, 456, 468] },
            { name: "GaAs", cx: 950, levels: [451, 461, 474] },
            { name: "GaN", cx: 1014, levels: [445, 458, 469] },
          ].map((host) => (
            <g key={host.name}>
              <rect
                x={host.cx - 18}
                y="436"
                width="36"
                height="44"
                fill="var(--paper)"
                stroke="var(--rule)"
                strokeWidth="0.9"
              />
              {host.levels.map((ly, li) => (
                <line
                  key={li}
                  x1={host.cx - 12}
                  y1={ly}
                  x2={host.cx + 12}
                  y2={ly}
                  stroke={li === 1 ? "var(--accent)" : "var(--ink)"}
                  strokeWidth={li === 1 ? "2.1" : "1.5"}
                />
              ))}
              <text
                x={host.cx}
                y="505"
                textAnchor="middle"
                fontFamily="var(--sans)"
                fontSize="10"
                fontWeight="600"
                fill="var(--ink)"
              >
                {host.name}
              </text>
            </g>
          ))}
        </g>

        <text
          x="903"
          y="539"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="12.5"
          fill="var(--accent-ink)"
          fontWeight="600"
        >
          Curates experimental &amp; DFT defect levels
        </text>
      </g>

      {/* ═══ CENTER HUB: Solar cell schematic + J-V curve ═══ */}
      <g>
        <rect
          x="408"
          y="16"
          width="264"
          height="540"
          fill="var(--field)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        <rect
          x="408"
          y="16"
          width="264"
          height="36"
          fill="var(--paper-2)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        <text
          x="540"
          y="39"
          textAnchor="middle"
          fontFamily="var(--serif-display)"
          fontSize="15.5"
          fontWeight="700"
          fill="var(--ink)"
        >
          Solar cell design &amp; reliability
        </text>

        {/* Incident sunlight + field stresses */}
        <text
          x="540"
          y="67"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="10.5"
          fontWeight="600"
          fill="var(--accent)"
        >
          Sunlight hν
        </text>
        <text
          x="540"
          y="80"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="10"
          fontWeight="600"
          fill="var(--accent)"
        >
          Temperature, relative humidity &amp; bias
        </text>
        {[468, 506, 544, 582].map((rx) => (
          <path
            key={rx}
            d={`M ${rx} 86 C ${rx - 5} 93 ${rx + 5} 100 ${rx} 107 C ${rx - 4} 112 ${rx + 4} 116 ${rx} 120 L ${rx} 123`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.6"
            markerEnd="url(#sbb-arr-acc)"
          />
        ))}

        {/* Front metal contact fingers */}
        <rect x="446" y="130" width="26" height="8" fill="var(--ink)" />
        <rect x="512" y="130" width="26" height="8" fill="var(--ink)" />
        <rect x="578" y="130" width="26" height="8" fill="var(--ink)" />

        {/* Layer 1: Glass / encapsulant & TCO */}
        <rect
          x="434"
          y="138"
          width="184"
          height="32"
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />
        <text
          x="526"
          y="158"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="11.5"
          fontWeight="600"
          fill="var(--ink)"
        >
          Glass / encapsulant &amp; TCO
        </text>

        {/* Layer 2: n-type emitter / buffer */}
        <rect
          x="434"
          y="170"
          width="184"
          height="38"
          fill="var(--paper-2)"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />
        <text
          x="526"
          y="192"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="12"
          fontWeight="600"
          fill="var(--ink)"
        >
          n-type emitter / buffer
        </text>

        {/* Layer 3: p-type absorber */}
        <rect
          x="434"
          y="208"
          width="184"
          height="164"
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />

        {/* p-n junction dashed indicator drawn ON TOP */}
        <line
          x1="434"
          y1="208"
          x2="618"
          y2="208"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeDasharray="5 3"
        />
        <rect x="486" y="199" width="80" height="18" fill="var(--field)" stroke="var(--accent)" strokeWidth="1" />
        <text
          x="526"
          y="212"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="10.5"
          fontWeight="600"
          fill="var(--accent)"
        >
          p-n junction
        </text>

        <text
          x="526"
          y="238"
          textAnchor="middle"
          fontFamily="var(--serif-display)"
          fontSize="14.5"
          fontWeight="700"
          fill="var(--ink)"
        >
          p-type absorber
        </text>
        <text
          x="526"
          y="254"
          textAnchor="middle"
          fontFamily="var(--sans)"
          fontSize="11"
          fill="var(--muted)"
        >
          Si · CdTe · chalcogenides
        </text>

        {/* Carrier separation */}
        <g>
          <circle cx="474" cy="300" r="11" fill="var(--field)" stroke="var(--ink)" strokeWidth="1.2" />
          <text x="474" y="304" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" fontWeight="600" fill="var(--ink)">
            e<tspan dy="-3" fontSize="8">-</tspan>
          </text>
          <line x1="474" y1="288" x2="474" y2="266" stroke="var(--ink)" strokeWidth="1.4" markerEnd="url(#sbb-arr-ink)" />

          <circle cx="474" cy="338" r="11" fill="var(--field)" stroke="var(--accent)" strokeWidth="1.2" />
          <text x="474" y="342" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" fontWeight="600" fill="var(--accent)">
            h<tspan dy="-3" fontSize="8">+</tspan>
          </text>
          <line x1="474" y1="350" x2="474" y2="367" stroke="var(--accent)" strokeWidth="1.4" markerEnd="url(#sbb-arr-acc)" />
        </g>

        {/* Defects & ions motif (3x3 atomic lattice) */}
        <g>
          <rect
            x="516"
            y="273"
            width="88"
            height="86"
            fill="var(--field)"
            stroke="var(--rule)"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <text x="560" y="289" textAnchor="middle" fontFamily="var(--sans)" fontSize="10.5" fontWeight="600" fill="var(--muted)">
            Defects &amp; ions
          </text>
          {/* Row 1 */}
          <circle cx="538" cy="306" r="4" fill="var(--ink)" />
          <circle cx="560" cy="306" r="4.5" fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="2 1.5" />
          <circle cx="582" cy="306" r="4" fill="var(--ink)" />
          {/* Row 2 */}
          <circle cx="538" cy="326" r="4" fill="var(--ink)" />
          <circle cx="560" cy="326" r="4" fill="var(--ink)" />
          <circle cx="582" cy="326" r="4" fill="var(--accent)" />
          <path d="M 578 323 Q 570 314 565 310" fill="none" stroke="var(--accent)" strokeWidth="1.2" markerEnd="url(#sbb-arr-acc)" />
          {/* Row 3 */}
          <circle cx="538" cy="346" r="4" fill="var(--ink)" />
          <circle cx="560" cy="346" r="4" fill="var(--ink)" />
          <circle cx="582" cy="346" r="4" fill="var(--ink)" />
        </g>

        {/* Layer 4: Back metal contact */}
        <rect
          x="434"
          y="372"
          width="184"
          height="30"
          fill="var(--ink)"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />
        <text x="526" y="391" textAnchor="middle" fontFamily="var(--sans)" fontSize="12" fontWeight="600" fill="var(--paper)">
          Back metal contact
        </text>

        {/* External circuit wire */}
        <path
          d="M 604 134 H 644 V 248 M 644 290 V 387 H 618"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.3"
        />
        <rect x="631" y="248" width="26" height="42" fill="var(--paper-2)" stroke="var(--ink)" strokeWidth="1.2" />
        <text x="644" y="273" textAnchor="middle" fontFamily="var(--serif)" fontSize="12" fontStyle="italic" fill="var(--ink)">
          R<tspan dy="2.5" fontSize="8.5" fontStyle="normal">L</tspan>
        </text>

        {/* Bottom mini-plot: Solar cell J-V output curve */}
        <g>
          <rect
            x="424"
            y="418"
            width="232"
            height="122"
            fill="var(--paper-2)"
            stroke="var(--ink)"
            strokeWidth="1.2"
          />
          <text
            x="540"
            y="435"
            textAnchor="middle"
            fontFamily="var(--sans)"
            fontSize="11"
            fontWeight="600"
            fill="var(--ink)"
          >
            Device J-V curve &amp; power output
          </text>
          <rect
            x="462"
            y="443"
            width="174"
            height="76"
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth="1.1"
          />
          {/* Shaded maximum power point rectangle */}
          <rect
            x="462"
            y="461"
            width="126"
            height="58"
            fill="var(--accent)"
            opacity="0.11"
          />
          {/* Initial J-V curve */}
          <path
            d="M 463 459 H 566 C 594 459 606 472 614 518"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.1"
          />
          {/* Degraded J-V curve */}
          <path
            d="M 463 471 H 542 C 566 471 580 484 589 518"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.5"
            strokeDasharray="4 2.5"
          />
          {/* Maximum power point */}
          <circle cx="588" cy="463" r="3.4" fill="var(--accent)" />
          <line x1="588" y1="454" x2="588" y2="459" stroke="var(--accent)" strokeWidth="1" />
          <text x="631" y="452" textAnchor="end" fontFamily="var(--sans)" fontSize="8.3" fontWeight="600" fill="var(--accent-ink)">
            Maximum power point
          </text>
          {/* Curve labels */}
          <text x="470" y="484" fontFamily="var(--sans)" fontSize="9" fill="var(--ink)">Degraded</text>
          <text x="470" y="502" fontFamily="var(--sans)" fontSize="9" fill="var(--accent-ink)" fontWeight="600">
            Target: high η(t)
          </text>
          {/* Axis labels */}
          <text x="456" y="463" textAnchor="end" fontFamily="var(--serif)" fontSize="10" fontStyle="italic" fill="var(--ink)">
            J<tspan dy="2" fontSize="7.5" fontStyle="normal">sc</tspan>
          </text>
          <text x="444" y="484" textAnchor="middle" fontFamily="var(--serif)" fontSize="10.5" fontStyle="italic" fill="var(--ink)">
            J
          </text>
          <text x="614" y="532" textAnchor="middle" fontFamily="var(--serif)" fontSize="10" fontStyle="italic" fill="var(--ink)">
            V<tspan dy="2" fontSize="7.5" fontStyle="normal">oc</tspan>
          </text>
          <text x="548" y="532" textAnchor="middle" fontFamily="var(--sans)" fontSize="9.5" fill="var(--muted)">
            Voltage V
          </text>
        </g>
      </g>

      {/* ═══ FOUR DISTINCT CONNECTIONS INTO THE CENTRAL SOLAR CELL ═══ */}
      <g>
        <path d="M 344 162 H 404" fill="none" stroke="var(--ink)" strokeWidth="1.8" markerEnd="url(#sbb-arr-ink)" />
        <text x="375" y="151" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" fontWeight="600" fill="var(--accent-ink)">
          E<tspan dy="-3" fontSize="8">f</tspan>
          <tspan dy="3">, E</tspan>
          <tspan dy="2.5" fontSize="8">a</tspan>
        </text>
      </g>

      <g>
        <path d="M 736 162 H 676" fill="none" stroke="var(--ink)" strokeWidth="1.8" markerEnd="url(#sbb-arr-ink)" />
        <text x="705" y="151" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" fontWeight="600" fill="var(--accent-ink)">
          MLIP, MD
        </text>
      </g>

      <g>
        <path d="M 344 412 H 404" fill="none" stroke="var(--ink)" strokeWidth="1.8" markerEnd="url(#sbb-arr-ink)" />
        <text x="375" y="401" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" fontWeight="600" fill="var(--accent-ink)">
          LeTID, DH
        </text>
      </g>

      <g>
        <path d="M 736 412 H 676" fill="none" stroke="var(--ink)" strokeWidth="1.8" markerEnd="url(#sbb-arr-ink)" />
        <text x="705" y="401" textAnchor="middle" fontFamily="var(--sans)" fontSize="11" fontWeight="600" fill="var(--accent-ink)">
          Curated DB
        </text>
      </g>
    </svg>
  );
}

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
    () =>
      [...PUBLICATIONS]
        .sort((a, b) => (b.citations || 0) - (a.citations || 0) || Number(b.year) - Number(a.year))
        .slice(0, 4),
    []
  );

  const activeExtraFilterCount = (pubAuthorship !== "all" ? 1 : 0) + (pubYears.length > 0 ? 1 : 0);

  const filteredPubs = useMemo(() => {
    const q = pubQuery.trim().toLowerCase();
    const list = PUBLICATIONS.filter((p) => {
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
  }, [pubQuery, pubAuthorship, pubYears, pubSort]);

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
    setPubAuthorship("all");
    setPubYears([]);
    setExpandedPubId(id);
    selectTab("publications");
  };

  const toggleYear = (yr) => {
    setPubYears((prev) => (prev.includes(yr) ? prev.filter((y) => y !== yr) : [...prev, yr]));
  };

  const clearPubFilters = () => {
    setPubQuery("");
    setPubAuthorship("all");
    setPubYears([]);
  };

  const hasPubFilters = pubQuery.trim() !== "" || pubAuthorship !== "all" || pubYears.length > 0;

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
                  <span>See all publications</span>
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
                <span className="sbb-part-stat">{stats.totalCitations} citations</span>
                <span className="sbb-part-desc">
                  h-index {stats.hIndex} and i10-index {stats.i10Index}
                </span>
              </button>

              <button
                type="button"
                className="sbb-part"
                onClick={() => selectTab("software")}
              >
                <span className="sbb-part-label">Tools</span>
                <span className="sbb-part-stat">5+ Open Source tools</span>
                <span className="sbb-part-desc">
                  DefectDB, ChalcoDB, Materials Informatics Studio, and open scientific tools on nanoHUB and GitHub.
                </span>
              </button>

              <button
                type="button"
                className="sbb-part"
                onClick={() => selectTab("research")}
              >
                <span className="sbb-part-label">Experience</span>
                <span className="sbb-part-stat">5+ years</span>
                <span className="sbb-part-desc">
                  Lawrence Berkeley National Laboratory, GE Aerospace, and Purdue University.
                </span>
              </button>
            </section>

            {/* 2-column main + aside */}
            <section className="sbb-grid-main">
              <div>
                <h2 className="sbb-section-head">Summary & honors</h2>
                <ul className="sbb-summary-list">
                  {SUMMARY_ITEMS.map((item, i) => (
                    <li key={i}>
                      <span className="sbb-summary-bullet" aria-hidden="true">{"\u2022"}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <aside className="sbb-aside">
                <h2 className="sbb-section-head">Research keywords</h2>
                <div className="sbb-dom-grid">
                  {RESEARCH_KEYWORDS.map((kw) => (
                    <span
                      key={kw.label}
                      className="sbb-dom"
                      style={{ "--dom": kw.color, cursor: "default" }}
                    >
                      {kw.label}
                    </span>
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
                      PhD in Materials Engineering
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
            </header>

            <ul className="sbb-timeline">
              <li>
                <span className="sbb-tl-date">Aug 2022 to May 2026</span>
                <div>
                  <div className="sbb-tl-title">Purdue University</div>
                  <div className="sbb-tl-place">West Lafayette, Indiana, USA</div>
                  <div className="sbb-tl-body">
                    <div>
                      <strong>PhD in Materials Engineering</strong>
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
            </header>

            <h2
              className="sbb-section-head"
              style={{ borderBottom: 0, paddingBottom: 0, marginBottom: 10 }}
            >
              Atomistic simulations &amp; physics-based solar cell design
            </h2>
            <div className="sbb-schematic-wrap">
              <div className="sbb-schematic-frame">
                <SolarCellDesignSchematic />
              </div>
              <div className="sbb-schematic-foot">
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

        {/* ═══ PUBLICATIONS BOARD ═══ */}
        {tab === "publications" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Publications</h1>
              <p className="sbb-sub">
                Peer-reviewed journal articles, preprints, and conference papers ({stats.totalCitations} citations, h-index {stats.hIndex}, i10-index {stats.i10Index}).
              </p>
            </header>

            <input
              type="search"
              className="sbb-search"
              value={pubQuery}
              onChange={(e) => setPubQuery(e.target.value)}
              placeholder="Search titles, authors, journals, or compounds, e.g. CdTe, GNN, ReaxFF, 2026"
              aria-label="Search publications"
            />

            <div className="sbb-toolbar">
              <span className="sbb-count" style={{ fontWeight: hasPubFilters ? 600 : 400, color: hasPubFilters ? "var(--ink)" : "var(--muted)" }}>
                {hasPubFilters
                  ? `${filteredPubs.length} matching`
                  : "Select any row to read abstract and key contributions"}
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
                      { id: "all", label: "All" },
                      { id: "first", label: "First author" },
                      { id: "co", label: "Co-author" },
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
                    <th style={{ width: "48%" }}>Publication</th>
                    <th>Journal</th>
                    <th style={{ width: 112, textAlign: "right" }}>Citations</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPubs.map((pub, idx) => {
                    const isOpen = expandedPubId === pub.id;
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
                        No publications match these filters. Clear the query or selected filters to view all publications.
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

        {/* ═══ TOOLS ═══ */}
        {tab === "software" && (
          <section>
            <header className="sbb-board-head">
              <h1 className="sbb-page-title">Tools</h1>
              <p className="sbb-sub">
                Community databases and atomistic simulation interfaces.
              </p>
            </header>

            <div>
              {SOFTWARE.map((tool) => (
                <article key={tool.name} className="sbb-sw-item">
                  <div>
                    <h2 className="sbb-sw-name">{tool.name}</h2>
                    <p className="sbb-sw-sub">{tool.subtitle}</p>
                    <p className="sbb-sw-meta">{tool.meta}</p>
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
        </span>
      </footer>
    </div>
  );
}
