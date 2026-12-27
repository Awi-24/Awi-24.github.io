// Conteúdo da home. Textos em { pt, en }; nomes próprios e URLs ficam uma vez só.
// Fontes: currículo, LinkedIn e os READMEs públicos dos projetos.

import type { ShapeId } from "@/components/car/scene";

export type T = { pt: string; en: string };
// `shape`: no que o carro se transforma enquanto o item está sendo lido (components/car/props.ts)
export type Entry = { title: T; note?: T; text: T; points?: T[]; tech?: T; shape?: ShapeId };

export const EMAIL = "adrianwidmer.work@gmail.com";
export const GITHUB = "https://github.com/Awi-24";
export const LINKEDIN = "https://www.linkedin.com/in/adrian-widmer-0587a9230";

export const PROFILE: { name: T; text: T }[] = [
  {
    name: { pt: "O que faço hoje", en: "What I do today" },
    text: {
      pt: "Lidero o uso de IA num time de engenharia da Ford e construo as ferramentas que ele usa: dashboards, buscas, chatbots e pipelines de dados.",
      en: "I lead AI adoption in a Ford engineering team and build the tools it uses: dashboards, search, chatbots and data pipelines.",
    },
  },
  {
    name: { pt: "Como trabalho", en: "How I work" },
    text: {
      pt: "Começo pelo problema de quem vai usar, desenho a arquitetura e só então escrevo código. Uso Claude Code todos os dias, com boas práticas de engenharia por trás.",
      en: "I start from the problem of whoever will use it, design the architecture and only then write code. I use Claude Code every day, backed by sound engineering practices.",
    },
  },
  {
    name: { pt: "De onde venho", en: "Where I come from" },
    text: {
      pt: "Engenharia da Computação, com quase quatro anos de pesquisa em paralelo ao trabalho: visão computacional, sinais biomédicos e estatística.",
      en: "Computer Engineering, with almost four years of research alongside my job: computer vision, biomedical signals and statistics.",
    },
  },
  {
    name: { pt: "Onde posso trabalhar", en: "Where I can work" },
    text: {
      pt: "Tenho grande interesse em trabalho remoto e experiência nele, com times grandes, multidisciplinares e internacionais. Moro em Salvador e, com cidadania brasileira e suíça, também posso trabalhar na União Europeia.",
      en: "I'm very interested in remote work and experienced in it, with large, multidisciplinary and international teams. I live in Salvador, Brazil, and with Brazilian and Swiss citizenship I can also work in the EU.",
    },
  },
];

