// Conteúdo da home. Textos em { pt, en }; nomes próprios e URLs ficam uma vez só.
// Fontes: currículo, LinkedIn e os READMEs públicos dos projetos.

import type { ShapeId } from "@/components/car/scene";

export type T = { pt: string; en: string };
// `shape`: no que o carro se transforma enquanto o item está sendo lido (components/car/props.ts)
type Shaped = { shape?: ShapeId };

export const EMAIL = "adrianwidmer.work@gmail.com";
export const GITHUB = "https://github.com/Awi-24";
export const LINKEDIN = "https://www.linkedin.com/in/adrian-widmer-0587a9230";

export const FORD: { role: T; when: T; items: (T & Shaped & { title?: T })[] }[] = [
  {
    role: { pt: "AI Lead e engenheiro de software", en: "AI Lead and software engineer" },
    when: { pt: "Desde maio de 2024, Camaçari", en: "Since May 2024, Camaçari" },
    items: [
      {
        shape: "dashboard",
        title: { pt: "Metas de redução de custos", en: "Cost-reduction targets" },
        pt: "Um dashboard interativo que substituiu a planilha de Excel usada para dividir as metas de redução de custos de toda a área de Underbody, entre engenharia e compras. Tem um assistente de LLM para perguntas e preenchimento automático. Feito com Claude Code, React e PostgreSQL, hospedado no GCP.",
        en: "An interactive dashboard that replaced the Excel spreadsheet used to split cost-reduction targets across the whole Underbody area, between engineering and purchasing. It has an LLM assistant for questions and automated data entry. Built with Claude Code, React and PostgreSQL, hosted on GCP.",
      },
      {
        shape: "omni",
        title: { pt: "OMNI", en: "OMNI" },
        pt: "Uma fonte única de verdade para os dados de engenharia. Ele trata as bases do data lake e as organiza em data marts no BigQuery, para o engenheiro puxar só o que precisa em um lugar, sem entrar em vários portais.",
        en: "A single source of truth for engineering data. It cleans datasets from the data lake and organizes them into data marts in BigQuery, so engineers pull just what they need from one place instead of logging into several portals.",
      },
      {
        shape: "chat",
        title: { pt: "Chatbot dos catálogos", en: "Catalog chatbot" },
        pt: "Um chatbot com RAG que junta catálogos de veículos espalhados e responde às perguntas dos engenheiros.",
        en: "A RAG chatbot that pulls scattered vehicle catalogs together and answers engineers' questions.",
      },
      {
        shape: "bolt",
        title: { pt: "Busca de fixadores", en: "Fastener search" },
        pt: "Uma busca de fixadores que combina estatística e LLM. O que levava de 8 a 16 horas leva menos de 5 minutos.",
        en: "A fastener search that combines statistics and an LLM. What took 8 to 16 hours now takes under 5 minutes.",
      },
      {
        title: { pt: "Detecção de anomalias", en: "Anomaly detection" },
        pt: "Funciona sem dados rotulados e já revelou um erro real, depois confirmado.",
        en: "Works with no labeled data and has already surfaced a real, confirmed error.",
      },
      {
        title: { pt: "IA para quem não é de TI", en: "AI beyond the tech team" },
        pt: "A padronização do uso de IA num time de engenharia que não é da área de tecnologia.",
        en: "Standardizing how AI is used by an engineering team outside the tech field.",
      },
    ],
  },
  {
    role: { pt: "Estagiário de engenharia", en: "Engineering intern" },
    when: { pt: "Janeiro de 2023 a maio de 2024, Salvador", en: "January 2023 to May 2024, Salvador" },
    items: [
      {
        pt: "Primeiro aprendi como um carro é desenvolvido. Depois automatizei com Python e Alteryx o que os engenheiros faziam à mão.",
        en: "First I learned how a car gets developed. Then I used Python and Alteryx to automate what engineers did by hand.",
      },
    ],
  },
];

