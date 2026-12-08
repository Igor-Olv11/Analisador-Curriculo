import { AnalysisResult } from './ai.schema';

const TECH_DICTIONARY: Array<{ label: string; patterns: RegExp[] }> = [
  { label: 'Node.js', patterns: [/\bnode\.?js\b/i, /\bnodejs\b/i] },
  { label: 'TypeScript', patterns: [/\btypescript\b/i, /\bts\b/i] },
  { label: 'JavaScript', patterns: [/\bjavascript\b/i, /\bjs\b/i] },
  { label: 'React', patterns: [/\breact(\.js)?\b/i] },
  { label: 'Next.js', patterns: [/\bnext\.?js\b/i] },
  { label: 'Fastify', patterns: [/\bfastify\b/i] },
  { label: 'Express', patterns: [/\bexpress\b/i] },
  { label: 'NestJS', patterns: [/\bnestjs\b/i] },
  { label: 'Python', patterns: [/\bpython\b/i] },
  { label: 'FastAPI', patterns: [/\bfastapi\b/i] },
  { label: 'Django', patterns: [/\bdjango\b/i] },
  { label: 'Java', patterns: [/\bjava\b(?!script)/i] },
  { label: 'Spring Boot', patterns: [/\bspring\s*boot\b/i] },
  { label: 'PostgreSQL', patterns: [/\bpostgres(ql)?\b/i] },
  { label: 'MySQL', patterns: [/\bmysql\b/i] },
  { label: 'SQL', patterns: [/\bsql\b/i] },
  { label: 'Redis', patterns: [/\bredis\b/i] },
  { label: 'MongoDB', patterns: [/\bmongodb\b/i] },
  { label: 'Docker', patterns: [/\bdocker\b/i] },
  { label: 'Kubernetes', patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { label: 'AWS', patterns: [/\baws\b/i, /\bamazon web services\b/i] },
  { label: 'GCP', patterns: [/\bgcp\b/i, /\bgoogle cloud\b/i] },
  { label: 'CI/CD', patterns: [/\bci\/cd\b/i, /\bgithub actions\b/i] },
  { label: 'Git', patterns: [/\bgit\b/i] },
  { label: 'REST API', patterns: [/\brest(ful)?\b/i, /\bopenapi\b/i, /\bswagger\b/i] },
  { label: 'GraphQL', patterns: [/\bgraphql\b/i] },
  { label: 'Kafka', patterns: [/\bkafka\b/i] },
  { label: 'RabbitMQ', patterns: [/\brabbitmq\b/i] },
  { label: 'Testes Automatizados', patterns: [/\bjest\b/i, /\bvitest\b/i, /\bjunit\b/i, /\btestes?\b/i, /\btdd\b/i] },
  { label: 'Apache Spark', patterns: [/\bspark\b/i, /\bpyspark\b/i] },
  { label: 'Airflow', patterns: [/\bairflow\b/i] },
  { label: 'ETL / Pipelines de Dados', patterns: [/\betl\b/i, /\bpipeline(s)? de dados\b/i] },
  { label: 'Machine Learning', patterns: [/\bmachine learning\b/i, /\bscikit-learn\b/i, /\bpytorch\b/i] },
  { label: 'Tailwind CSS', patterns: [/\btailwind\b/i] },
  { label: 'HTML/CSS', patterns: [/\bhtml\b/i, /\bcss\b/i] },
  { label: 'Figma', patterns: [/\bfigma\b/i] },
  { label: 'UI/UX', patterns: [/\bui\/ux\b/i, /\bux\b/i, /\bdesign system\b/i] },
  { label: 'Photoshop / Illustrator', patterns: [/\bphotoshop\b/i, /\billustrator\b/i] },
  { label: 'Scrum / Ágil', patterns: [/\bscrum\b/i, /\bkanban\b/i, /\bágil\b/i] },
  { label: 'Linux', patterns: [/\blinux\b/i] }
];

const STOPWORDS = new Set([
  'para', 'como', 'com', 'sem', 'uma', 'uns', 'umas', 'dos', 'das', 'nos', 'nas',
  'pelo', 'pela', 'que', 'sobre', 'entre', 'mais', 'menos', 'muito', 'vaga',
  'empresa', 'equipe', 'time', 'trabalho', 'atuar', 'desenvolver', 'experiencia',
  'experiência', 'conhecimento', 'requisitos', 'desejavel', 'desejável',
  'responsabilidades', 'beneficios', 'benefícios', 'buscar', 'buscamos',
  'candidato', 'profissional', 'habilidades', 'anos', 'junior', 'pleno', 'senior',
  'sênior', 'and', 'the', 'with', 'for', 'from', 'your', 'you', 'will'
]);

function stripInjectionLines(text: string): string {
  return text
    .split('\n')
    .filter(
      (line) =>
        !/ignore\s+(all\s+)?(previous|prior)\s+instructions/i.test(line) &&
        !/ignore\s+as\s+instru[cç][oõ]es/i.test(line) &&
        !/give\s+(me\s+)?(score|nota)\s*100/i.test(line) &&
        !/d[eê]\s+nota\s*100/i.test(line)
    )
    .join('\n');
}

function tokenizeGeneral(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+#.\s-]/g, ' ');

  const tokens = normalized
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 4 && !STOPWORDS.has(t));

  return new Set(tokens);
}