export const JOBS: (Entry & { id: string; company: string; when: T; place: string; items: Entry[] })[] = [
  {
    id: "ai-lead",
    company: "Ford Motor Company",
    title: { pt: "AI Lead e engenheiro de software", en: "AI Lead and software engineer" },
    when: { pt: "Maio de 2024 até hoje", en: "May 2024 to present" },
    place: "Camaçari, BA",
    text: {
      pt: "Trabalho no time de Underbody Systems, que cuida da parte do carro que ninguém vê e que segura todo o resto. É um time de engenharia mecânica e de processos. Meu papel é transformar o trabalho repetitivo dele em software, dados e IA.",
      en: "I work with the Underbody Systems team, on the part of the car nobody sees and everything else sits on. It is a mechanical and process engineering team. My job is to turn its repetitive work into software, data and AI.",
    },
    points: [
      { pt: "Projeto e publico serviços no Google Cloud para uso interno da engenharia.", en: "I design and ship services on Google Cloud for internal engineering use." },
      { pt: "Construo pipelines de ETL em Python e BigQuery, que levam o dado bruto até a decisão.", en: "I build ETL pipelines in Python and BigQuery that take raw data all the way to a decision." },
      { pt: "Apresento resultados a quem é e a quem não é técnico, e transformo análise em decisão, com ganho medido de tempo, custo e precisão.", en: "I present results to technical and non-technical people, and turn analysis into decisions, with measured gains in time, cost and accuracy." },
    ],
    tech: same("Python, TypeScript, SQL, BigQuery, Vertex AI, Cloud Run, Terraform, Tekton, Linux"),
    items: [
      {
        shape: "dashboard",
        title: { pt: "Metas de redução de custos", en: "Cost-reduction targets" },
        text: {
          pt: "As metas de redução de custos de toda a área de Underbody eram divididas entre engenharia e compras numa planilha de Excel. Substituí a planilha por um dashboard interativo, em que as duas áreas trabalham sobre os mesmos números.",
          en: "Cost-reduction targets for the whole Underbody area used to be split between engineering and purchasing in an Excel spreadsheet. I replaced it with an interactive dashboard, where both areas work on the same numbers.",
        },
        points: [
          { pt: "Um assistente de LLM responde perguntas sobre os dados.", en: "An LLM assistant answers questions about the data." },
          { pt: "O mesmo assistente automatiza o preenchimento, antes manual.", en: "The same assistant automates data entry that used to be manual." },
        ],
        tech: same("React, PostgreSQL, Google Cloud, LLM, Claude Code"),
      },
      {
        shape: "omni",
        title: { pt: "OMNI", en: "OMNI" },
        text: {
          pt: "Para reunir os dados de uma análise, o engenheiro precisava entrar em vários portais. O OMNI é a fonte única de verdade que resolve isso: ele puxa só o que precisa, em um lugar.",
          en: "To gather the data for one analysis, engineers had to log into several portals. OMNI is the single source of truth that fixes it: they pull just what they need, from one place.",
        },
        points: [
          { pt: "Trata as bases que vêm do data lake.", en: "Cleans the datasets that come from the data lake." },
          { pt: "Organiza o resultado em data marts no BigQuery, separados por assunto.", en: "Organizes the result into data marts in BigQuery, split by subject." },
        ],
        tech: same("Data lake, data marts, ETL, BigQuery, Python"),
      },
      {
        shape: "chat",
        title: { pt: "Chatbot dos catálogos", en: "Catalog chatbot" },
        text: {
          pt: "As especificações técnicas dos veículos estavam espalhadas em catálogos que não conversavam entre si. Unifiquei tudo num vector store e liguei a um chatbot agêntico: o engenheiro pergunta e recebe a especificação.",
          en: "Vehicle specifications were scattered across catalogs that didn't talk to each other. I unified them in a vector store and connected it to an agentic chatbot: engineers ask and get the specification.",
        },
        tech: same("RAG, vector store, LLM, Python"),
      },
      {
        shape: "bolt",
        title: { pt: "Busca de fixadores", en: "Fastener search" },
        text: {
          pt: "Achar um parafuso equivalente a outro levava de 8 a 16 horas de comparação manual. Agora leva menos de 5 minutos, e cerca de 50 engenheiros usam a busca toda semana.",
          en: "Finding a fastener equivalent to another took 8 to 16 hours of manual comparison. It now takes under 5 minutes, and around 50 engineers use the search every week.",
        },
        points: [
          { pt: "Uma nota estatística compara mais de 20 mil peças em 72 métricas.", en: "A statistical score compares more than 20,000 parts across 72 metrics." },
          { pt: "Um LLM refina o resultado.", en: "An LLM refines the result." },
        ],
        tech: same("Python, scoring estatístico, LLM", "Python, statistical scoring, LLM"),
      },
      {
        shape: "regression",
        title: { pt: "Detecção de anomalias", en: "Anomaly detection" },
        text: {
          pt: "Não havia exemplos rotulados de erro para treinar um modelo. Combinei três métodos não supervisionados, que aprendem o que é normal e apontam o que foge disso. O sistema revelou um erro real, depois confirmado.",
          en: "There were no labeled examples of errors to train a model on. I combined three unsupervised methods that learn what is normal and flag what isn't. The system surfaced a real error, later confirmed.",
        },
        points: [{ pt: "Fiz o ciclo inteiro: extração no BigQuery, atributos, treino, validação com os engenheiros e publicação por API no GCP.", en: "I did the full cycle: extraction from BigQuery, features, training, validation with engineers and release as an API on GCP." }],
        tech: same("Isolation Forest, autoencoder, One-Class SVM, BigQuery, GCP"),
      },
      {
        shape: "chip",
        title: { pt: "IA para quem não é de TI", en: "AI beyond the tech team" },
        text: {
          pt: "Lidero a padronização do uso de IA num time que não é da área de tecnologia. Defini um caminho comum para as ideias virarem ferramenta, da automação simples ao sistema agêntico.",
          en: "I lead the standardization of AI in a team outside the tech field. I set a shared path for ideas to become tools, from simple automations to agentic systems.",
        },
        points: [{ pt: "O processo cobre ideação, arquitetura e desenvolvimento.", en: "The process covers ideation, architecture and development." }],
      },
    ],
  },
  {
    id: "estagio",
    shape: "gears",
    company: "Ford Motor Company",
    title: { pt: "Estagiário de engenharia", en: "Engineering intern" },
    when: { pt: "Janeiro de 2023 a maio de 2024", en: "January 2023 to May 2024" },
    place: "Salvador, BA",
    text: {
      pt: "Foi por onde entrei na Ford, e aconteceu em duas fases. Primeiro aprendi como um carro é desenvolvido. Depois usei isso para automatizar o que os engenheiros faziam à mão, e foi esse trabalho que levou ao cargo atual.",
      en: "This is how I joined Ford, in two phases. First I learned how a car gets developed. Then I used that to automate what engineers did by hand, and that work led to my current role.",
    },
    points: [
      { pt: "Fase 1: apoio aos times de manufatura e engenharia mecânica em problemas reais de produção e processo.", en: "Phase 1: supported manufacturing and mechanical engineering teams on real production and process problems." },
      { pt: "Fase 2: scripts em Python para análises repetitivas e fluxos em Alteryx no lugar do tratamento manual de dados.", en: "Phase 2: Python scripts for repetitive analysis, and Alteryx workflows in place of manual data handling." },
      { pt: "Ferramentas reutilizáveis, criadas junto com os engenheiros a partir do que mais atrapalhava o dia deles.", en: "Reusable tools, built with the engineers from what got in their way the most." },
    ],
    tech: same("Python, Alteryx, automação de processos", "Python, Alteryx, process automation"),
    items: [],
  },
];

