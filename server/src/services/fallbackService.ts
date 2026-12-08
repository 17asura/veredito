import type {
  AnalyzeDocRequest,
  AnalyzeDocResponse,
  BreakdownRequest,
  BreakdownResponse,
  DecideOptionRequest,
  DecideOptionResponse,
  PickNextRequest,
  PickNextResponse,
  ReviewStepsRequest,
  ReviewStepsResponse,
  TiebreakRequest,
  TiebreakResponse,
  TopicsRequest,
  TopicsResponse,
  TopicProposal,
} from '../schemas/aiSchemas.js';

function pickVariantIndex(seedText: string, total: number, previousValues?: string[], candidateStrings?: string[]): number {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const startIdx = hash % total;
  if (!previousValues || previousValues.length === 0 || !candidateStrings) {
    return startIdx;
  }
  const prevSet = new Set(previousValues.map((p) => p.trim().toLowerCase()));
  for (let offset = 0; offset < total; offset++) {
    const idx = (startIdx + offset) % total;
    const candidate = candidateStrings[idx]?.trim().toLowerCase();
    if (candidate && !prevSet.has(candidate)) {
      return idx;
    }
  }
  return (startIdx + 1) % total;
}

export function fallbackBreakdown(input: BreakdownRequest): BreakdownResponse {
  const titleClean = input.taskTitle.trim();
  const titleLower = titleClean.toLowerCase();
  const isLowEnergy = input.energy === 'baixa';
  const stepScale = isLowEnergy ? 0.8 : 1;
  const clampMin = (m: number) => Math.max(5, Math.min(15, Math.round(m * stepScale)));

  const topicVariants: BreakdownResponse[] = [
    {
      source: 'fallback',
      encouragement: 'Não precisas de escolher o tema definitivo hoje; basta reduzir o campo a duas opções viáveis.',
      steps: [
        { title: 'Abrir uma nota em branco e escrever a unidade curricular ou área que mais te atrai', minutes: 2 },
        { title: 'Listar 3 problemas práticos recentes dessa área sem julgar ainda a qualidade', minutes: clampMin(8) },
        { title: 'Fazer uma pesquisa rápida na DGSI ou no repositório da faculdade para ver se há fontes', minutes: clampMin(12) },
        { title: 'Riscar a opção mais vaga e sublinhar a pergunta que consegues responder no prazo', minutes: clampMin(6) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Começa pelo critério da exequibilidade: um bom tema de Mestrado é um tema delimitado.',
      steps: [
        { title: 'Anotar em 2 linhas o prazo e o número aproximado de páginas do trabalho', minutes: 2 },
        { title: 'Escolher 1 diploma recente ou 1 acórdão controverso como ponto de partida concreto', minutes: clampMin(10) },
        { title: 'Transformar esse problema numa pergunta direta começada por "Em que medida…"', minutes: clampMin(8) },
        { title: 'Confirmar que existem pelo menos 3 referências doutrinais portuguesas acessíveis', minutes: clampMin(8) },
      ],
    },
  ];

  const caseLawVariants: BreakdownResponse[] = [
    {
      source: 'fallback',
      encouragement: 'Trata a pesquisa como uma triagem rápida de 3 decisões, não como um levantamento exaustivo.',
      steps: [
        { title: 'Abrir o portal da DGSI (ou EUR-Lex) e escrever apenas 2 palavras-chave principais', minutes: 2 },
        { title: 'Filtrar pelos últimos 5 anos e abrir apenas os 3 sumários mais relevantes', minutes: clampMin(10) },
        { title: 'Copiar a data, tribunal e 2 linhas da questão decidida para o teu documento de trabalho', minutes: clampMin(10) },
        { title: 'Anotar numa frase se cada decisão apoia ou contraria a tua hipótese inicial', minutes: clampMin(6) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Não leias acórdãos inteiros à primeira vista; extrai primeiro o sumário e a razão de decidir.',
      steps: [
        { title: 'Criar uma tabela simples com 3 colunas: Tribunal/Data, Questão e Sentido da Decisão', minutes: 3 },
        { title: 'Selecionar 2 decisões do STJ/STA ou TJUE apenas pelos respetivos descritores', minutes: clampMin(10) },
        { title: 'Sublinhar apenas os parágrafos finais da fundamentação de direito (sem ler todo o relatório)', minutes: clampMin(12) },
        { title: 'Registar 1 citação curta útil para usar na secção correspondente do texto', minutes: clampMin(6) },
      ],
    },
  ];

  const outlineVariants: BreakdownResponse[] = [
    {
      source: 'fallback',
      encouragement: 'Um índice provisório serve apenas para te dar chão firme; podes ajustá-lo depois.',
      steps: [
        { title: 'Escrever no topo do documento a pergunta central que o trabalho tem de responder', minutes: 2 },
        { title: 'Definir 3 blocos simples: Enquadramento, Análise Crítica e Conclusão', minutes: clampMin(7) },
        { title: 'Desdobrar apenas o capítulo principal em 2 ou 3 subpontos concretos', minutes: clampMin(10) },
        { title: 'Atribuir uma estimativa aproximada de páginas a cada secção para validar o equilíbrio', minutes: clampMin(6) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Pensa no índice como um percurso lógico de resposta à tua pergunta de investigação.',
      steps: [
        { title: 'Listar 5 palavras-chave essenciais que não podem faltar no teu texto', minutes: 2 },
        { title: 'Agrupar essas palavras em 2 capítulos principais + 1 capítulo introdutório breve', minutes: clampMin(8) },
        { title: 'Escrever uma frase-guia por baixo de cada capítulo a explicar o que vais provar ali', minutes: clampMin(10) },
        { title: 'Cortar qualquer subponto secundário que fuja à pergunta central', minutes: clampMin(6) },
      ],
    },
  ];

  const introVariants: BreakdownResponse[] = [
    {
      source: 'fallback',
      encouragement: 'O primeiro rascunho não tem de ser brilhante — só precisa de existir para poder ser melhorado.',
      steps: [
        { title: 'Abrir o documento e escrever o título provisório e a data de hoje', minutes: 2 },
        { title: 'Redigir 3 frases soltas a explicar porque o problema jurídico importa hoje', minutes: clampMin(8) },
        { title: 'Formular a pergunta de investigação numa única frase clara (mesmo que imperfeita)', minutes: clampMin(8) },
        { title: 'Escrever em tópicos a ordem pela qual vais apresentar os argumentos no texto', minutes: clampMin(10) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Podes escrever a introdução provisória em 4 parágrafos curtos e só a afinar no final.',
      steps: [
        { title: 'Escrever no ficheiro os 4 marcadores: Contexto, Problema, Metodologia, Estrutura', minutes: 2 },
        { title: 'Preencher o marcador "Problema" com a questão concreta em 2 ou 3 linhas', minutes: clampMin(7) },
        { title: 'Indicar em 2 linhas que diplomas e jurisprudência vais analisar (Metodologia)', minutes: clampMin(7) },
        { title: 'Resumir num parágrafo curto o percurso dos capítulos seguintes', minutes: clampMin(8) },
      ],
    },
  ];

  const footnoteVariants: BreakdownResponse[] = [
    {
      source: 'fallback',
      encouragement: 'Rever por camadas pequenas evita o cansaço e garante rigor formal sem bloqueio.',
      steps: [
        { title: 'Abrir o ficheiro na última página ou secção onde ficaste e marcar os "[verificar]"', minutes: 2 },
        { title: 'Conferir e uniformizar apenas as primeiras 5 notas de rodapé segundo a norma adotada', minutes: clampMin(10) },
        { title: 'Confirmar que todos os diplomas legais referidos têm indicação correta da versão em vigor', minutes: clampMin(10) },
        { title: 'Atualizar a lista de bibliografia final com as obras citadas nessa secção', minutes: clampMin(8) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Separa a verificação formal por tipo (primeiro legislação, depois doutrina e jurisprudência).',
      steps: [
        { title: 'Fazer uma pesquisa no texto por "art." ou "DL" para localizar rapidamente citações legais', minutes: 2 },
        { title: 'Confirmar a grafia uniforme dos autores e títulos abreviados (op. cit. / ibidem)', minutes: clampMin(10) },
        { title: 'Verificar se todos os links da DGSI ou EUR-Lex têm data de acesso uniforme', minutes: clampMin(8) },
        { title: 'Passar os olhos pela bibliografia final em ordem alfabética por apelido', minutes: clampMin(7) },
      ],
    },
  ];

  const genericVariants: BreakdownResponse[] = [
    {
      source: 'fallback',
      encouragement: 'Quebra a inércia com um gesto mínimo de 2 minutos; o ritmo vem depois de começares.',
      steps: [
        { title: `Abrir o documento ou material de "${titleClean}" e escrever o objetivo numa linha`, minutes: 2 },
        { title: `Selecionar apenas as 2 fontes ou apontamentos essenciais para avançar em "${titleClean}"`, minutes: clampMin(8) },
        { title: `Produzir um primeiro bloco curto de notas ou texto sobre "${titleClean}"`, minutes: clampMin(12) },
        { title: 'Guardar o ficheiro com uma nota de uma linha sobre onde retomar na próxima sessão', minutes: clampMin(5) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Não tentes fechar a tarefa inteira hoje — define apenas a primeira entrega visível.',
      steps: [
        { title: `Escrever num papel ou nota 3 perguntas concretas ligadas a "${titleClean}"`, minutes: 3 },
        { title: `Escolher a pergunta mais simples de "${titleClean}" e reunir 1 referência de apoio`, minutes: clampMin(8) },
        { title: 'Redigir 1 parágrafo ou esquema sintético de resposta sem editar ainda o estilo', minutes: clampMin(10) },
        { title: 'Marcar o próximo passo exato para quando voltares a este tema', minutes: clampMin(5) },
      ],
    },
    {
      source: 'fallback',
      encouragement: 'Divide pelo método da fatia mínima: começa pelo núcleo mais fácil da tarefa.',
      steps: [
        { title: `Criar o espaço de trabalho de "${titleClean}" (pasta, documento ou marcador no PDF)`, minutes: 2 },
        { title: `Extrair 3 pontos-chave ou artigos relevantes para "${titleClean}"`, minutes: clampMin(10) },
        { title: `Organizar esses 3 pontos numa sequência lógica curta dentro de "${titleClean}"`, minutes: clampMin(10) },
        { title: 'Rever rapidamente se o resultado responde ao que precisas hoje', minutes: clampMin(5) },
      ],
    },
  ];

  let variants = genericVariants;
  if (titleLower.includes('tema') || titleLower.includes('disserta')) {
    variants = topicVariants;
  } else if (titleLower.includes('jurisprud') || titleLower.includes('dgsi') || titleLower.includes('tjue') || titleLower.includes('acórd')) {
    variants = caseLawVariants;
  } else if (titleLower.includes('índice') || titleLower.includes('indice') || titleLower.includes('estrutur')) {
    variants = outlineVariants;
  } else if (titleLower.includes('introdu') || titleLower.includes('escrever') || titleLower.includes('redig')) {
    variants = introVariants;
  } else if (titleLower.includes('rodapé') || titleLower.includes('bibliograf') || titleLower.includes('rever') || titleLower.includes('cita')) {
    variants = footnoteVariants;
  }

  const firstStepTitles = variants.map((v) => v.steps[0].title);
  const idx = pickVariantIndex(
    `${titleClean}|${input.energy ?? ''}|${input.previousSteps?.length ?? 0}`,
    variants.length,
    input.previousSteps,
    firstStepTitles,
  );
  return variants[idx];
}

export function fallbackTopics(input: TopicsRequest): TopicsResponse {
  const area = input.area.trim();
  const areaLower = area.toLowerCase();
  const constraintNote = input.constraints?.trim()
    ? ` (delimitado a ${input.constraints.trim()})`
    : '';

  let proposals: TopicProposal[];

  if (areaLower.includes('penal') || areaLower.includes('crime')) {
    proposals = [
      {
        title: `Responsabilidade penal das pessoas coletivas e programas de cumprimento normativo em ${area}`,
        researchQuestion: 'Em que medida um programa de compliance efetivo deve afastar ou atenuar a imputação à pessoa coletiva no ordenamento português?',
        sourcesHint: 'Código Penal (art. 11.º), jurisprudência do STJ e Tribunais da Relação na DGSI, e doutrina portuguesa sobre direito penal secundário.',
        suggestedScores: { sources: 5, feasibility: 4 },
      },
      {
        title: 'Prova digital e admissibilidade de metadados na investigação criminal pós-declaração de inconstitucionalidade',
        researchQuestion: 'Como compatibilizar a eficácia da investigação penal com as exigências do Tribunal Constitucional e do TJUE sobre conservação de dados?',
        sourcesHint: 'Acórdãos do Tribunal Constitucional, jurisprudência do TJUE sobre proteção de dados e Lei do Cibercrime.',
        suggestedScores: { sources: 5, feasibility: 4 },
      },
      {
        title: 'O princípio ne bis in idem entre o ilícito contraordenacional económico e o crime',
        researchQuestion: 'Quais os critérios materiais que delimitam a dupla punição sancionatória no direito sancionatório português e europeu?',
        sourcesHint: 'Jurisprudência do TJUE, Tribunal Europeu dos Direitos Humanos e doutrina portuguesa sobre direito das contraordenações.',
        suggestedScores: { sources: 4, feasibility: 3 },
      },
      {
        title: `Delação premiada e colaboração processual: limites garantísticos${constraintNote}`,
        researchQuestion: 'Até onde pode a cooperação do arguido justificar atenuações especiais da pena sem comprimir o direito à não autoincriminação?',
        sourcesHint: 'Código de Processo Penal, legislação anticorrupção em vigor e jurisprudência constitucional portuguesa.',
        suggestedScores: { sources: 4, feasibility: 5 },
      },
    ];
  } else if (areaLower.includes('admin') || areaLower.includes('público') || areaLower.includes('publico')) {
    proposals = [
      {
        title: 'Decisão administrativa automatizada e dever de fundamentação expressa no CPA',
        researchQuestion: 'Os algoritmos de apoio à decisão pública satisfazem o direito fundamental à fundamentação e à tutela jurisdicional efetiva?',
        sourcesHint: 'Código do Procedimento Administrativo, Regulamento (UE) sobre IA (AI Act) e doutrina portuguesa de Direito Administrativo.',
        suggestedScores: { sources: 4, feasibility: 4 },
      },
      {
        title: 'Contratação pública ecológica e margens de discricionariedade na escolha dos critérios de adjudicação',
        researchQuestion: 'Até que ponto o Código dos Contratos Públicos permite ponderar critérios ambientais sem distorcer a concorrência?',
        sourcesHint: 'Código dos Contratos Públicos, Diretivas Europeias de Contratação Pública e acórdãos do STA na DGSI.',
        suggestedScores: { sources: 5, feasibility: 5 },
      },
      {
        title: 'Responsabilidade civil extracontratual do Estado por omissão de fiscalização regulatória',
        researchQuestion: 'Quando se verifica ilicitude e nexo de causalidade adequados na inércia de entidades reguladoras independentes?',
        sourcesHint: 'Regime da Responsabilidade Civil Extracontratual do Estado e jurisprudência do Supremo Tribunal Administrativo.',
        suggestedScores: { sources: 4, feasibility: 4 },
      },
      {
        title: `Simplificação procedimental no licenciamento urbanístico e silêncio administrativo${constraintNote}`,
        researchQuestion: 'Os mecanismos recentes de deferimento tácito reforçam a segurança jurídica ou transferem riscos para os particulares?',
        sourcesHint: 'RJUE, CPA, pareceres da Provedoria de Justiça e jurisprudência administrativa recente na DGSI.',
        suggestedScores: { sources: 4, feasibility: 5 },
      },
    ];
  } else if (areaLower.includes('civil') || areaLower.includes('contrat') || areaLower.includes('consum')) {
    proposals = [
      {
        title: 'Alteração superveniente das circunstâncias e dever de renegociação nos contratos de longa duração',
        researchQuestion: 'O artigo 437.º do Código Civil comporta um dever implícito de renegociação de boa-fé antes da resolução contratual?',
        sourcesHint: 'Código Civil português, jurisprudência do STJ na DGSI e doutrina portuguesa das obrigações.',
        suggestedScores: { sources: 5, feasibility: 5 },
      },
      {
        title: 'Responsabilidade civil por danos causados por sistemas autónomos no direito privado português',
        researchQuestion: 'O regime da responsabilidade pelo risco no Código Civil é suficiente ou exige adaptação perante as novas diretivas europeias?',
        sourcesHint: 'Código Civil, Diretiva (UE) sobre responsabilidade por produtos defeituosos e doutrina civilista contemporânea.',
        suggestedScores: { sources: 4, feasibility: 4 },
      },
      {
        title: 'Cláusulas contratuais gerais digitais e transparência nos termos de adesão em plataformas',
        researchQuestion: 'Como aferir a efetiva comunicação e clareza das cláusulas em contratos celebrados por um clique?',
        sourcesHint: 'Regime das Cláusulas Contratuais Gerais (DL 446/85), jurisprudência do TJUE e tribunais portugueses na DGSI.',
        suggestedScores: { sources: 5, feasibility: 4 },
      },
      {
        title: `Incumprimento de contratos de compra e venda de conteúdos digitais e direito à reparação${constraintNote}`,
        researchQuestion: 'Que equilíbrio existe entre os direitos do consumidor e a proporcionalidade dos meios de ressarcimento?',
        sourcesHint: 'DL 84/2021, Diretiva (UE) 2019/770 e doutrina portuguesa de Direito do Consumo.',
        suggestedScores: { sources: 4, feasibility: 5 },
      },
    ];
  } else {
    proposals = [
      {
        title: `Impacto da regulação europeia recente na interpretação do regime jurídico de ${area}`,
        researchQuestion: `Em que medida o direito da União Europeia condiciona a aplicação prática de ${area} pelos tribunais portugueses?`,
        sourcesHint: 'Jurisprudência do TJUE (EUR-Lex), acórdãos dos tribunais superiores na DGSI e manuais de referência da disciplina.',
        suggestedScores: { sources: 4, feasibility: 4 },
      },
      {
        title: `Critérios jurisprudenciais de proporcionalidade e segurança jurídica em ${area}`,
        researchQuestion: `Como têm os tribunais portugueses ponderado os interesses conflituantes nas decisões mais recentes sobre ${area}?`,
        sourcesHint: 'Pesquisa temática na DGSI, jurisprudência do Tribunal Constitucional e anotações doutrinais em revistas jurídicas nacionais.',
        suggestedScores: { sources: 5, feasibility: 5 },
      },
      {
        title: `Desafios da transformação digital e proteção de direitos fundamentais em ${area}`,
        researchQuestion: `Os institutos clássicos de ${area} respondem adequadamente às novas realidades tecnológicas e probatórias?`,
        sourcesHint: 'Constituição da República Portuguesa, Carta dos Direitos Fundamentais da UE e doutrina portuguesa recente.',
        suggestedScores: { sources: 4, feasibility: 4 },
      },
      {
        title: `Análise crítica de um regime controverso de ${area} no direito português${constraintNote}`,
        researchQuestion: `Quais as tensões sistemáticas e propostas de melhoria interpretativa num ponto específico de ${area}?`,
        sourcesHint: 'Legislação consolidada no Diário da República, trabalhos preparatórios e artigos doutrinais de referência.',
        suggestedScores: { sources: 4, feasibility: 5 },
      },
    ];
  }

  return {
    source: 'fallback',
    proposals,
  };
}

export function fallbackTiebreak(input: TiebreakRequest): TiebreakResponse {
  const a = input.topicA.trim();
  const b = input.topicB.trim();

  const bank: TiebreakResponse[] = [
    {
      source: 'fallback',
      decidingQuestion: `Se tivesses de defender um destes temas oralmente num seminário amanhã durante 5 minutos sem notas, qual te sairia mais naturalmente: "${a}" ou "${b}"?`,
      optionALean: `Escolhe "${a}" se sentes maior fluidez e curiosidade pessoal ao explicar o problema central.`,
      optionBLean: `Escolhe "${b}" se te parece mais intuitivo de sustentar do início ao fim sem hesitar.`,
    },
    {
      source: 'fallback',
      decidingQuestion: `Em qual destes dois temas consegues imaginar, já hoje em 10 minutos, 3 acórdãos ou artigos da DGSI/EUR-Lex fáceis de encontrar: "${a}" ou "${b}"?`,
      optionALean: `Escolhe "${a}" se o acesso a jurisprudência e diplomas relevantes te parece mais direto.`,
      optionBLean: `Escolhe "${b}" se temes ficar bloqueada à procura de fontes suficientes no primeiro tema.`,
    },
    {
      source: 'fallback',
      decidingQuestion: `Qual dos dois tem fronteiras mais nítidas para caber num trabalho bem delimitado sem alastrar para 100 páginas: "${a}" ou "${b}"?`,
      optionALean: `Escolhe "${a}" se o problema jurídico já está recortado numa questão precisa.`,
      optionBLean: `Escolhe "${b}" se o primeiro te parece demasiado amplo ou arriscado para o prazo disponível.`,
    },
    {
      source: 'fallback',
      decidingQuestion: `Imagina que já estás na semana de entrega e cansada: qual destes temas continuaria a interessar-te o suficiente para rever a conclusão: "${a}" ou "${b}"?`,
      optionALean: `Escolhe "${a}" se mantém o teu interesse mesmo nos dias de menor energia.`,
      optionBLean: `Escolhe "${b}" se o sentes mais leve e sustentável até à revisão final.`,
    },
    {
      source: 'fallback',
      decidingQuestion: `Em qual dos dois temas é mais simples formular agora uma pergunta de investigação fechada (a que possas responder "sim", "não" ou "em que medida"): "${a}" ou "${b}"?`,
      optionALean: `Escolhe "${a}" se já vês claramente a tese ou resposta que queres testar.`,
      optionBLean: `Escolhe "${b}" se oferece uma controvérsia mais binária e fácil de estruturar.`,
    },
    {
      source: 'fallback',
      decidingQuestion: `Qual destes temas liga melhor a uma controvérsia prática recente dos tribunais portugueses ou do TJUE, em vez de ficar apenas na teoria abstrata: "${a}" ou "${b}"?`,
      optionALean: `Escolhe "${a}" se tem um caso concreto forte que ancora os capítulos práticos.`,
      optionBLean: `Escolhe "${b}" se traz um conflito jurídico mais vivo e atual para analisar.`,
    },
  ];

  const questions = bank.map((item) => item.decidingQuestion);
  const idx = pickVariantIndex(
    `${a}|${b}|${input.previousQuestions?.length ?? 0}`,
    bank.length,
    input.previousQuestions,
    questions,
  );
  return bank[idx];
}

export function fallbackPickNext(input: PickNextRequest): PickNextResponse {
  const candidateTasks =
    input.rejectedTaskId && input.tasks.length > 1
      ? input.tasks.filter((t) => t.id !== input.rejectedTaskId)
      : input.tasks;

  const reasonLower = (input.disagreementReason ?? '').toLowerCase();

  const sorted = [...candidateTasks].sort((a, b) => {
    const scoreTask = (t: typeof a) => {
      let score = 0;
      const fitsTime = t.effortMinutes <= input.availableMinutes;
      score += fitsTime ? 50 : -Math.abs(t.effortMinutes - input.availableMinutes);

      if (input.energy === 'baixa' || reasonLower.includes('cans') || reasonLower.includes('curt') || reasonLower.includes('long')) {
        score += Math.max(0, 40 - t.effortMinutes);
      } else if (input.energy === 'media') {
        score += 25 - Math.abs(25 - t.effortMinutes) * 0.5;
      } else {
        score += Math.min(45, t.effortMinutes) * 0.8;
      }

      if (t.deadline && t.deadline.trim().length > 0) {
        score += 12;
      }
      return score;
    };
    return scoreTask(b) - scoreTask(a);
  });

  const chosen = sorted[0];
  const energyLabel =
    input.energy === 'baixa' ? 'energia baixa' : input.energy === 'media' ? 'energia média' : 'energia alta';

  const reason = input.disagreementReason
    ? `Tendo em conta o que indicaste ("${input.disagreementReason}"), esta alternativa de ${chosen.effortMinutes}m ajusta-se melhor ao teu ritmo atual.`
    : chosen.effortMinutes <= input.availableMinutes
      ? `Esta tarefa pede cerca de ${chosen.effortMinutes} minutos e encaixa bem nos teus ${input.availableMinutes} minutos disponíveis com ${energyLabel}.`
      : `É a opção mais prioritária neste momento; podes avançar apenas os primeiros ${input.availableMinutes} minutos sem precisar de a fechar hoje.`;

  return {
    source: 'fallback',
    chosenTaskId: chosen.id,
    reason,
  };
}

export function fallbackAnalyzeDoc(input: AnalyzeDocRequest): AnalyzeDocResponse {
  const cleanText = input.markdownContent
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const headings = input.markdownContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^#{1,3}\s+/.test(l))
    .map((l) => l.replace(/^#{1,3}\s+/, '').trim())
    .filter((h) => h.length > 3 && !/^página\s+\d+$/i.test(h))
    .slice(0, 3);

  const sentences = cleanText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 220);

  const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
  const baseName = input.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();

  const excerpt = sentences.slice(0, 2).join(' ');
  const shortSummary = excerpt
    ? `Documento "${input.fileName}" (${wordCount} palavras): ${excerpt}`
    : `Documento "${input.fileName}" convertido com ${wordCount} palavras. Contém matéria jurídica estruturada pronta para triagem rápida.`;

  const decisionAngle =
    input.goal === 'tema'
      ? 'Usa este texto apenas para confirmar se a questão central tem base doutrinal ou jurisprudencial suficiente para um tema.'
      : input.goal === 'leitura'
        ? 'Não precisas de ler tudo de seguida: decide agora se vale uma leitura dirigida de 20 minutos ou se fica apenas como referência.'
        : 'Este documento serve para destravar a tua próxima decisão prática sem teres de o estudar de ponta a ponta hoje.';

  const keyPoints: string[] = [];
  if (headings.length > 0) {
    keyPoints.push(`Secções detetadas: ${headings.join(' · ')}.`);
  }
  if (sentences[0]) {
    keyPoints.push(`Ideia inicial: ${sentences[0].slice(0, 170)}`);
  }
  if (sentences[2]) {
    keyPoints.push(`Ponto complementar: ${sentences[2].slice(0, 170)}`);
  }
  while (keyPoints.length < 3) {
    keyPoints.push(
      keyPoints.length === 1
        ? `Extensão aproximada de ${wordCount} palavras (ideal para extrair 1 argumento ou referência).`
        : 'Seleciona apenas 1 citação ou parágrafo útil antes de passar à redação.',
    );
  }

  return {
    source: 'fallback',
    shortSummary: shortSummary.slice(0, 480),
    decisionAngle,
    keyPoints: keyPoints.slice(0, 3),
    suggestedNextStep: `Extrair 2 ideias-chave de "${baseName || input.fileName}" (15m)`,
    suggestedTopicTitle:
      headings[0] && headings[0].length >= 6
        ? headings[0].slice(0, 140)
        : `Análise crítica sobre ${baseName || 'documento jurídico'}`,
  };
}

export function fallbackDecideOption(input: DecideOptionRequest): DecideOptionResponse {
  const hasDisagreement = Boolean(input.disagreementReason && input.disagreementReason.trim().length > 0);
  const pool =
    input.previousOptionId && input.options.length > 1
      ? input.options.filter((o) => o.id !== input.previousOptionId)
      : input.options;

  if (!hasDisagreement) {
    const scored = [...pool].sort((a, b) => {
      const scoreOpt = (label: string) => {
        const lower = label.toLowerCase();
        let score = 0;
        if (lower.includes('esquema') || lower.includes('sumário') || lower.includes('rápid') || lower.includes('5 min')) score += 15;
        if (lower.includes('água') || lower.includes('pausa') || lower.includes('chá')) score += 10;
        return score;
      };
      return scoreOpt(b.label) - scoreOpt(a.label);
    });
    const chosen = scored[0] ?? pool[Math.floor(Math.random() * pool.length)];

    return {
      source: 'fallback',
      chosenOptionId: chosen.id,
      reason: `"${chosen.label}" reduz o atrito inicial e dá-te um ponto de partida concreto sem exigir compromisso pesado.`,
      conclusion: 'Avança com esta escolha durante alguns minutos — se sentires resistência genuína, diz-me o motivo abaixo para ajustarmos.',
    };
  }

  const reasonText = input.disagreementReason!.trim();
  const reasonLower = reasonText.toLowerCase();

  if (reasonLower.includes('nenhum') || reasonLower.includes('cansad') || reasonLower.includes('exausta') || reasonLower.includes('parar')) {
    const gentleOption = pool.find((o) => {
      const l = o.label.toLowerCase();
      return l.includes('pausa') || l.includes('água') || l.includes('chá') || l.includes('volta') || l.includes('5');
    });

    if (gentleOption) {
      return {
        source: 'fallback',
        chosenOptionId: gentleOption.id,
        reason: `Percebo que estás com pouca margem de esforço agora ("${reasonText}"). Entre as restantes, "${gentleOption.label}" pede o mínimo de desgaste.`,
        conclusion: `Conclusão: faz apenas "${gentleOption.label}" primeiro para recuperar fôlego antes de decidir mais nada.`,
      };
    }

    return {
      source: 'fallback',
      chosenOptionId: null,
      reason: `O que partilhaste ("${reasonText}") mostra que forçar uma destas opções agora só vai aumentar a resistência.`,
      conclusion: 'Conclusão: faz uma pausa breve de 5 minutos sem ecrã e volta só quando escolheres uma micro-ação leve.',
    };
  }

  const pickedAlternative =
    pool.find((o) => {
      const l = o.label.toLowerCase();
      if (reasonLower.includes('long') || reasonLower.includes('difícil') || reasonLower.includes('pesad')) {
        return l.includes('esquema') || l.includes('sumário') || l.includes('rápid') || l.includes('curt') || l.includes('10');
      }
      if (reasonLower.includes('prátic') || reasonLower.includes('jurisprud')) {
        return l.includes('dgsi') || l.includes('acórd') || l.includes('sumário');
      }
      return false;
    }) ?? pool[0];

  if (!pickedAlternative) {
    return {
      source: 'fallback',
      chosenOptionId: null,
      reason: `Compreendo o teu motivo ("${reasonText}") e já não restam alternativas diferentes na lista.`,
      conclusion: 'Conclusão: adiciona uma opção mais leve que respeite o que precisas agora ou encerra por hoje com tranquilidade.',
    };
  }

  return {
    source: 'fallback',
    chosenOptionId: pickedAlternative.id,
    reason: `Faz todo o sentido o que disseste ("${reasonText}"). "${pickedAlternative.label}" evita esse bloqueio e mantém o foco acessível.`,
    conclusion: `Conclusão: troca para "${pickedAlternative.label}" e experimenta apenas os primeiros minutos.`,
  };
}

export function fallbackReviewSteps(input: ReviewStepsRequest): ReviewStepsResponse {
  let sharpenedCount = 0;
  let splitOrCappedCount = 0;

  const sharpenVerb = (raw: string, idx: number): string => {
    const trimmed = raw.trim();
    const lower = trimmed.toLowerCase();

    if (idx === 0 && input.steps[0].minutes > 3) {
      return `Arranque rápido (2m): abrir o material e começar por ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
    }
    if (lower.startsWith('ver ') || lower.startsWith('analisar ')) {
      sharpenedCount += 1;
      return `Identificar 2–3 pontos objetivos ao ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
    }
    if (lower.startsWith('pesquisar ') || lower.startsWith('procurar ')) {
      sharpenedCount += 1;
      return `Triar até 3 resultados prioritários: ${trimmed}`;
    }
    if (lower.startsWith('ler ') && !lower.includes('sumário') && !lower.includes('diagonal')) {
      sharpenedCount += 1;
      return `Ler em diagonal as conclusões de: ${trimmed.slice(4)}`;
    }
    if (lower.startsWith('fazer ') || lower.startsWith('tratar ')) {
      sharpenedCount += 1;
      return `Concretizar apenas o primeiro bloco de: ${trimmed.slice(trimmed.indexOf(' ') + 1)}`;
    }
    if (trimmed.length < 18) {
      sharpenedCount += 1;
      return `${trimmed} (definir resultado concreto em 2–3 linhas)`;
    }
    return trimmed;
  };

  const reviewed = input.steps.map((s, idx) => {
    let title = sharpenVerb(s.title, idx);
    let minutes = s.minutes;

    if (idx === 0) {
      if (minutes > 3) {
        splitOrCappedCount += 1;
        minutes = 2;
      } else {
        minutes = Math.max(2, minutes);
      }
    } else if (minutes > 15) {
      splitOrCappedCount += 1;
      minutes = 12;
      if (!title.includes('primeira metade')) {
        title = `${title} (apenas a primeira parte)`;
      }
    } else {
      minutes = Math.max(5, minutes);
    }

    return { title, minutes };
  });

  const totalMins = reviewed.reduce((acc, s) => acc + s.minutes, 0);
  const notes: string[] = [];
  if (input.steps[0] && input.steps[0].minutes > 3) {
    notes.push(`reduzi o Passo 1 para ${reviewed[0].minutes} min`);
  }
  if (sharpenedCount > 0) {
    notes.push(`afinei ${sharpenedCount} passo(s) para ações mais concretas`);
  }
  if (splitOrCappedCount > 0 && !(input.steps[0] && input.steps[0].minutes > 3)) {
    notes.push('limitei passos longos para evitar fadiga');
  }

  const reviewNote =
    notes.length > 0
      ? `Revisão concluída (${totalMins} min no total): ${notes.join(' e ')}.`
      : `Os teus ${reviewed.length} micro-passos estão bem delimitados (${totalMins} min no total) e prontos para avançar no Modo Agora.`;

  return {
    source: 'fallback',
    reviewNote,
    steps: reviewed,
  };
}