export const RESEARCH: ({ title: T; text: T } & Shaped)[] = [
  {
    shape: "rov",
    title: { pt: "Vazamentos de óleo no fundo do mar", en: "Oil leaks on the seabed" },
    text: {
      pt: "Visão computacional para água de baixa visibilidade, em parceria com a Shell.",
      en: "Computer vision for low-visibility water, in partnership with Shell.",
    },
  },
  {
    shape: "eeg",
    title: { pt: "Crises epilépticas em sinais de EEG", en: "Epileptic seizures in EEG signals" },
    text: {
      pt: "Detecção precoce e modelagem estatística das crises. Publicado no XXVIII ENMC, em 2025.",
      en: "Early detection and statistical modeling of seizures. Published at XXVIII ENMC, 2025.",
    },
  },
  {
    shape: "coins",
    title: { pt: "Dados públicos e imigração", en: "Public data and immigration" },
    text: {
      pt: "Anomalias nos gastos de deputados federais (CEAP) e o portal CSM, da ONU, de apoio a imigrantes.",
      en: "Anomalies in Brazilian congressional spending (CEAP) and the UN's CSM portal supporting immigrants.",
    },
  },
  {
    shape: "car",
    title: { pt: "Ecoeficiência dos carros brasileiros", en: "Eco-efficiency of Brazilian cars" },
    text: {
      pt: "Estudo estatístico de compactos e médios de cinco montadoras. Publicado no VIII SIINTEC, em 2022.",
      en: "A statistical study of compact and mid-size cars from five makers. Published at VIII SIINTEC, 2022.",
    },
  },
];

export const PROJECTS: ({ name: string; text: T; page?: string; repo?: string; icon: string; light?: boolean; note?: T } & Shaped)[] = [
  {
    shape: "ballot",
    name: "Agamoto",
    icon: "/agamoto-logo.png",
    light: true,
    note: { pt: "TCC aprovado com nota máxima", en: "Thesis approved with the highest grade" },
    text: {
      pt: "Junta dados do TSE, da Câmara e da CGU num perfil único para cada um dos 19.471 candidatos das eleições de 2026.",
      en: "Merges data from three Brazilian public agencies into one profile for each of the 19,471 candidates in the 2026 elections.",
    },
  },
  {
    shape: "search",
    name: "JumpShip",
    icon: "/jumpship-logo.png",
    page: "/jumpship",
    repo: `${GITHUB}/JumpShip`,
    text: {
      pt: "Procura vagas em vários sites, dá nota a cada uma segundo o seu currículo e escreve um PDF sob medida. App de Windows, em Rust.",
      en: "Searches several job boards, scores each opening against your résumé and writes a tailored PDF. Windows app, in Rust.",
    },
  },
  {
    shape: "raven",
    name: "Archivist",
    icon: "/archivist-raven.png",
    page: "/archivist",
    repo: `${GITHUB}/archivist`,
    text: {
      pt: "Conduz uma revisão sistemática da busca ao relatório PRISMA, com modelos de IA que rodam no seu computador.",
      en: "Runs a systematic review from search to PRISMA report, with AI models that run on your computer.",
    },
  },
  {
    shape: "asterisks",
    name: "Eddie",
    icon: "/eddie-logo.png",
    light: true,
    page: "/ez-down",
    repo: `${GITHUB}/eddie`,
    note: { pt: "Antes, ez.down", en: "Formerly ez.down" },
    text: {
      pt: "Editor de Markdown em que você escreve direto no texto formatado. Para Windows, Linux e macOS.",
      en: "A Markdown editor where you write straight into the formatted text. For Windows, Linux and macOS.",
    },
  },
  {
    shape: "moon",
    name: "Naiah",
    icon: "/naiah/icon.png",
    page: "/naiah",
    note: { pt: "Android, em breve", en: "Android, coming soon" },
    text: {
      pt: "App de ciclo menstrual que nem pede acesso à internet. Os dados ficam criptografados no celular.",
      en: "A period tracker that doesn't even ask for internet access. Data stays encrypted on the phone.",
    },
  },
  {
    shape: "wheel",
    name: "Arena Slop",
    icon: "/arena-slop/icon.png",
    page: "/arena-slop",
    note: { pt: "Android, em breve", en: "Android, coming soon" },
    text: {
      pt: "Um feed de 14 simulações no estilo “qual cor vence”. Você aposta pontos fictícios e assiste.",
      en: "A feed of 14 “which color wins” simulations. You bet fictional points and watch.",
    },
  },
];

export const STACK: { name: T; items: T }[] = [
  {
    name: { pt: "Desenvolvimento assistido por IA", en: "AI-assisted development" },
    items: {
      pt: "Ampla experiência com Claude Code, de protótipos a sistemas em uso. Cada projeto começa pelas boas práticas de engenharia, antes da primeira linha de código.",
      en: "Extensive experience with Claude Code, from prototypes to systems in use. Every project starts with sound engineering practices, before the first line of code.",
    },
  },
  {
    name: { pt: "Engenharia de software", en: "Software engineering" },
    items: {
      pt: "Design de projetos, arquitetura de software, design patterns, metodologias de desenvolvimento, CI/CD",
      en: "Project design, software architecture, design patterns, development methodologies, CI/CD",
    },
  },
  same({ pt: "IA aplicada", en: "Applied AI" }, "LLMs, RAG, LangGraph, LangChain, ChromaDB, Vertex AI"),
  same({ pt: "Linguagens", en: "Languages" }, "Python, SQL, TypeScript, JavaScript, Rust, Java, C, C++, Dart, Assembly"),
  same({ pt: "Machine learning", en: "Machine learning" }, "scikit-learn, Keras, TensorFlow"),
  same({ pt: "Dados, nuvem e automação", en: "Data, cloud and automation" }, "BigQuery, data lakes, data marts, ETL, Alteryx, Cloud Run, PostgreSQL, Terraform, Tekton, Docker"),
  same({ pt: "Aplicações", en: "Applications" }, "FastAPI, REST APIs, React, React Native, Flutter, Tauri"),
  {
    name: { pt: "Hardware e baixo nível", en: "Hardware and low level" },
    items: { pt: "Verilog, VHDL, FPGA, microprocessadores, sistemas embarcados, Linux", en: "Verilog, VHDL, FPGA, microprocessors, embedded systems, Linux" },
  },
];