export const RESEARCH: Entry[] = [
  {
    shape: "rov",
    title: { pt: "Vazamentos de óleo no fundo do mar", en: "Oil leaks on the seabed" },
    note: { pt: "Em parceria com a Shell", en: "In partnership with Shell" },
    text: {
      pt: "No fundo do mar a água é turva e quase não há luz, e é ali que um vazamento precisa ser visto cedo. O projeto usa visão computacional para detectar óleo em imagens subaquáticas de baixa visibilidade.",
      en: "On the seabed the water is murky and there is almost no light, and that is where a leak must be spotted early. The project uses computer vision to detect oil in low-visibility underwater images.",
    },
    tech: same("Visão computacional, machine learning, Python", "Computer vision, machine learning, Python"),
  },
  {
    shape: "eeg",
    title: { pt: "Crises epilépticas em sinais de EEG", en: "Epileptic seizures in EEG signals" },
    note: { pt: "Publicado no XXVIII ENMC, 2025", en: "Published at XXVIII ENMC, 2025" },
    text: {
      pt: "Pesquisa biomédica para reconhecer uma crise epiléptica cedo, pela atividade elétrica do cérebro. Investigamos como o sinal muda antes, durante e depois da crise, com dados da Universidade de Siena.",
      en: "Biomedical research to recognize an epileptic seizure early, from the brain's electrical activity. We studied how the signal changes before, during and after a seizure, with data from the University of Siena.",
    },
    points: [
      {
        pt: "Artigo: “Modeling Ictal Sentences Characterized by the Occurrence of Seizures in a Setting of Neurological Disorder”, com Orlando Mota Pires e Florencio Mendes Oliveira Filho.",
        en: "Paper: “Modeling Ictal Sentences Characterized by the Occurrence of Seizures in a Setting of Neurological Disorder”, with Orlando Mota Pires and Florencio Mendes Oliveira Filho.",
      },
    ],
    tech: same("Séries temporais, Detrended Fluctuation Analysis (DFA)", "Time series, Detrended Fluctuation Analysis (DFA)"),
  },
  {
    shape: "coins",
    title: { pt: "Gastos de deputados federais", en: "Congressional spending" },
    note: same("2023"),
    text: {
      pt: "A cota parlamentar (CEAP) é pública, mas são registros demais para ler um a um. Procurei anomalias nesses gastos e encontrei picos sistemáticos no fim do ano e partidos com comportamento parecido.",
      en: "Spending by Brazilian members of congress (CEAP) is public, but there are too many records to read one by one. I looked for anomalies and found systematic year-end spikes and parties behaving alike.",
    },
    tech: same("Python, pandas, Plotly"),
  },
  {
    shape: "shield",
    title: { pt: "Quem acha melhor uma anomalia?", en: "What finds anomalies best?" },
    note: { pt: "Benchmark no KDD Cup 1999, 2024", en: "Benchmark on KDD Cup 1999, 2024" },
    text: {
      pt: "Comparei cinco métodos na detecção de invasões de rede. O Isolation Forest achou 97,1% delas sem nenhum rótulo, um recall maior que o do XGBoost, que foi treinado com as respostas.",
      en: "I compared five methods at detecting network intrusions. Isolation Forest found 97.1% of them with no labels at all, a higher recall than XGBoost, which was trained with the answers.",
    },
    tech: same("Python, scikit-learn, Keras, XGBoost"),
  },
  {
    shape: "network",
    title: { pt: "Portal CSM, da ONU", en: "The UN's CSM portal" },
    text: {
      pt: "Desenvolvi o portal das Nações Unidas que dá apoio a imigrantes. De todos os trabalhos no CIMATEC, é o que ficou mais perto de quem usa.",
      en: "I developed the United Nations portal that supports immigrants. Of all my work at CIMATEC, it is the one that got closest to its users.",
    },
    tech: same("Desenvolvimento web", "Web development"),
  },
  {
    shape: "car",
    title: { pt: "Ecoeficiência dos carros brasileiros", en: "Eco-efficiency of Brazilian cars" },
    note: { pt: "Publicado no VIII SIINTEC, 2022", en: "Published at VIII SIINTEC, 2022" },
    text: {
      pt: "Meu primeiro artigo, publicado antes de eu entrar na Ford. É um estudo estatístico, revisado por pares, que compara a ecoeficiência de carros compactos e médios de Chevrolet, Ford, Volkswagen, Fiat e Renault no Brasil.",
      en: "My first paper, published before I joined Ford. It is a peer-reviewed statistical study comparing the eco-efficiency of compact and mid-size cars by Chevrolet, Ford, Volkswagen, Fiat and Renault in Brazil.",
    },
    tech: same("Estatística, análise de dados", "Statistics, data analysis"),
  },
];