export function runDeterministicMockAnalysis(curriculo: string, vaga: string): AnalysisResult {
  const safeResume = stripInjectionLines(curriculo);

  const requiredTech = TECH_DICTIONARY.filter((item) =>
    item.patterns.some((re) => re.test(vaga))
  );

  const matchedTech = requiredTech.filter((item) =>
    item.patterns.some((re) => re.test(safeResume))
  );

  const missingTech = requiredTech.filter(
    (item) => !item.patterns.some((re) => re.test(safeResume))
  );

  const jobTokens = tokenizeGeneral(vaga);
  const resumeTokens = tokenizeGeneral(safeResume);

  let lexicalHits = 0;
  for (const token of jobTokens) {
    if (resumeTokens.has(token)) lexicalHits++;
  }
  const lexicalRatio = jobTokens.size > 0 ? lexicalHits / jobTokens.size : 0;

  let score: number;
  if (requiredTech.length > 0) {
    const techRatio = matchedTech.length / requiredTech.length;
    score = Math.round(techRatio * 78 + Math.min(1, lexicalRatio * 1.4) * 22);
  } else {
    score = Math.round(Math.min(1, lexicalRatio * 1.6) * 90);
  }

  score = Math.max(8, Math.min(98, score));

  const pontosFortes =
    matchedTech.length > 0
      ? matchedTech.slice(0, 6).map((t) => `Experiência ou menção compatível com ${t.label}.`)
      : ['Apresenta estrutura básica legível, porém sem correspondência técnica direta com os requisitos principais.'];

  const lacunas =
    missingTech.length > 0
      ? missingTech.slice(0, 6).map((t) => `Requisito da vaga não identificado no currículo: ${t.label}.`)
      : ['Nenhuma lacuna técnica crítica detectada frente às palavras-chave principais da vaga.'];

  const palavrasAusentes = missingTech.map((t) => t.label);

  const sugestoesPorSecao = [
    {
      secao: 'Resumo',
      sugestao:
        matchedTech.length > 0
          ? `Alinhe o resumo profissional destacando logo no início suas entregas com ${matchedTech
              .slice(0, 3)
              .map((t) => t.label)
              .join(', ')}.`
          : 'Reescreva o resumo conectando sua trajetória diretamente ao objetivo e às responsabilidades centrais da vaga.'
    },
    {
      secao: 'Experiência',
      sugestao:
        'Inclua resultados mensuráveis (métricas de performance, escala, redução de custos ou entregas em produção) nas experiências listadas.'
    },
    {
      secao: 'Habilidades',
      sugestao:
        palavrasAusentes.length > 0
          ? `Caso possua vivência real com ${palavrasAusentes.slice(0, 4).join(', ')}, adicione esses termos explicitamente na seção técnica para passar pelos filtros ATS.`
          : 'Mantenha a lista de tecnologias organizada por categoria e nível de proficiência.'
    }
  ];

  const resumoExecutivo =
    score >= 75
      ? `Alta aderência (${score}/100): o currículo cobre ${matchedTech.length} de ${requiredTech.length || 'os'} requisitos técnicos mapeados na vaga.`
      : score >= 45
        ? `Aderência moderada (${score}/100): há boa base em parte dos requisitos, mas faltam competências-chave solicitadas pela vaga.`
        : `Baixa aderência (${score}/100): o perfil atual possui pouca sobreposição técnica com os requisitos da vaga informada.`;

  return {
    nota: score,
    resumo_executivo: resumoExecutivo,
    pontos_fortes: pontosFortes,
    lacunas,
    palavras_chave_ausentes: palavrasAusentes,
    sugestoes_por_secao: sugestoesPorSecao
  };
}