function same(name: T, items: string) {
  return { name, items: { pt: items, en: items } };
}

export const DEGREE: { name: T; text: T }[] = [
  {
    name: { pt: "Projeto e arquitetura", en: "Design and architecture" },
    text: {
      pt: "Engenharia de software, design patterns, arquitetura de projetos, metodologias de desenvolvimento e bancos de dados.",
      en: "Software engineering, design patterns, project architecture, development methodologies and databases.",
    },
  },
  {
    name: { pt: "Perto do hardware", en: "Close to the hardware" },
    text: {
      pt: "Detector de arritmia cardíaca em FPGA, com Verilog. Jogo de reação em VHDL. Laser tag com microprocessadores, em C e C++.",
      en: "A cardiac arrhythmia detector on FPGA, in Verilog. A reaction game in VHDL. Laser tag on microprocessors, in C and C++.",
    },
  },
  {
    name: { pt: "Compiladores", en: "Compilers" },
    text: {
      pt: "Um analisador estático para a linguagem Storm, com análise léxica e tabela de símbolos, em Python.",
      en: "A static checker for the Storm language, with lexical analysis and a symbol table, in Python.",
    },
  },
  {
    name: { pt: "Fora da sala", en: "Outside class" },
    text: { pt: "Clube de Programação e IEEE EMBS CIMATEC.", en: "Programming Club and IEEE EMBS CIMATEC." },
  },
];

export const CERTS: { name: string; by: string; year: string; shape: ShapeId; text: T }[] = [
  { name: "Network Technician", by: "Cisco", year: "2026", shape: "network", text: { pt: "Trilha de carreira em redes de computadores e design de rede.", en: "Career path in computer networking and network design." } },
  { name: "Junior Cybersecurity Analyst", by: "Cisco", year: "2026", shape: "shield", text: { pt: "Trilha de carreira em cibersegurança.", en: "Career path in cybersecurity." } },
  { name: "NDG Linux Essentials", by: "Cisco Networking Academy", year: "2024", shape: "terminal", text: { pt: "Fundamentos de Linux e da linha de comando.", en: "Linux and command-line fundamentals." } },
  { name: "Google Cloud Fundamentals", by: "Google", year: "2026", shape: "cloud", text: { pt: "Infraestrutura principal do GCP, incluindo Cloud Run e Compute Engine.", en: "GCP core infrastructure, including Cloud Run and Compute Engine." } },
  { name: "Google SRE Culture", by: "Google", year: "2026", shape: "gauge", text: { pt: "A cultura de confiabilidade de sistemas: medir, automatizar e aprender com as falhas.", en: "The culture of site reliability: measure, automate and learn from failure." } },
  { name: "Designer de Experimentos", by: "Universidade CIMATEC", year: "2025", shape: "flask", text: { pt: "Planejamento de experimentos, análise estatística e modelagem de dados.", en: "Design of experiments, statistical analysis and data modeling." } },
  { name: "Supervised ML: Regression", by: "IBM", year: "2025", shape: "regression", text: { pt: "Aprendizado supervisionado com modelos de regressão, em Python.", en: "Supervised learning with regression models, in Python." } },
  { name: "Exploratory Data Analysis", by: "IBM", year: "2024", shape: "histogram", text: { pt: "Estatística e análise exploratória de dados para machine learning.", en: "Statistics and exploratory data analysis for machine learning." } },
  { name: "Introduction to AI", by: "IBM", year: "2024", shape: "chip", text: { pt: "Fundamentos de inteligência artificial.", en: "Foundations of artificial intelligence." } },
  { name: "Assistente de Engenharia", by: "SENAI CIMATEC", year: "2024", shape: "gears", text: { pt: "Certificação intermediária do curso de engenharia.", en: "Engineering assistant certificate." } },
];