export const PROJECTS: (Entry & { page?: string; repo?: string; icon: string; light?: boolean })[] = [
  {
    shape: "ballot",
    title: same("Agamoto"),
    icon: "/agamoto-logo.png",
    light: true,
    note: { pt: "TCC aprovado com nota máxima, 2026", en: "Thesis approved with the highest grade, 2026" },
    text: {
      pt: "Saber quem é um candidato exige cruzar órgãos públicos que não se falam. O Agamoto junta os dados do TSE, da Câmara dos Deputados e da CGU num perfil único para cada um dos 19.471 candidatos das eleições de 2026.",
      en: "Knowing who a candidate is means cross-checking public agencies that don't talk to each other. Agamoto merges data from Brazil's electoral court, lower house and comptroller into one profile for each of the 19,471 candidates in the 2026 elections.",
    },
    points: [
      { pt: "O difícil não foi o volume, foi garantir a identidade de cada pessoa e ligar registros sem uma chave em comum.", en: "Volume wasn't the hard part. It was guaranteeing each person's identity and linking records with no common key." },
      { pt: "Cada informação mantém a sua procedência, para poder ser conferida.", en: "Every piece of information keeps its source, so it can be checked." },
    ],
    tech: same("Python, TypeScript, LLM"),
  },
  {
    shape: "search",
    title: same("JumpShip"),
    icon: "/jumpship-logo.png",
    page: "/jumpship",
    repo: `${GITHUB}/JumpShip`,
    text: {
      pt: "As empresas filtram currículos com automação antes de alguém ler. O JumpShip dá a mesma arma ao candidato: procura vagas em vários sites, dá nota de 0 a 100 a cada uma e escreve um currículo em PDF sob medida.",
      en: "Companies filter résumés automatically before anyone reads them. JumpShip hands candidates the same weapon: it searches several job boards, scores each opening from 0 to 100 and writes a tailored PDF résumé.",
    },
    points: [
      { pt: "O MVP, em FastAPI e React, saiu em menos de uma semana. A versão 2.0 virou um app nativo de Windows, num instalador de 7 MB.", en: "The MVP, in FastAPI and React, took less than a week. Version 2.0 became a native Windows app, in a 7 MB installer." },
      { pt: "Funciona com modelos locais ou na nuvem, e os dados ficam no computador.", en: "Works with local or cloud models, and your data stays on your computer." },
    ],
    tech: same("Rust, axum, SQLite, Tauri, React, Ollama"),
  },
  {
    shape: "raven",
    title: same("Archivist"),
    icon: "/archivist-raven.png",
    page: "/archivist",
    repo: `${GITHUB}/archivist`,
    note: { pt: "Versão alpha", en: "Alpha release" },
    text: {
      pt: "Uma revisão sistemática da literatura é longa e cheia de etapas manuais. No Archivist, um agente conduz tudo por conversa, da pergunta de pesquisa ao relatório PRISMA, com modelos que rodam no seu computador.",
      en: "A systematic literature review is long and full of manual steps. In Archivist an agent runs it all through chat, from the research question to the PRISMA report, with models that run on your computer.",
    },
    points: [
      { pt: "Busca em bases como OpenAlex, PubMed e Semantic Scholar.", en: "Searches databases such as OpenAlex, PubMed and Semantic Scholar." },
      { pt: "Faz a triagem por título, resumo e texto completo, este último com RAG.", en: "Screens by title, abstract and full text, the latter with RAG." },
    ],
    tech: same("Rust, Tauri, React, SQLite, Ollama"),
  },
  {
    shape: "asterisks",
    title: same("Eddie"),
    icon: "/eddie-logo.png",
    light: true,
    page: "/eddie",
    repo: `${GITHUB}/eddie`,
    note: { pt: "Antes, ez.down", en: "Formerly ez.down" },
    text: {
      pt: "Editor de Markdown em que você escreve direto no texto formatado, sem ver a sintaxe. Tem 14 temas, exporta em PDF e desenha fórmulas e diagramas. Roda em Windows, Linux e macOS, e foi feito inteiro com Claude Code.",
      en: "A Markdown editor where you write straight into the formatted text, without seeing the syntax. It has 14 themes, exports to PDF and renders formulas and diagrams. It runs on Windows, Linux and macOS, and was built entirely with Claude Code.",
    },
    tech: same("Rust, Tauri, TypeScript, Milkdown"),
  },
  {
    shape: "moon",
    title: same("Naiah"),
    icon: "/naiah/icon.png",
    page: "/naiah",
    note: { pt: "Android, em breve", en: "Android, coming soon" },
    text: {
      pt: "App de ciclo menstrual que nem pede acesso à internet: sem conta, sem servidor e com tudo criptografado no celular. A previsão mostra a chance de cada dia em vez de cravar uma data.",
      en: "A period tracker that doesn't even ask for internet access: no account, no server, and everything encrypted on the phone. The forecast shows each day's chance instead of promising a date.",
    },
    tech: same("Android, SQLCipher"),
  },
  {
    shape: "wheel",
    title: same("Arena Slop"),
    icon: "/arena-slop/icon.png",
    page: "/arena-slop",
    note: { pt: "Android, em breve", en: "Android, coming soon" },
    text: {
      pt: "Um feed de 14 simulações no estilo “qual cor vence”, com apostas em pontos fictícios. A física é determinística, e o app simula a próxima rodada centenas de vezes para calcular quanto cada cor paga.",
      en: "A feed of 14 “which color wins” simulations, with bets in fictional points. The physics is deterministic, and the app simulates the next round hundreds of times to work out what each color pays.",
    },
    tech: same("React Native, Expo, Skia, SQLite"),
  },
];

