import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Frown,
  Scale,
  Smile,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import type { TabId } from '../../types/veredito';
import { playGentleChime } from './CelebrationBurst';

interface TourModalProps {
  open: boolean;
  onFinish: () => void;
  onPreviewTab: (tab: TabId) => void;
  onCelebrate: (label: string) => void;
}

const TOTAL_STEPS = 6;

export function TourModal({ open, onFinish, onPreviewTab, onCelebrate }: TourModalProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');

  // Estados das mini-simulações interativas dentro do Tour
  const [demoStepDone, setDemoStepDone] = useState(false);
  const [demoDuelWinner, setDemoDuelWinner] = useState<'A' | 'B' | null>(null);
  const [demoBreakdownOpen, setDemoBreakdownOpen] = useState(false);
  const [demoCoinResult, setDemoCoinResult] = useState<string | null>(null);
  const [demoCoinSpinning, setDemoCoinSpinning] = useState(false);
  const [demoCoinStatus, setDemoCoinStatus] = useState<'relief' | 'disappointed' | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setDirection('next');
    setDemoStepDone(false);
    setDemoDuelWinner(null);
    setDemoBreakdownOpen(false);
    setDemoCoinResult(null);
    setDemoCoinStatus(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (step === 1) onPreviewTab('agora');
    else if (step === 2) onPreviewTab('temas');
    else if (step === 3) onPreviewTab('desbloquear');
    else if (step === 4) onPreviewTab('sortear');
    else onPreviewTab('agora');
  }, [open, step, onPreviewTab]);

  if (!open) return null;

  const goNext = () => {
    if (step + 1 >= TOTAL_STEPS) {
      playGentleChime();
      onCelebrate('Espaço limpo e pronto!');
      onPreviewTab('agora');
      onFinish();
      return;
    }
    setDirection('next');
    setStep((s) => s + 1);
  };

  const goPrev = () => {
    if (step <= 0) return;
    setDirection('prev');
    setStep((s) => s - 1);
  };

  const handleSkip = () => {
    onPreviewTab('agora');
    onFinish();
  };

  const handleDemoCoinToss = () => {
    setDemoCoinSpinning(true);
    setDemoCoinStatus(null);
    window.setTimeout(() => {
      setDemoCoinResult('Começar por 2 sumários na DGSI');
      setDemoCoinSpinning(false);
    }, 420);
  };

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100);
  const animClass = direction === 'next' ? 'animate-slide-next' : 'animate-slide-prev';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-heading"
    >
      <div className="editorial-card animate-spring-pop relative w-full max-w-lg overflow-hidden rounded-3xl p-6 sm:p-8">
        {/* Barra de progresso superior fluida */}
        <div className="mb-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-medium tracking-wide uppercase">
              Tour Veredito · Passo {step + 1} de {TOTAL_STEPS}
            </span>
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <span>Saltar tour</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${progressPct}%`,
                backgroundColor: 'var(--accent-secondary)',
              }}
            />
          </div>
        </div>

        {/* Conteúdo animado por passo */}
        <div key={step} className={`${animClass} space-y-5`}>
          {step === 0 && (
            <>
              <div className="space-y-2 text-center">
                <div
                  className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: 'var(--accent-secondary-soft)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  <Sparkles className="h-6 w-6" />
                </div>
                <h2 id="tour-heading" className="font-editorial text-2xl font-medium sm:text-3xl">
                  Bem-vinda ao Veredito
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Um espaço calmo criado para o teu <strong>Mestrado em Direito</strong>. Aqui nunca vês listas esmagadoras nem gráficos de culpa — apenas <strong>uma decisão de cada vez</strong>.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { icon: Compass, name: 'Agora', desc: '1 tarefa e temporizador' },
                  { icon: Scale, name: 'Temas', desc: 'Duelo & Matriz jurídica' },
                  { icon: Sparkles, name: 'Desbloquear', desc: 'Passos de 2 minutos' },
                  { icon: Coins, name: 'Sortear', desc: 'Teste do alívio' },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.name}
                      style={{ animationDelay: `${idx * 65}ms` }}
                      className="animate-step-cascade rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                    >
                      <Icon className="h-4 w-4 text-[var(--accent-primary)]" />
                      <p className="mt-1.5 text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
                  <Compass className="h-3.5 w-3.5" />
                  1. Separador Agora
                </span>
                <h2 id="tour-heading" className="font-editorial text-2xl font-medium">
                  Foco em túnel, sem distrações
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Mostra apenas a tarefa atual com temporizador suave (10m, 25m, 45m). Se travar, clica em <strong>Estou bloqueada</strong> para a partir em micro-passos ou em <strong>Escolher por mim</strong> conforme a tua energia.
                </p>
              </div>

              {/* Mini-demo interativa */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>{demoStepDone ? 'Passo 1 concluído!' : 'Passo 1 de 3 · ~2 min'}</span>
                  <span>Experimenta clicar</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: demoStepDone ? '66%' : '20%',
                      backgroundColor: 'var(--accent-secondary)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium">
                    {demoStepDone
                      ? 'Ótimo! Avançaste logo para o Passo 2 sem atrito.'
                      : 'Abrir o documento e escrever só o título provisório'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (!demoStepDone) playGentleChime();
                      setDemoStepDone((v) => !v);
                    }}
                    className="btn-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: demoStepDone
                        ? 'var(--accent-secondary)'
                        : 'var(--bg-card)',
                      color: demoStepDone ? '#FFFFFF' : 'var(--text-main)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {demoStepDone ? 'Feito' : 'Passo feito'}
                  </button>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
                  <Scale className="h-3.5 w-3.5" />
                  2. Separador Temas
                </span>
                <h2 id="tour-heading" className="font-editorial text-2xl font-medium">
                  Tribunal de Temas de Mestrado
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Pede <strong>4 propostas com IA</strong> para a tua área jurídica e decide em calma por <strong>Duelo 1-contra-1</strong> (com pergunta de desempate) ou pela <strong>Matriz Jurídica Rápida</strong>.
                </p>
              </div>

              {/* Mini-demo Duelo */}
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'A' as const, title: 'Decisão administrativa automatizada no CPA' },
                  { id: 'B' as const, title: 'Contratação pública ecológica no CCP' },
                ].map((opt) => {
                  const chosen = demoDuelWinner === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playGentleChime();
                        setDemoDuelWinner(opt.id);
                      }}
                      className="card-interactive rounded-2xl border p-3.5 text-left cursor-pointer"
                      style={{
                        borderColor: chosen ? 'var(--accent-secondary)' : 'var(--border-subtle)',
                        backgroundColor: chosen
                          ? 'var(--accent-secondary-soft)'
                          : 'var(--bg-page)',
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>Opção {opt.id}</span>
                        {chosen ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                        ) : (
                          <Swords className="h-3 w-3" />
                        )}
                      </div>
                      <p className="font-editorial mt-1.5 text-sm font-medium leading-snug">
                        {opt.title}
                      </p>
                    </button>
                  );
                })}
              </div>
              {demoDuelWinner && (
                <p className="animate-gentle text-center text-xs font-medium text-[var(--accent-secondary)]">
                  Opção {demoDuelWinner} escolhida! No duelo real o vencedor avança até restar 1 tema.
                </p>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  3. Separador Desbloquear
                </span>
                <h2 id="tour-heading" className="font-editorial text-2xl font-medium">
                  Quebrar tarefas e ler documentos
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Usa os atalhos jurídicos para dividir qualquer trabalho num Passo 1 de 2 minutos, ou envia um PDF/Word para o converter em <code>.md</code> e receber um resumo breve focado na decisão.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-muted)]">Exemplo interativo:</span>
                  <button
                    type="button"
                    onClick={() => {
                      playGentleChime();
                      setDemoBreakdownOpen(true);
                    }}
                    className="btn-tactile rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1 text-xs font-medium hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    Estruturar índice do trabalho
                  </button>
                </div>

                {demoBreakdownOpen ? (
                  <ul className="space-y-1.5">
                    {[
                      { n: 1, text: 'Escrever a pergunta central no topo da página', min: '2m' },
                      { n: 2, text: 'Definir 3 blocos: Enquadramento, Análise, Conclusão', min: '7m' },
                      { n: 3, text: 'Desdobrar apenas o capítulo 1 em 2 subpontos', min: '10m' },
                    ].map((s, idx) => (
                      <li
                        key={s.n}
                        style={{ animationDelay: `${idx * 90}ms` }}
                        className="animate-step-cascade flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3 py-2 text-xs border border-[var(--border-subtle)]"
                      >
                        <span>
                          <strong className="mr-1.5 text-[var(--accent-secondary)]">{s.n}.</strong>
                          {s.text}
                        </span>
                        <span className="text-[var(--text-muted)]">{s.min}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-center text-xs text-[var(--text-muted)] py-2">
                    Clica no atalho acima para ver os micro-passos a surgir.
                  </p>
                )}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
                  <Coins className="h-3.5 w-3.5" />
                  4. Separador Sortear
                </span>
                <h2 id="tour-heading" className="font-editorial text-2xl font-medium">
                  Moeda ao ar com Teste do Alívio
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Para decisões pequenas do dia a dia, a moeda decide por ti. Se sentires alívio, avanças; se sentires desilusão, a opção sai e o sorteio repete com as restantes.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 text-center space-y-3">
                {!demoCoinResult ? (
                  <button
                    type="button"
                    disabled={demoCoinSpinning}
                    onClick={handleDemoCoinToss}
                    className="btn-tactile inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-text)',
                    }}
                  >
                    <Coins className={`h-4 w-4 ${demoCoinSpinning ? 'animate-coin-flip' : ''}`} />
                    {demoCoinSpinning ? 'A lançar a moeda…' : 'Experimentar sorteio'}
                  </button>
                ) : (
                  <div className="animate-spring-pop space-y-2.5">
                    <p className="font-editorial text-base font-medium">{demoCoinResult}</p>
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playGentleChime();
                          setDemoCoinStatus('relief');
                        }}
                        className="btn-tactile inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-secondary)',
                          color: '#FFFFFF',
                        }}
                      >
                        <Smile className="h-3.5 w-3.5" />
                        Sinto alívio
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoCoinStatus('disappointed')}
                        className="btn-tactile inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-xs font-medium cursor-pointer"
                      >
                        <Frown className="h-3.5 w-3.5" />
                        Senti desilusão
                      </button>
                    </div>
                    {demoCoinStatus === 'relief' && (
                      <p className="text-xs text-[var(--accent-secondary)]">
                        Perfeito — o teu instinto já validou a escolha.
                      </p>
                    )}
                    {demoCoinStatus === 'disappointed' && (
                      <p className="text-xs text-[var(--text-muted)]">
                        Ótimo sinal: na app essa opção é removida na hora!
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {step === 5 && (
            <div className="space-y-4 text-center py-2">
              <div
                className="animate-soft-pulse mx-auto flex h-14 w-14 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--accent-secondary-soft)',
                  color: 'var(--accent-secondary)',
                }}
              >
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 id="tour-heading" className="font-editorial text-2xl font-medium sm:text-3xl">
                Tudo pronto para começar
              </h2>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
                Depois deste tour, o Veredito começa <strong>limpo e sem dados de exemplo</strong>, para que possas colocar apenas o que importa hoje.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Podes rever este tour a qualquer momento no botão <strong>Ver tour</strong> no topo ou nas <strong>Definições</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Rodapé de navegação do Tour */}
        <div className="mt-7 flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={goPrev}
            disabled={step === 0}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] disabled:opacity-35 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Anterior
          </button>

          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setDirection(i >= step ? 'next' : 'prev');
                  setStep(i);
                }}
                className="h-2 rounded-full transition-all duration-300 cursor-pointer"
                style={{
                  width: i === step ? '18px' : '7px',
                  backgroundColor:
                    i === step ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor:
                step === TOTAL_STEPS - 1 ? 'var(--accent-secondary)' : 'var(--accent-primary)',
              color: step === TOTAL_STEPS - 1 ? '#FFFFFF' : 'var(--accent-primary-text)',
            }}
          >
            <span>{step === TOTAL_STEPS - 1 ? 'Começar agora' : 'Seguinte'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