export const STACK: { name: T; items: T; where: T }[] = [
  {
    name: { pt: "IA aplicada", en: "Applied AI" },
    items: same("LLMs, RAG, agentes, LangGraph, LangChain, ChromaDB, Vertex AI, Anthropic API, OpenAI API, Ollama", "LLMs, RAG, agents, LangGraph, LangChain, ChromaDB, Vertex AI, Anthropic API, OpenAI API, Ollama"),
    where: { pt: "Meu foco hoje: chatbots, buscas e assistentes na Ford, e a base do JumpShip e do Archivist.", en: "My focus today: chatbots, search and assistants at Ford, and the core of JumpShip and Archivist." },
  },
  {
    name: { pt: "Desenvolvimento assistido por IA", en: "AI-assisted development" },
    items: same("Claude Code, Cursor, prompt engineering"),
    where: { pt: "Ampla experiência, de protótipos a sistemas em uso. O projeto vem antes da primeira linha de código.", en: "Extensive experience, from prototypes to systems in use. Design comes before the first line of code." },
  },
  {
    name: { pt: "Engenharia de software", en: "Software engineering" },
    items: { pt: "Arquitetura, design patterns, metodologias de desenvolvimento, CI/CD", en: "Architecture, design patterns, development methodologies, CI/CD" },
    where: { pt: "É a base de tudo o que coloco em produção, e veio da graduação.", en: "The base of everything I ship, and it came from my degree." },
  },
  {
    name: { pt: "Dados, nuvem e automação", en: "Data, cloud and automation" },
    items: same("BigQuery, pandas, ETL, data marts, PostgreSQL, Cloud Run, Terraform, Tekton, Docker, Alteryx, Power Automate"),
    where: { pt: "Usados no OMNI, no dashboard de custos e nas automações do estágio.", en: "Used in OMNI, the cost dashboard and the automations from my internship." },
  },
  {
    name: { pt: "Machine learning", en: "Machine learning" },
    items: { pt: "scikit-learn, Keras, TensorFlow, SageMaker, visão computacional, séries temporais, detecção de anomalias", en: "scikit-learn, Keras, TensorFlow, SageMaker, computer vision, time series, anomaly detection" },
    where: { pt: "Aplicado na pesquisa e na detecção de anomalias da Ford.", en: "Applied in research and in anomaly detection at Ford." },
  },
  {
    name: { pt: "Linguagens", en: "Languages" },
    items: same("Python, SQL, TypeScript, JavaScript, Rust, Java, C, C++, Dart, Assembly"),
    where: { pt: "Python, SQL e TypeScript no trabalho. Rust nos meus apps.", en: "Python, SQL and TypeScript at work. Rust in my own apps." },
  },
  {
    name: { pt: "Aplicações", en: "Applications" },
    items: same("FastAPI, REST APIs, React, React Native, Flutter, Tauri"),
    where: { pt: "Web, desktop e celular, do back-end à interface.", en: "Web, desktop and mobile, from back end to interface." },
  },
  {
    name: { pt: "Hardware e baixo nível", en: "Hardware and low level" },
    items: { pt: "Verilog, VHDL, FPGA, microprocessadores, sistemas embarcados, Linux", en: "Verilog, VHDL, FPGA, microprocessors, embedded systems, Linux" },
    where: { pt: "Projetos da graduação, descritos logo abaixo.", en: "Projects from my degree, described just below." },
  },
];

function same(pt: string, en = pt): T {
  return { pt, en };
}

export const DEGREE: { name: T; text: T }[] = [
  {
    name: { pt: "Projeto e arquitetura", en: "Design and architecture" },
    text: {
      pt: "Engenharia de software, design patterns, arquitetura de projetos, metodologias de desenvolvimento e bancos de dados. É o que sustenta meu trabalho de hoje.",
      en: "Software engineering, design patterns, project architecture, development methodologies and databases. It is what holds up my work today.",
    },
  },
  {
    name: { pt: "Perto do hardware", en: "Close to the hardware" },
    text: {
      pt: "Um detector de arritmia cardíaca em FPGA, com Verilog. Um jogo de reação em VHDL. Um laser tag com microprocessadores, em C e C++.",
      en: "A cardiac arrhythmia detector on FPGA, in Verilog. A reaction game in VHDL. Laser tag on microprocessors, in C and C++.",
    },
  },
  {
    name: { pt: "Compiladores", en: "Compilers" },
    text: {
      pt: "Um analisador estático para a linguagem Storm, com análise léxica e tabela de símbolos, escrito em Python.",
      en: "A static checker for the Storm language, with lexical analysis and a symbol table, written in Python.",
    },
  },
  {
    name: { pt: "Fora da sala", en: "Outside class" },
    text: {
      pt: "Clube de Programação e IEEE EMBS CIMATEC, o grupo de engenharia biomédica que se liga à pesquisa com EEG.",
      en: "Programming Club and IEEE EMBS CIMATEC, the biomedical engineering group that ties into the EEG research.",
    },
  },
];

type Cert = { name: string; by: string; year: string; shape: ShapeId; text: T };
export const CERTS: { name: T; items: Cert[] }[] = [
  {
    name: { pt: "Certificados em infraestrutura e engenharia", en: "Certificates in infrastructure and engineering" },
    items: [
      { name: "Network Technician", by: "Cisco", year: "2026", shape: "network", text: { pt: "Trilha de carreira em redes de computadores e design de rede.", en: "Career path in computer networking and network design." } },
      { name: "Junior Cybersecurity Analyst", by: "Cisco", year: "2026", shape: "shield", text: { pt: "Trilha de carreira em cibersegurança.", en: "Career path in cybersecurity." } },
      { name: "Google Cloud Fundamentals", by: "Google", year: "2026", shape: "cloud", text: { pt: "Infraestrutura principal do GCP, incluindo Cloud Run e Compute Engine.", en: "GCP core infrastructure, including Cloud Run and Compute Engine." } },
      { name: "Google SRE Culture", by: "Google", year: "2026", shape: "gauge", text: { pt: "A cultura de confiabilidade de sistemas: medir, automatizar e aprender com as falhas.", en: "The culture of site reliability: measure, automate and learn from failure." } },
      { name: "NDG Linux Essentials", by: "Cisco Networking Academy", year: "2024", shape: "terminal", text: { pt: "Fundamentos de Linux e da linha de comando.", en: "Linux and command-line fundamentals." } },
      { name: "Assistente de Engenharia", by: "SENAI CIMATEC", year: "2024", shape: "gears", text: { pt: "Certificação intermediária do curso de engenharia.", en: "Engineering assistant certificate." } },
    ],
  },
  {
    name: { pt: "Certificados em dados e IA", en: "Certificates in data and AI" },
    items: [
      { name: "Designer de Experimentos", by: "Universidade CIMATEC", year: "2025", shape: "flask", text: { pt: "Planejamento de experimentos, análise estatística e modelagem de dados.", en: "Design of experiments, statistical analysis and data modeling." } },
      { name: "Supervised ML: Regression", by: "IBM", year: "2025", shape: "regression", text: { pt: "Aprendizado supervisionado com modelos de regressão, em Python.", en: "Supervised learning with regression models, in Python." } },
      { name: "ML Foundations", by: "AWS Academy", year: "2024", shape: "cloud", text: { pt: "Fundamentos de machine learning e prática com o Amazon SageMaker.", en: "Machine learning foundations and hands-on work with Amazon SageMaker." } },
      { name: "Exploratory Data Analysis", by: "IBM", year: "2024", shape: "histogram", text: { pt: "Estatística e análise exploratória de dados para machine learning.", en: "Statistics and exploratory data analysis for machine learning." } },
      { name: "Introduction to AI", by: "IBM", year: "2024", shape: "chip", text: { pt: "Fundamentos de inteligência artificial.", en: "Foundations of artificial intelligence." } },
    ],
  },
];
