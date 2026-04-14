import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  BarChart3,
  Briefcase,
  Building2,
  Camera,
  CheckSquare,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  FileSpreadsheet,
  HardHat,
  Home,
  ImagePlus,
  KeyRound,
  LogIn,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserCog,
  Wrench,
  TriangleAlert,
  CalendarDays,
} from "lucide-react";

type StatusEtapa = "Inicial" | "Em andamento" | "Concluído" | "Paralisado";
type AbaSistema =
  | "dashboard"
  | "obras"
  | "empresa"
  | "etapas"
  | "diario"
  | "fotos"
  | "recursos"
  | "configuracoes";

type Etapa = {
  id: number;
  nome: string;
  descricao: string;
  progresso: number;
  status: StatusEtapa;
  inicio: string;
  fim: string;
  responsavel: string;
  observacao: string;
};

type FormularioRelatorio = {
  empresa: string;
  obra: string;
  cliente: string;
  contrato: string;
  local: string;
  responsavel: string;
  telefone: string;
  email: string;
  data: string;
  clima: string;
  equipe: string;
  observacoes: string;
  assinatura: string;
  assinaturaDataUrl: string;
  logoDataUrl: string;
};

type EntradaDiario = {
  id: number;
  data: string;
  servico: string;
  etapa: string;
  local: string;
  equipe: string;
  inicio: string;
  fim: string;
  ocorrencias: string;
  status: string;
  fotoIds: number[];
};

type FotoObra = {
  id: number;
  nome: string;
  legenda: string;
  url: string;
};

type Recurso = {
  id: number;
  categoria: "Material" | "Equipamento" | "Equipe";
  nome: string;
  unidade: string;
  quantidade: number;
  observacao: string;
};

type ObraRecord = {
  id: number;
  nome: string;
  cliente: string;
  contrato: string;
  local: string;
  formulario: FormularioRelatorio;
  etapas: Etapa[];
  diario: EntradaDiario[];
  fotos: FotoObra[];
  recursos: Recurso[];
};

type UsuarioSistema = {
  nome: string;
  email: string;
};

type PersistedData = {
  usuario: UsuarioSistema | null;
  obraAtivaId: number;
  obras: ObraRecord[];
};

const STORAGE_KEY = "sistema-completo-diario-obra-v6";

const ETAPAS_INICIAIS: Etapa[] = [
  {
    id: 1,
    nome: "Serviços preliminares",
    descricao: "Limpeza e organização inicial do canteiro.",
    progresso: 100,
    status: "Concluído",
    inicio: "2026-04-01",
    fim: "2026-04-03",
    responsavel: "Mestre de obras",
    observacao: "Finalizada sem pendências.",
  },
  {
    id: 2,
    nome: "Fundação",
    descricao: "Escavações, armação e concretagem.",
    progresso: 85,
    status: "Em andamento",
    inicio: "2026-04-04",
    fim: "2026-04-10",
    responsavel: "Eng. de campo",
    observacao: "Restam ajustes em blocos isolados.",
  },
];

const FORMULARIO_INICIAL: FormularioRelatorio = {
  empresa: "Sua Empresa Engenharia",
  obra: "Residencial Florestan",
  cliente: "Cliente Exemplo",
  contrato: "CTR-2026-014",
  local: "Belém - PA",
  responsavel: "Eng. Civil Responsável",
  telefone: "(91) 99999-9999",
  email: "contato@empresa.com",
  data: "2026-04-14",
  clima: "Parcialmente nublado",
  equipe: "18 colaboradores",
  observacoes: "Obra em andamento dentro do cronograma previsto.",
  assinatura: "Eng. Civil Responsável",
  assinaturaDataUrl: "",
  logoDataUrl: "",
};

const DIARIO_INICIAL: EntradaDiario[] = [
  {
    id: 1,
    data: "2026-04-12",
    servico: "Concretagem da fundação",
    etapa: "Fundação",
    local: "Bloco A",
    equipe: "8 operários",
    inicio: "08:00",
    fim: "16:30",
    ocorrencias: "Sem intercorrências relevantes.",
    status: "Concluído",
    fotoIds: [],
  },
];

const RECURSOS_INICIAIS: Recurso[] = [
  {
    id: 1,
    categoria: "Material",
    nome: "Cimento CP II",
    unidade: "sacos",
    quantidade: 80,
    observacao: "Estoque no almoxarifado",
  },
  {
    id: 2,
    categoria: "Equipamento",
    nome: "Betoneira",
    unidade: "un",
    quantidade: 1,
    observacao: "Operando normalmente",
  },
];

const NOVA_ENTRADA_INICIAL: EntradaDiario = {
  id: 0,
  data: "",
  servico: "",
  etapa: "",
  local: "",
  equipe: "",
  inicio: "",
  fim: "",
  ocorrencias: "",
  status: "Inicial",
  fotoIds: [],
};

const NOVO_RECURSO_INICIAL: Recurso = {
  id: 0,
  categoria: "Material",
  nome: "",
  unidade: "un",
  quantidade: 0,
  observacao: "",
};

const USUARIO_PADRAO: UsuarioSistema = {
  nome: "Administrador da Obra",
  email: "admin@obra.com",
};

function SectionCard(props: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border border-slate-200 bg-white shadow-sm ${props.className ?? ""}`}>
      {props.children}
    </div>
  );
}

function InputBase(props: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const { label, className = "", ...rest } = props;
  return (
    <label className="grid gap-2">
      {label ? <span className="text-sm font-medium text-slate-600">{label}</span> : null}
      <input
        {...rest}
        className={`w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${className}`}
      />
    </label>
  );
}

function TextareaBase(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const { label, className = "", ...rest } = props;
  return (
    <label className="grid gap-2">
      {label ? <span className="text-sm font-medium text-slate-600">{label}</span> : null}
      <textarea
        {...rest}
        className={`min-h-[110px] w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${className}`}
      />
    </label>
  );
}

function SelectBase(props: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const { label, className = "", children, ...rest } = props;
  return (
    <label className="grid gap-2">
      {label ? <span className="text-sm font-medium text-slate-600">{label}</span> : null}
      <select
        {...rest}
        className={`w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100 ${className}`}
      >
        {children}
      </select>
    </label>
  );
}

function ButtonBase(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "ghost" }) {
  const { variant = "primary", className = "", children, ...rest } = props;
  const styles =
    variant === "outline"
      ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
      : variant === "ghost"
        ? "bg-transparent text-slate-700 hover:bg-slate-100"
        : "bg-blue-800 text-white hover:bg-blue-900";

  return (
    <button {...rest} className={`rounded-2xl px-5 py-3 font-semibold transition ${styles} ${className}`}>
      {children}
    </button>
  );
}

function ProgressBar({ value }: { value: number }) {
  const safeValue = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
      <div className="h-full rounded-full bg-blue-800" style={{ width: `${safeValue}%` }} />
    </div>
  );
}

function StatusBadge({ value }: { value: string }) {
  const map: Record<string, string> = {
    Concluído: "bg-emerald-100 text-emerald-700",
    "Em andamento": "bg-amber-100 text-amber-700",
    Inicial: "bg-slate-100 text-slate-700",
    Paralisado: "bg-rose-100 text-rose-700",
    "No prazo": "bg-emerald-100 text-emerald-700",
    Atenção: "bg-amber-100 text-amber-700",
    Atrasado: "bg-rose-100 text-rose-700",
  };
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${map[value] ?? "bg-slate-100 text-slate-700"}`}>{value}</span>;
}

function formatDateBr(value: string): string {
  if (!value) return "-";
  const [y, m, d] = value.split("-");
  if (!y || !m || !d) return value;
  return `${d}/${m}/${y}`;
}

function calcularHoras(inicio: string, fim: string): number {
  if (!inicio || !fim || !inicio.includes(":") || !fim.includes(":")) return 0;
  const [h1, m1] = inicio.split(":").map(Number);
  const [h2, m2] = fim.split(":").map(Number);
  if ([h1, m1, h2, m2].some((n) => Number.isNaN(n))) return 0;
  const minutosInicio = h1 * 60 + m1;
  const minutosFim = h2 * 60 + m2;
  const diferenca = minutosFim - minutosInicio;
  return diferenca > 0 ? diferenca / 60 : 0;
}

function csvEscape(value: string): string {
  const text = String(value ?? "");
  if (text.includes(",") || text.includes("\n") || text.includes('"')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function baixarArquivo(blob: Blob, nomeArquivo: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    if (document.body.contains(link)) document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }, 200);
}

function makeDefaultObra(id: number, nome?: string): ObraRecord {
  const formulario = { ...FORMULARIO_INICIAL, obra: nome || FORMULARIO_INICIAL.obra };
  return {
    id,
    nome: formulario.obra,
    cliente: formulario.cliente,
    contrato: formulario.contrato,
    local: formulario.local,
    formulario,
    etapas: ETAPAS_INICIAIS,
    diario: DIARIO_INICIAL,
    fotos: [],
    recursos: RECURSOS_INICIAIS,
  };
}

function getInitialData(): PersistedData {
  if (typeof window === "undefined") {
    return { usuario: USUARIO_PADRAO, obraAtivaId: 1, obras: [makeDefaultObra(1)] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { usuario: USUARIO_PADRAO, obraAtivaId: 1, obras: [makeDefaultObra(1)] };
    const parsed = JSON.parse(raw) as PersistedData;
    if (!parsed.obras?.length) return { usuario: USUARIO_PADRAO, obraAtivaId: 1, obras: [makeDefaultObra(1)] };
    return {
      usuario: parsed.usuario ?? USUARIO_PADRAO,
      obraAtivaId: parsed.obraAtivaId ?? parsed.obras[0].id,
      obras: parsed.obras.map((obra) => ({
        ...obra,
        recursos: obra.recursos ?? RECURSOS_INICIAIS,
        diario: (obra.diario ?? []).map((item) => ({ ...item, fotoIds: item.fotoIds ?? [] })),
      })),
    };
  } catch {
    return { usuario: USUARIO_PADRAO, obraAtivaId: 1, obras: [makeDefaultObra(1)] };
  }
}

function getStatusPrazo(etapa: Etapa): "No prazo" | "Atenção" | "Atrasado" {
  if (!etapa.fim) return "Atenção";
  if (etapa.status === "Concluído") return "No prazo";
  const hoje = new Date("2026-04-14T12:00:00");
  const fim = new Date(`${etapa.fim}T23:59:59`);
  if (hoje > fim && etapa.progresso < 100) return "Atrasado";
  if (etapa.progresso >= 80) return "No prazo";
  return "Atenção";
}

export default function SiteRelatorioObra(): JSX.Element {
  const initial = useMemo(() => getInitialData(), []);
  const [mensagem, setMensagem] = useState<string>("");
  const [abaAtiva, setAbaAtiva] = useState<AbaSistema>("dashboard");
  const [usuario, setUsuario] = useState<UsuarioSistema | null>(initial.usuario);
  const [loginEmail, setLoginEmail] = useState(initial.usuario?.email ?? "");
  const [loginSenha, setLoginSenha] = useState("123456");
  const [obras, setObras] = useState<ObraRecord[]>(initial.obras);
  const [obraAtivaId, setObraAtivaId] = useState<number>(initial.obraAtivaId);
  const [novaObraNome, setNovaObraNome] = useState("");
  const [novaEntrada, setNovaEntrada] = useState<EntradaDiario>(NOVA_ENTRADA_INICIAL);
  const [novoRecurso, setNovoRecurso] = useState<Recurso>(NOVO_RECURSO_INICIAL);
  const [etapaExpandida, setEtapaExpandida] = useState<number | null>(initial.obras[0]?.etapas[0]?.id ?? null);
  const [buscaDiario, setBuscaDiario] = useState("");
  const [filtroEtapa, setFiltroEtapa] = useState("Todas");
  const [filtroStatus, setFiltroStatus] = useState("Todos");
  const [filtroDataInicio, setFiltroDataInicio] = useState("");
  const [filtroDataFim, setFiltroDataFim] = useState("");
  const [desenhandoAssinatura, setDesenhandoAssinatura] = useState(false);
  const [editandoDiarioId, setEditandoDiarioId] = useState<number | null>(null);
  const [editandoRecursoId, setEditandoRecursoId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const assinaturaCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const obraAtiva = useMemo(() => obras.find((obra) => obra.id === obraAtivaId) ?? obras[0], [obras, obraAtivaId]);
  const formulario = obraAtiva.formulario;
  const etapas = obraAtiva.etapas;
  const diario = obraAtiva.diario;
  const fotos = obraAtiva.fotos;
  const recursos = obraAtiva.recursos;
  const diarioEditando = diario.find((item) => item.id === editandoDiarioId) ?? null;
  const recursoEditando = recursos.find((item) => item.id === editandoRecursoId) ?? null;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload: PersistedData = { usuario, obraAtivaId, obras };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [usuario, obraAtivaId, obras]);

  useEffect(() => {
    const canvas = assinaturaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1e40af";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    if (formulario.assinaturaDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = formulario.assinaturaDataUrl;
    }
  }, [formulario.assinaturaDataUrl, obraAtivaId]);

  const updateObraAtiva = (updater: (obra: ObraRecord) => ObraRecord) => {
    setObras((prev) => prev.map((obra) => (obra.id === obraAtivaId ? updater(obra) : obra)));
  };

  const progressoGeral = useMemo(() => {
    if (etapas.length === 0) return 0;
    return Math.round(etapas.reduce((acc, etapa) => acc + etapa.progresso, 0) / etapas.length);
  }, [etapas]);

  const horasTotaisDiario = useMemo(() => diario.reduce((acc, item) => acc + calcularHoras(item.inicio, item.fim), 0), [diario]);
  const etapasAtrasadas = useMemo(() => etapas.filter((etapa) => getStatusPrazo(etapa) === "Atrasado").length, [etapas]);
  const etapasAtencao = useMemo(() => etapas.filter((etapa) => getStatusPrazo(etapa) === "Atenção").length, [etapas]);
  const hojeTexto = useMemo(() => new Date().toLocaleDateString("pt-BR"), []);
  const etapasConcluidas = useMemo(() => etapas.filter((etapa) => etapa.status === "Concluído").length, [etapas]);
  const etapasEmAndamento = useMemo(() => etapas.filter((etapa) => etapa.status === "Em andamento").length, [etapas]);
  const cronogramaOrdenado = useMemo(() => [...etapas].sort((a, b) => (a.inicio || "").localeCompare(b.inicio || "")), [etapas]);

  const diarioFiltrado = useMemo(() => {
    return diario.filter((item) => {
      const buscaOk = !buscaDiario || [item.servico, item.etapa, item.local, item.equipe, item.ocorrencias].join(" ").toLowerCase().includes(buscaDiario.toLowerCase());
      const etapaOk = filtroEtapa === "Todas" || item.etapa === filtroEtapa;
      const statusOk = filtroStatus === "Todos" || item.status === filtroStatus;
      const dataInicioOk = !filtroDataInicio || item.data >= filtroDataInicio;
      const dataFimOk = !filtroDataFim || item.data <= filtroDataFim;
      return buscaOk && etapaOk && statusOk && dataInicioOk && dataFimOk;
    });
  }, [diario, buscaDiario, filtroEtapa, filtroStatus, filtroDataInicio, filtroDataFim]);

  const atualizarFormulario = <K extends keyof FormularioRelatorio>(campo: K, valor: FormularioRelatorio[K]) => {
    updateObraAtiva((obra) => ({
      ...obra,
      nome: campo === "obra" ? String(valor) : obra.nome,
      cliente: campo === "cliente" ? String(valor) : obra.cliente,
      contrato: campo === "contrato" ? String(valor) : obra.contrato,
      local: campo === "local" ? String(valor) : obra.local,
      formulario: { ...obra.formulario, [campo]: valor },
    }));
  };

  const atualizarEtapa = <K extends keyof Etapa>(id: number, campo: K, valor: Etapa[K] | string) => {
    updateObraAtiva((obra) => ({
      ...obra,
      etapas: obra.etapas.map((etapa) => {
        if (etapa.id !== id) return etapa;
        if (campo === "progresso") {
          const numero = Number(valor);
          return { ...etapa, progresso: Number.isFinite(numero) ? Math.max(0, Math.min(100, numero)) : 0 };
        }
        return { ...etapa, [campo]: valor } as Etapa;
      }),
    }));
  };

  const adicionarEtapa = () => {
    const novoId = Date.now();
    updateObraAtiva((obra) => ({
      ...obra,
      etapas: [...obra.etapas, { id: novoId, nome: "Nova etapa", descricao: "", progresso: 0, status: "Inicial", inicio: "", fim: "", responsavel: "", observacao: "" }],
    }));
    setEtapaExpandida(novoId);
    setMensagem("Nova etapa criada.");
  };

  const removerEtapa = (id: number) => {
    updateObraAtiva((obra) => ({ ...obra, etapas: obra.etapas.filter((item) => item.id !== id) }));
    setMensagem("Etapa removida.");
  };

  const atualizarNovaEntrada = <K extends keyof EntradaDiario>(campo: K, valor: EntradaDiario[K]) => {
    setNovaEntrada((prev) => ({ ...prev, [campo]: valor }));
  };

  const alternarFotoNoDiario = (fotoId: number, alvo: "novo" | "edicao") => {
    if (alvo === "novo") {
      setNovaEntrada((prev) => ({
        ...prev,
        fotoIds: prev.fotoIds.includes(fotoId) ? prev.fotoIds.filter((id) => id !== fotoId) : [...prev.fotoIds, fotoId],
      }));
      return;
    }
    if (!diarioEditando) return;
    updateObraAtiva((obra) => ({
      ...obra,
      diario: obra.diario.map((item) => item.id === diarioEditando.id ? { ...item, fotoIds: item.fotoIds.includes(fotoId) ? item.fotoIds.filter((id) => id !== fotoId) : [...item.fotoIds, fotoId] } : item),
    }));
  };

  const adicionarEntradaDiario = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!novaEntrada.data || !novaEntrada.servico || !novaEntrada.etapa || !novaEntrada.local) {
      setMensagem("Preencha data, serviço, etapa e local do diário de obra.");
      return;
    }
    updateObraAtiva((obra) => ({ ...obra, diario: [{ ...novaEntrada, id: Date.now() }, ...obra.diario] }));
    setNovaEntrada(NOVA_ENTRADA_INICIAL);
    setMensagem("Lançamento adicionado à planilha do diário de obras.");
  };

  const atualizarDiarioEditando = <K extends keyof EntradaDiario>(campo: K, valor: EntradaDiario[K]) => {
    if (!diarioEditando) return;
    updateObraAtiva((obra) => ({
      ...obra,
      diario: obra.diario.map((item) => (item.id === diarioEditando.id ? { ...item, [campo]: valor } : item)),
    }));
  };

  const removerEntradaDiario = (id: number) => {
    updateObraAtiva((obra) => ({ ...obra, diario: obra.diario.filter((item) => item.id !== id) }));
    if (editandoDiarioId === id) setEditandoDiarioId(null);
    setMensagem("Linha removida da planilha do diário.");
  };

  const atualizarNovoRecurso = <K extends keyof Recurso>(campo: K, valor: Recurso[K]) => {
    setNovoRecurso((prev) => ({ ...prev, [campo]: valor }));
  };

  const adicionarRecurso = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!novoRecurso.nome.trim()) {
      setMensagem("Informe o nome do recurso.");
      return;
    }
    updateObraAtiva((obra) => ({ ...obra, recursos: [{ ...novoRecurso, id: Date.now() }, ...obra.recursos] }));
    setNovoRecurso(NOVO_RECURSO_INICIAL);
    setMensagem("Recurso cadastrado.");
  };

  const atualizarRecursoEditando = <K extends keyof Recurso>(campo: K, valor: Recurso[K]) => {
    if (!recursoEditando) return;
    updateObraAtiva((obra) => ({
      ...obra,
      recursos: obra.recursos.map((item) => (item.id === recursoEditando.id ? { ...item, [campo]: valor } : item)),
    }));
  };

  const removerRecurso = (id: number) => {
    updateObraAtiva((obra) => ({ ...obra, recursos: obra.recursos.filter((item) => item.id !== id) }));
    if (editandoRecursoId === id) setEditandoRecursoId(null);
    setMensagem("Recurso removido.");
  };

  const uploadFotos = (event: ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(event.target.files ?? []);
    if (arquivos.length === 0) return;
    const novasFotos = arquivos.map((arquivo) => ({ id: Date.now() + Math.random(), nome: arquivo.name, legenda: "", url: URL.createObjectURL(arquivo) }));
    updateObraAtiva((obra) => ({ ...obra, fotos: [...novasFotos, ...obra.fotos] }));
    setMensagem("Fotos adicionadas com sucesso.");
    event.target.value = "";
  };

  const uploadLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;
    const reader = new FileReader();
    reader.onload = () => {
      atualizarFormulario("logoDataUrl", String(reader.result || ""));
      setMensagem("Logo da empresa atualizada.");
    };
    reader.readAsDataURL(arquivo);
    event.target.value = "";
  };

  const atualizarLegendaFoto = (id: number, legenda: string) => {
    updateObraAtiva((obra) => ({ ...obra, fotos: obra.fotos.map((foto) => (foto.id === id ? { ...foto, legenda } : foto)) }));
  };

  const removerFoto = (id: number) => {
    updateObraAtiva((obra) => ({
      ...obra,
      fotos: obra.fotos.filter((foto) => foto.id !== id),
      diario: obra.diario.map((item) => ({ ...item, fotoIds: item.fotoIds.filter((fotoId) => fotoId !== id) })),
    }));
    setMensagem("Foto removida.");
  };

  const salvarRelatorio = (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    setMensagem("Sistema salvo localmente no navegador.");
  };

  const limparSistema = () => {
    if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
    setUsuario(USUARIO_PADRAO);
    setObras([makeDefaultObra(1)]);
    setObraAtivaId(1);
    setMensagem("Sistema restaurado para o modelo inicial.");
  };

  const criarObra = () => {
    const nome = novaObraNome.trim();
    if (!nome) {
      setMensagem("Informe um nome para a nova obra.");
      return;
    }
    const id = Date.now();
    const novaObra = makeDefaultObra(id, nome);
    setObras((prev) => [...prev, novaObra]);
    setObraAtivaId(id);
    setNovaObraNome("");
    setAbaAtiva("empresa");
    setMensagem("Nova obra criada com sucesso.");
  };

  const removerObra = (id: number) => {
    if (obras.length <= 1) {
      setMensagem("Mantenha pelo menos uma obra cadastrada.");
      return;
    }
    const restantes = obras.filter((obra) => obra.id !== id);
    setObras(restantes);
    if (obraAtivaId === id) setObraAtivaId(restantes[0].id);
    setMensagem("Obra removida.");
  };

  const exportarPlanilhaCSV = () => {
    try {
      const cabecalho = ["Data", "Serviço", "Etapa", "Local", "Equipe", "Início", "Fim", "Horas", "Status", "Ocorrências", "Fotos"];
      const linhas = diarioFiltrado.map((item) => [formatDateBr(item.data), item.servico, item.etapa, item.local, item.equipe, item.inicio, item.fim, calcularHoras(item.inicio, item.fim).toFixed(1), item.status, item.ocorrencias, item.fotoIds.length]);
      const csv = [cabecalho, ...linhas].map((linha) => linha.map((coluna) => csvEscape(coluna)).join(",")).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      baixarArquivo(blob, `planilha-diario-${formulario.obra.toLowerCase().replace(/\s+/g, "-")}.csv`);
      setMensagem("Planilha do diário exportada em CSV.");
    } catch {
      setMensagem("Não foi possível exportar a planilha agora.");
    }
  };

  const iniciarDesenho = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const canvas = assinaturaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setDesenhandoAssinatura(true);
  };

  const moverDesenho = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!desenhandoAssinatura) return;
    const canvas = assinaturaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = "#1e40af";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke();
  };

  const terminarDesenho = () => {
    if (!desenhandoAssinatura) return;
    setDesenhandoAssinatura(false);
    const canvas = assinaturaCanvasRef.current;
    if (!canvas) return;
    atualizarFormulario("assinaturaDataUrl", canvas.toDataURL("image/png"));
  };

  const limparAssinatura = () => {
    const canvas = assinaturaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    atualizarFormulario("assinaturaDataUrl", "");
    setMensagem("Assinatura limpa.");
  };

  const fazerLogin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!loginEmail || !loginSenha) {
      setMensagem("Preencha e-mail e senha.");
      return;
    }
    setUsuario({ nome: loginEmail.split("@")[0] || "Usuário", email: loginEmail });
    setMensagem("Login realizado com sucesso.");
  };

  const sair = () => {
    setUsuario(null);
    setMensagem("Sessão encerrada.");
  };

  const gerarPDF = async () => {
    try {
      const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 14;
      let y = 16;

      pdf.setFillColor(30, 64, 175);
      pdf.roundedRect(margin, y, pageWidth - margin * 2, 24, 3, 3, "F");
      if (formulario.logoDataUrl) {
        try {
          pdf.addImage(formulario.logoDataUrl, "PNG", margin + 2, y + 2, 18, 18);
        } catch {
          // ignore invalid preview image
        }
      }
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(18);
      pdf.text(formulario.empresa || "Relatório de Obra", margin + 24, y + 9);
      pdf.setFontSize(10);
      pdf.text(`Obra: ${formulario.obra}`, margin + 24, y + 16);
      pdf.text(`Data do relatório: ${formatDateBr(formulario.data) || hojeTexto}`, pageWidth - 78, y + 16);
      pdf.setTextColor(20, 20, 20);
      y += 32;

      autoTable(pdf, {
        startY: y,
        theme: "grid",
        head: [["Campo", "Informação"]],
        body: [["Cliente", formulario.cliente], ["Contrato", formulario.contrato], ["Local", formulario.local], ["Responsável técnico", formulario.responsavel], ["Telefone", formulario.telefone], ["E-mail", formulario.email], ["Clima", formulario.clima], ["Equipe", formulario.equipe]],
        headStyles: { fillColor: [15, 23, 42] },
        styles: { fontSize: 9 },
      });

      y = ((pdf as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y) + 8;
      pdf.setFontSize(13);
      pdf.text("Planejado x executado", margin, y);

      autoTable(pdf, {
        startY: y + 3,
        theme: "striped",
        head: [["Etapa", "Início", "Fim", "% Exec.", "Status", "Prazo"]],
        body: etapas.map((etapa) => [etapa.nome, formatDateBr(etapa.inicio), formatDateBr(etapa.fim), `${etapa.progresso}%`, etapa.status, getStatusPrazo(etapa)]),
        headStyles: { fillColor: [30, 64, 175] },
        styles: { fontSize: 8, cellWidth: "wrap" },
        margin: { left: margin, right: margin },
      });

      y = ((pdf as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y) + 8;
      if (y > 220) {
        pdf.addPage();
        y = 20;
      }
      pdf.setFontSize(13);
      pdf.text("Planilha do diário de obras", margin, y);

      autoTable(pdf, {
        startY: y + 3,
        theme: "grid",
        head: [["Data", "Serviço", "Etapa", "Local", "Equipe", "Horas", "Status", "Fotos"]],
        body: diarioFiltrado.map((item) => [formatDateBr(item.data), item.servico, item.etapa, item.local, item.equipe, `${calcularHoras(item.inicio, item.fim).toFixed(1)} h`, item.status, `${item.fotoIds.length}`]),
        headStyles: { fillColor: [15, 23, 42] },
        styles: { fontSize: 7.5, cellWidth: "wrap" },
        margin: { left: margin, right: margin },
      });

      y = Math.min(pageHeight - 30, 250);
      if (formulario.assinaturaDataUrl) {
        try {
          pdf.addImage(formulario.assinaturaDataUrl, "PNG", margin, y - 10, 55, 18);
        } catch {
          // ignore invalid signature preview
        }
      }
      pdf.setFontSize(10);
      pdf.text(`Assinatura: ${formulario.assinatura || "Pendente"}`, margin + 60, y);

      const blob = pdf.output("blob");
      baixarArquivo(blob, `relatorio-de-obra-${(formulario.obra || "obra").toLowerCase().replace(/\s+/g, "-")}.pdf`);
      setMensagem("PDF gerado com sucesso.");
    } catch {
      setMensagem("Não foi possível gerar o PDF. Revise os dados e tente novamente.");
    }
  };

  const menuItems: Array<{ id: AbaSistema; label: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: "Dashboard", icon: <Home className="h-4 w-4" /> },
    { id: "obras", label: "Obras", icon: <Building2 className="h-4 w-4" /> },
    { id: "empresa", label: "Empresa", icon: <Briefcase className="h-4 w-4" /> },
    { id: "etapas", label: "Etapas", icon: <CheckSquare className="h-4 w-4" /> },
    { id: "diario", label: "Diário", icon: <ClipboardList className="h-4 w-4" /> },
    { id: "fotos", label: "Fotos", icon: <Camera className="h-4 w-4" /> },
    { id: "recursos", label: "Recursos", icon: <Package className="h-4 w-4" /> },
    { id: "configuracoes", label: "Configurações", icon: <Settings className="h-4 w-4" /> },
  ];

  if (!usuario) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <SectionCard className="w-full max-w-md">
          <form className="grid gap-4 p-8" onSubmit={fazerLogin}>
            <div className="mb-2 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-800 text-white"><LogIn className="h-6 w-6" /></div>
              <div>
                <h1 className="text-2xl font-bold">Login do sistema</h1>
                <p className="text-sm text-slate-500">Acesso ao diário de obra</p>
              </div>
            </div>
            <InputBase label="E-mail" type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
            <InputBase label="Senha" type="password" value={loginSenha} onChange={(e) => setLoginSenha(e.target.value)} />
            <ButtonBase type="submit"><span className="inline-flex items-center gap-2"><KeyRound className="h-4 w-4" /> Entrar</span></ButtonBase>
            {mensagem ? <div className="text-sm text-blue-800">{mensagem}</div> : null}
          </form>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-blue-800 text-white shadow-lg">
              {formulario.logoDataUrl ? <img src={formulario.logoDataUrl} alt="Logo" className="h-full w-full object-cover" /> : <Building2 className="h-7 w-7" />}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-blue-800">{formulario.empresa}</h1>
              <p className="text-sm text-slate-500">Sistema completo de diário de obra</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm text-slate-500">Usuário: <strong>{usuario.nome}</strong></div>
            <ButtonBase type="button" variant="outline" onClick={salvarRelatorio}>Salvar</ButtonBase>
            <ButtonBase type="button" variant="outline" onClick={exportarPlanilhaCSV}><span className="inline-flex items-center gap-2"><FileSpreadsheet className="h-4 w-4" /> CSV</span></ButtonBase>
            <ButtonBase type="button" onClick={gerarPDF}><span className="inline-flex items-center gap-2"><Download className="h-4 w-4" /> PDF</span></ButtonBase>
            <ButtonBase type="button" variant="ghost" onClick={sair}>Sair</ButtonBase>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-4">
          <SectionCard>
            <div className="p-4">
              <div className="mb-4 text-sm font-semibold text-slate-500">MÓDULOS DO SISTEMA</div>
              <div className="grid gap-2">
                {menuItems.map((item) => (
                  <ButtonBase key={item.id} type="button" variant={abaAtiva === item.id ? "primary" : "ghost"} className="flex items-center justify-start gap-2 px-4 py-3" onClick={() => setAbaAtiva(item.id)}>
                    {item.icon}
                    {item.label}
                  </ButtonBase>
                ))}
              </div>
            </div>
          </SectionCard>

          <SectionCard>
            <div className="p-4">
              <div className="mb-3 text-sm font-semibold text-slate-500">OBRA ATIVA</div>
              <div className="rounded-2xl bg-slate-50 p-3 text-sm">
                <div className="font-semibold">{obraAtiva.nome}</div>
                <div className="text-slate-500">{obraAtiva.cliente}</div>
                <div className="text-slate-500">{obraAtiva.local}</div>
              </div>
            </div>
          </SectionCard>
        </aside>

        <main className="space-y-6">
          {abaAtiva === "dashboard" ? (
            <>
              <SectionCard>
                <div className="grid gap-6 p-8 md:grid-cols-2 md:items-center">
                  <div>
                    <div className="mb-4 inline-flex rounded-full bg-blue-100 px-4 py-1 text-sm font-semibold text-blue-800">Nova camada aplicada</div>
                    <h2 className="mb-4 text-4xl font-extrabold leading-tight">Painel com <span className="text-blue-800">alerta de atraso e andamento real</span></h2>
                    <p className="text-slate-600">Agora o sistema mostra alerta automático de atraso, filtro por data exata no diário e edição de recursos existentes.</p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <SectionCard><div className="p-5"><div className="mb-2 text-sm text-slate-500">Obras</div><div className="text-2xl font-bold text-blue-800">{obras.length}</div></div></SectionCard>
                    <SectionCard><div className="p-5"><div className="mb-2 text-sm text-slate-500">Etapas atrasadas</div><div className="text-2xl font-bold text-rose-700">{etapasAtrasadas}</div></div></SectionCard>
                    <SectionCard><div className="p-5"><div className="mb-2 text-sm text-slate-500">Etapas em atenção</div><div className="text-2xl font-bold text-amber-700">{etapasAtencao}</div></div></SectionCard>
                    <SectionCard><div className="p-5"><div className="mb-2 text-sm text-slate-500">Horas</div><div className="text-2xl font-bold text-blue-800">{horasTotaisDiario.toFixed(1)} h</div></div></SectionCard>
                    <SectionCard><div className="p-5"><div className="mb-2 text-sm text-slate-500">Concluídas</div><div className="text-2xl font-bold text-emerald-700">{etapasConcluidas}</div></div></SectionCard>
                    <SectionCard><div className="p-5"><div className="mb-2 text-sm text-slate-500">Em andamento</div><div className="text-2xl font-bold text-amber-700">{etapasEmAndamento}</div></div></SectionCard>
                  </div>
                </div>
              </SectionCard>

              {etapasAtrasadas > 0 ? (
                <SectionCard>
                  <div className="flex items-center gap-3 p-6 text-rose-700">
                    <TriangleAlert className="h-5 w-5" />
                    Existem {etapasAtrasadas} etapa(s) atrasada(s) no cronograma desta obra.
                  </div>
                </SectionCard>
              ) : null}

              <SectionCard>
                <div className="p-8">
                  <div className="mb-5 flex items-center gap-3">
                    <CalendarDays className="text-blue-800" />
                    <h3 className="text-2xl font-bold">Linha do cronograma</h3>
                  </div>
                  <div className="grid gap-4">
                    {cronogramaOrdenado.map((etapa) => (
                      <div key={etapa.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="font-semibold">{etapa.nome}</div>
                            <div className="text-sm text-slate-500">{formatDateBr(etapa.inicio)} até {formatDateBr(etapa.fim)}</div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge value={etapa.status} />
                            <StatusBadge value={getStatusPrazo(etapa)} />
                          </div>
                        </div>
                        <div className="mt-3"><ProgressBar value={etapa.progresso} /></div>
                      </div>
                    ))}
                  </div>
                </div>
              </SectionCard>
            </>
          ) : null}

          {abaAtiva === "obras" ? (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <SectionCard>
                <div className="grid gap-4 p-8">
                  <h2 className="text-3xl font-bold">Cadastro de obras</h2>
                  <InputBase label="Nome da nova obra" value={novaObraNome} onChange={(e) => setNovaObraNome(e.target.value)} />
                  <ButtonBase type="button" onClick={criarObra}><span className="inline-flex items-center gap-2"><Plus className="h-4 w-4" /> Criar obra</span></ButtonBase>
                </div>
              </SectionCard>
              <SectionCard>
                <div className="p-8">
                  <h3 className="mb-4 text-2xl font-bold">Lista de obras</h3>
                  <div className="grid gap-4">
                    {obras.map((obra) => (
                      <div key={obra.id} className={`rounded-2xl border p-4 ${obra.id === obraAtivaId ? "border-blue-700 bg-blue-50" : "border-slate-200 bg-white"}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="font-bold">{obra.nome}</div>
                            <div className="text-sm text-slate-500">{obra.cliente} • {obra.local}</div>
                          </div>
                          <div className="flex gap-2">
                            <ButtonBase type="button" variant="outline" onClick={() => { setObraAtivaId(obra.id); setMensagem("Obra ativa alterada."); }}>Selecionar</ButtonBase>
                            <ButtonBase type="button" variant="outline" onClick={() => removerObra(obra.id)}><Trash2 className="h-4 w-4" /></ButtonBase>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SectionCard>
            </div>
          ) : null}

          {abaAtiva === "empresa" ? (
            <SectionCard>
              <div className="p-8">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl bg-blue-800 text-white shadow-lg">
                    {formulario.logoDataUrl ? <img src={formulario.logoDataUrl} alt="Logo" className="h-full w-full object-cover" /> : <HardHat className="h-10 w-10" />}
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold">Cadastro da empresa e obra</h2>
                    <p className="text-slate-600">Módulo com logo real e assinatura desenhada.</p>
                  </div>
                </div>
                <form className="grid gap-4 md:grid-cols-2" onSubmit={salvarRelatorio}>
                  <InputBase label="Empresa" value={formulario.empresa} onChange={(e) => atualizarFormulario("empresa", e.target.value)} />
                  <InputBase label="Obra" value={formulario.obra} onChange={(e) => atualizarFormulario("obra", e.target.value)} />
                  <InputBase label="Cliente" value={formulario.cliente} onChange={(e) => atualizarFormulario("cliente", e.target.value)} />
                  <InputBase label="Contrato" value={formulario.contrato} onChange={(e) => atualizarFormulario("contrato", e.target.value)} />
                  <InputBase label="Local" value={formulario.local} onChange={(e) => atualizarFormulario("local", e.target.value)} />
                  <InputBase label="Responsável técnico" value={formulario.responsavel} onChange={(e) => atualizarFormulario("responsavel", e.target.value)} />
                  <InputBase label="Telefone" value={formulario.telefone} onChange={(e) => atualizarFormulario("telefone", e.target.value)} />
                  <InputBase label="E-mail" value={formulario.email} onChange={(e) => atualizarFormulario("email", e.target.value)} />
                  <InputBase label="Data do relatório" type="date" value={formulario.data} onChange={(e) => atualizarFormulario("data", e.target.value)} />
                  <InputBase label="Clima" value={formulario.clima} onChange={(e) => atualizarFormulario("clima", e.target.value)} />
                  <InputBase label="Equipe presente" value={formulario.equipe} onChange={(e) => atualizarFormulario("equipe", e.target.value)} className="md:col-span-2" />
                  <TextareaBase label="Observações gerais" value={formulario.observacoes} onChange={(e) => atualizarFormulario("observacoes", e.target.value)} className="md:col-span-2" />
                  <InputBase label="Assinatura por nome" value={formulario.assinatura} onChange={(e) => atualizarFormulario("assinatura", e.target.value)} className="md:col-span-2" />
                  <div className="md:col-span-2 grid gap-4 lg:grid-cols-2">
                    <SectionCard>
                      <div className="grid gap-3 p-4">
                        <div className="font-semibold">Logo da empresa</div>
                        <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={uploadLogo} />
                        <ButtonBase type="button" variant="outline" onClick={() => logoInputRef.current?.click()}><span className="inline-flex items-center gap-2"><Upload className="h-4 w-4" /> Enviar logo</span></ButtonBase>
                      </div>
                    </SectionCard>
                    <SectionCard>
                      <div className="grid gap-3 p-4">
                        <div className="font-semibold">Assinatura digital</div>
                        <canvas ref={assinaturaCanvasRef} width={420} height={140} className="w-full rounded-2xl border border-slate-300 bg-white" onMouseDown={iniciarDesenho} onMouseMove={moverDesenho} onMouseUp={terminarDesenho} onMouseLeave={terminarDesenho} />
                        <ButtonBase type="button" variant="outline" onClick={limparAssinatura}>Limpar assinatura</ButtonBase>
                      </div>
                    </SectionCard>
                  </div>
                  <div className="md:col-span-2 flex flex-wrap gap-3">
                    <ButtonBase type="submit">Salvar dados</ButtonBase>
                    <ButtonBase type="button" variant="outline" onClick={gerarPDF}>Gerar PDF</ButtonBase>
                  </div>
                </form>
              </div>
            </SectionCard>
          ) : null}

          {abaAtiva === "etapas" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold">Etapas da obra</h2>
                  <p className="text-slate-600">Acompanhamento etapa por etapa com planejado x executado.</p>
                </div>
                <ButtonBase type="button" onClick={adicionarEtapa}>Adicionar etapa</ButtonBase>
              </div>
              <div className="grid gap-4">
                {etapas.map((etapa) => {
                  const aberta = etapaExpandida === etapa.id;
                  const prazo = getStatusPrazo(etapa);
                  return (
                    <SectionCard key={etapa.id}>
                      <div className="p-6">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-3">
                              <h3 className="text-xl font-bold">{etapa.nome || "Etapa sem nome"}</h3>
                              <StatusBadge value={etapa.status} />
                              <StatusBadge value={prazo} />
                            </div>
                            <p className="mt-2 text-sm text-slate-600">{etapa.descricao || "Sem descrição cadastrada."}</p>
                          </div>
                          <div className="flex flex-wrap gap-3">
                            <ButtonBase type="button" variant="outline" onClick={() => setEtapaExpandida(aberta ? null : etapa.id)}>{aberta ? "Fechar" : "Detalhar"}</ButtonBase>
                            <ButtonBase type="button" variant="outline" onClick={() => removerEtapa(etapa.id)}><span className="inline-flex items-center gap-2"><Trash2 className="h-4 w-4" /> Remover</span></ButtonBase>
                          </div>
                        </div>
                        <div className="mt-5 grid gap-4 md:grid-cols-5">
                          <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Início</div><div className="font-semibold">{formatDateBr(etapa.inicio)}</div></div>
                          <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Fim</div><div className="font-semibold">{formatDateBr(etapa.fim)}</div></div>
                          <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Responsável</div><div className="font-semibold">{etapa.responsavel || "-"}</div></div>
                          <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Executado</div><div className="font-semibold text-blue-800">{etapa.progresso}%</div></div>
                          <div className="rounded-2xl bg-slate-50 p-4"><div className="mb-1 flex items-center gap-2 text-sm text-slate-500"><TriangleAlert className="h-4 w-4" /> Prazo</div><div className="font-semibold">{prazo}</div></div>
                        </div>
                        <div className="mt-4"><ProgressBar value={etapa.progresso} /></div>
                        {aberta ? (
                          <div className="mt-6 grid gap-4 md:grid-cols-2">
                            <InputBase label="Nome da etapa" value={etapa.nome} onChange={(e) => atualizarEtapa(etapa.id, "nome", e.target.value)} />
                            <InputBase label="Responsável" value={etapa.responsavel} onChange={(e) => atualizarEtapa(etapa.id, "responsavel", e.target.value)} />
                            <InputBase label="Data de início planejada" type="date" value={etapa.inicio} onChange={(e) => atualizarEtapa(etapa.id, "inicio", e.target.value)} />
                            <InputBase label="Data de fim planejada" type="date" value={etapa.fim} onChange={(e) => atualizarEtapa(etapa.id, "fim", e.target.value)} />
                            <InputBase label="Executado (%)" type="number" min={0} max={100} value={etapa.progresso} onChange={(e) => atualizarEtapa(etapa.id, "progresso", e.target.value)} />
                            <SelectBase label="Status" value={etapa.status} onChange={(e) => atualizarEtapa(etapa.id, "status", e.target.value as StatusEtapa)}>
                              <option>Inicial</option>
                              <option>Em andamento</option>
                              <option>Concluído</option>
                              <option>Paralisado</option>
                            </SelectBase>
                            <TextareaBase label="Descrição da etapa" value={etapa.descricao} onChange={(e) => atualizarEtapa(etapa.id, "descricao", e.target.value)} className="md:col-span-2" />
                            <TextareaBase label="Observações da etapa" value={etapa.observacao} onChange={(e) => atualizarEtapa(etapa.id, "observacao", e.target.value)} className="md:col-span-2" />
                          </div>
                        ) : null}
                      </div>
                    </SectionCard>
                  );
                })}
              </div>
            </>
          ) : null}

          {abaAtiva === "diario" ? (
            <div className="grid gap-6 xl:grid-cols-[0.95fr_1.25fr_0.9fr]">
              <SectionCard>
                <div className="p-8">
                  <div className="mb-6 flex items-center gap-3"><Clock3 className="text-blue-800" /><h2 className="text-3xl font-bold">Lançar diário de obra</h2></div>
                  <form className="grid gap-4" onSubmit={adicionarEntradaDiario}>
                    <InputBase label="Data" type="date" value={novaEntrada.data} onChange={(e) => atualizarNovaEntrada("data", e.target.value)} />
                    <InputBase label="Serviço executado" value={novaEntrada.servico} onChange={(e) => atualizarNovaEntrada("servico", e.target.value)} />
                    <SelectBase label="Etapa vinculada" value={novaEntrada.etapa} onChange={(e) => atualizarNovaEntrada("etapa", e.target.value)}>
                      <option value="">Selecione</option>
                      {etapas.map((etapa) => <option key={etapa.id} value={etapa.nome}>{etapa.nome}</option>)}
                    </SelectBase>
                    <InputBase label="Local / frente" value={novaEntrada.local} onChange={(e) => atualizarNovaEntrada("local", e.target.value)} />
                    <InputBase label="Equipe" value={novaEntrada.equipe} onChange={(e) => atualizarNovaEntrada("equipe", e.target.value)} />
                    <SelectBase label="Status" value={novaEntrada.status} onChange={(e) => atualizarNovaEntrada("status", e.target.value)}>
                      <option>Inicial</option>
                      <option>Em andamento</option>
                      <option>Concluído</option>
                      <option>Paralisado</option>
                    </SelectBase>
                    <div className="grid grid-cols-2 gap-4">
                      <InputBase label="Horário inicial" type="time" value={novaEntrada.inicio} onChange={(e) => atualizarNovaEntrada("inicio", e.target.value)} />
                      <InputBase label="Horário final" type="time" value={novaEntrada.fim} onChange={(e) => atualizarNovaEntrada("fim", e.target.value)} />
                    </div>
                    <TextareaBase label="Ocorrências" value={novaEntrada.ocorrencias} onChange={(e) => atualizarNovaEntrada("ocorrencias", e.target.value)} />
                    <div className="grid gap-2">
                      <div className="text-sm font-medium text-slate-600">Fotos vinculadas ao lançamento</div>
                      <div className="grid max-h-44 gap-2 overflow-auto rounded-2xl border border-slate-200 p-3">
                        {fotos.length > 0 ? fotos.map((foto) => (
                          <label key={foto.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">
                            <input type="checkbox" checked={novaEntrada.fotoIds.includes(foto.id)} onChange={() => alternarFotoNoDiario(foto.id, "novo")} />
                            <img src={foto.url} alt={foto.nome} className="h-12 w-12 rounded-lg object-cover" />
                            <span className="text-sm">{foto.nome}</span>
                          </label>
                        )) : <div className="text-sm text-slate-500">Nenhuma foto disponível para vincular.</div>}
                      </div>
                    </div>
                    <ButtonBase type="submit">Adicionar à planilha</ButtonBase>
                  </form>
                </div>
              </SectionCard>

              <SectionCard>
                <div className="p-8">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-3xl font-bold">Planilha do diário</h2>
                    <div className="text-sm text-slate-500">{diarioFiltrado.length} registros filtrados</div>
                  </div>
                  <div className="mb-4 grid gap-3 md:grid-cols-5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                      <InputBase value={buscaDiario} onChange={(e) => setBuscaDiario(e.target.value)} className="pl-9" placeholder="Buscar serviço, local..." />
                    </div>
                    <InputBase type="date" value={filtroDataInicio} onChange={(e) => setFiltroDataInicio(e.target.value)} />
                    <InputBase type="date" value={filtroDataFim} onChange={(e) => setFiltroDataFim(e.target.value)} />
                    <SelectBase value={filtroEtapa} onChange={(e) => setFiltroEtapa(e.target.value)}>
                      <option>Todas</option>
                      {etapas.map((etapa) => <option key={etapa.id}>{etapa.nome}</option>)}
                    </SelectBase>
                    <SelectBase value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
                      <option>Todos</option>
                      <option>Inicial</option>
                      <option>Em andamento</option>
                      <option>Concluído</option>
                      <option>Paralisado</option>
                    </SelectBase>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full min-w-[1080px] text-sm">
                      <thead className="bg-slate-900 text-white">
                        <tr>
                          <th className="px-4 py-4 text-left">Data</th>
                          <th className="px-4 py-4 text-left">Serviço</th>
                          <th className="px-4 py-4 text-left">Etapa</th>
                          <th className="px-4 py-4 text-left">Local</th>
                          <th className="px-4 py-4 text-left">Equipe</th>
                          <th className="px-4 py-4 text-left">Horas</th>
                          <th className="px-4 py-4 text-left">Fotos</th>
                          <th className="px-4 py-4 text-left">Status</th>
                          <th className="px-4 py-4 text-left">Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diarioFiltrado.map((item, index) => (
                          <tr key={item.id} className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50"} border-b border-slate-200 last:border-b-0`}>
                            <td className="px-4 py-4 font-medium">{formatDateBr(item.data)}</td>
                            <td className="px-4 py-4">{item.servico}</td>
                            <td className="px-4 py-4">{item.etapa}</td>
                            <td className="px-4 py-4">{item.local}</td>
                            <td className="px-4 py-4">{item.equipe}</td>
                            <td className="px-4 py-4 font-semibold text-blue-800">{calcularHoras(item.inicio, item.fim).toFixed(1)} h</td>
                            <td className="px-4 py-4">{item.fotoIds.length}</td>
                            <td className="px-4 py-4"><StatusBadge value={item.status} /></td>
                            <td className="px-4 py-4">
                              <div className="flex gap-2">
                                <ButtonBase type="button" variant="outline" onClick={() => setEditandoDiarioId(item.id)}><Pencil className="h-4 w-4" /></ButtonBase>
                                <ButtonBase type="button" variant="outline" onClick={() => removerEntradaDiario(item.id)}><Trash2 className="h-4 w-4" /></ButtonBase>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </SectionCard>

              <div className="space-y-6">
                <SectionCard>
                  <div className="p-6">
                    <h3 className="mb-4 text-xl font-bold">Editar lançamento</h3>
                    {diarioEditando ? (
                      <div className="grid gap-4">
                        <InputBase label="Data" type="date" value={diarioEditando.data} onChange={(e) => atualizarDiarioEditando("data", e.target.value)} />
                        <InputBase label="Serviço" value={diarioEditando.servico} onChange={(e) => atualizarDiarioEditando("servico", e.target.value)} />
                        <SelectBase label="Etapa" value={diarioEditando.etapa} onChange={(e) => atualizarDiarioEditando("etapa", e.target.value)}>
                          {etapas.map((etapa) => <option key={etapa.id}>{etapa.nome}</option>)}
                        </SelectBase>
                        <InputBase label="Local" value={diarioEditando.local} onChange={(e) => atualizarDiarioEditando("local", e.target.value)} />
                        <InputBase label="Equipe" value={diarioEditando.equipe} onChange={(e) => atualizarDiarioEditando("equipe", e.target.value)} />
                        <TextareaBase label="Ocorrências" value={diarioEditando.ocorrencias} onChange={(e) => atualizarDiarioEditando("ocorrencias", e.target.value)} />
                        <div className="grid gap-2">
                          <div className="text-sm font-medium text-slate-600">Fotos vinculadas</div>
                          <div className="grid max-h-44 gap-2 overflow-auto rounded-2xl border border-slate-200 p-3">
                            {fotos.length > 0 ? fotos.map((foto) => (
                              <label key={foto.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">
                                <input type="checkbox" checked={diarioEditando.fotoIds.includes(foto.id)} onChange={() => alternarFotoNoDiario(foto.id, "edicao")} />
                                <img src={foto.url} alt={foto.nome} className="h-12 w-12 rounded-lg object-cover" />
                                <span className="text-sm">{foto.nome}</span>
                              </label>
                            )) : <div className="text-sm text-slate-500">Nenhuma foto disponível.</div>}
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <div className="text-sm font-medium text-slate-600">Galeria das fotos do lançamento</div>
                          <div className="grid grid-cols-3 gap-2">
                            {diarioEditando.fotoIds.length > 0 ? diarioEditando.fotoIds.map((fotoId) => {
                              const foto = fotos.find((item) => item.id === fotoId);
                              if (!foto) return null;
                              return <img key={fotoId} src={foto.url} alt={foto.nome} className="h-20 w-full rounded-xl border border-slate-200 object-cover" />;
                            }) : <div className="col-span-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Nenhuma foto vinculada a este lançamento.</div>}
                          </div>
                        </div>
                        <ButtonBase type="button" variant="outline" onClick={() => { setEditandoDiarioId(null); setMensagem("Edição encerrada."); }}>Fechar edição</ButtonBase>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Selecione uma linha da planilha para editar.</div>
                    )}
                  </div>
                </SectionCard>

                <SectionCard>
                  <div className="p-6">
                    <h3 className="mb-4 text-xl font-bold">Indicadores do dia</h3>
                    <div className="grid gap-4">
                      <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Lançamentos</div><div className="text-2xl font-bold text-blue-800">{diario.length}</div></div>
                      <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Horas totais</div><div className="text-2xl font-bold text-blue-800">{horasTotaisDiario.toFixed(1)} h</div></div>
                      <div className="rounded-2xl bg-slate-50 p-4"><div className="text-sm text-slate-500">Fotos anexadas</div><div className="text-2xl font-bold text-blue-800">{fotos.length}</div></div>
                    </div>
                  </div>
                </SectionCard>
              </div>
            </div>
          ) : null}

          {abaAtiva === "fotos" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold">Galeria e upload</h2>
                  <p className="text-slate-600">Módulo visual da obra com legenda individual.</p>
                </div>
                <ButtonBase type="button" onClick={() => fileInputRef.current?.click()}><span className="inline-flex items-center gap-2"><ImagePlus className="h-4 w-4" /> Selecionar fotos</span></ButtonBase>
                <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={uploadFotos} />
              </div>
              <div className="grid gap-6 md:grid-cols-3">
                {fotos.length > 0 ? fotos.map((foto) => (
                  <SectionCard key={foto.id} className="overflow-hidden">
                    <img src={foto.url} alt={foto.nome} className="h-56 w-full object-cover" />
                    <div className="grid gap-3 p-5">
                      <div>
                        <h3 className="font-bold">{foto.nome}</h3>
                        <p className="mt-1 text-sm text-slate-500">Imagem anexada ao sistema</p>
                      </div>
                      <TextareaBase label="Legenda" className="min-h-[90px]" value={foto.legenda} onChange={(e) => atualizarLegendaFoto(foto.id, e.target.value)} />
                      <ButtonBase type="button" variant="outline" onClick={() => removerFoto(foto.id)}><span className="inline-flex items-center gap-2"><Trash2 className="h-4 w-4" /> Remover foto</span></ButtonBase>
                    </div>
                  </SectionCard>
                )) : [1, 2, 3].map((item) => (
                  <SectionCard key={item} className="overflow-hidden">
                    <div className="flex h-56 items-center justify-center bg-slate-200 text-slate-500"><Camera className="mr-2" /> Foto da obra {item}</div>
                    <div className="p-5"><h3 className="font-bold">Espaço para registro #{item}</h3><p className="mt-2 text-sm text-slate-600">Selecione fotos para cadastrar o diário visual da obra.</p></div>
                  </SectionCard>
                ))}
              </div>
            </>
          ) : null}

          {abaAtiva === "recursos" ? (
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr_0.9fr]">
              <SectionCard>
                <form className="grid gap-4 p-8" onSubmit={adicionarRecurso}>
                  <div className="mb-2 flex items-center gap-3"><Package className="text-blue-800" /><h2 className="text-3xl font-bold">Controle de recursos</h2></div>
                  <SelectBase label="Categoria" value={novoRecurso.categoria} onChange={(e) => atualizarNovoRecurso("categoria", e.target.value as Recurso["categoria"])}>
                    <option>Material</option>
                    <option>Equipamento</option>
                    <option>Equipe</option>
                  </SelectBase>
                  <InputBase label="Nome" value={novoRecurso.nome} onChange={(e) => atualizarNovoRecurso("nome", e.target.value)} />
                  <div className="grid grid-cols-2 gap-4">
                    <InputBase label="Unidade" value={novoRecurso.unidade} onChange={(e) => atualizarNovoRecurso("unidade", e.target.value)} />
                    <InputBase label="Quantidade" type="number" value={novoRecurso.quantidade} onChange={(e) => atualizarNovoRecurso("quantidade", Number(e.target.value))} />
                  </div>
                  <TextareaBase label="Observação" value={novoRecurso.observacao} onChange={(e) => atualizarNovoRecurso("observacao", e.target.value)} />
                  <ButtonBase type="submit">Cadastrar recurso</ButtonBase>
                </form>
              </SectionCard>

              <SectionCard>
                <div className="p-8">
                  <h3 className="mb-4 text-2xl font-bold">Lista de recursos</h3>
                  <div className="grid gap-4">
                    {recursos.map((recurso) => (
                      <div key={recurso.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="mb-1 flex items-center gap-2 font-semibold">
                              {recurso.categoria === "Material" ? <Package className="h-4 w-4 text-blue-800" /> : recurso.categoria === "Equipamento" ? <Wrench className="h-4 w-4 text-blue-800" /> : <UserCog className="h-4 w-4 text-blue-800" />}
                              {recurso.nome}
                            </div>
                            <div className="text-sm text-slate-500">{recurso.categoria} • {recurso.quantidade} {recurso.unidade}</div>
                            <div className="mt-1 text-sm text-slate-600">{recurso.observacao || "Sem observação"}</div>
                          </div>
                          <div className="flex gap-2">
                            <ButtonBase type="button" variant="outline" onClick={() => setEditandoRecursoId(recurso.id)}><Pencil className="h-4 w-4" /></ButtonBase>
                            <ButtonBase type="button" variant="outline" onClick={() => removerRecurso(recurso.id)}><Trash2 className="h-4 w-4" /></ButtonBase>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SectionCard>

              <SectionCard>
                <div className="p-8">
                  <h3 className="mb-4 text-2xl font-bold">Editar recurso</h3>
                  {recursoEditando ? (
                    <div className="grid gap-4">
                      <SelectBase label="Categoria" value={recursoEditando.categoria} onChange={(e) => atualizarRecursoEditando("categoria", e.target.value as Recurso["categoria"])}>
                        <option>Material</option>
                        <option>Equipamento</option>
                        <option>Equipe</option>
                      </SelectBase>
                      <InputBase label="Nome" value={recursoEditando.nome} onChange={(e) => atualizarRecursoEditando("nome", e.target.value)} />
                      <div className="grid grid-cols-2 gap-4">
                        <InputBase label="Unidade" value={recursoEditando.unidade} onChange={(e) => atualizarRecursoEditando("unidade", e.target.value)} />
                        <InputBase label="Quantidade" type="number" value={recursoEditando.quantidade} onChange={(e) => atualizarRecursoEditando("quantidade", Number(e.target.value))} />
                      </div>
                      <TextareaBase label="Observação" value={recursoEditando.observacao} onChange={(e) => atualizarRecursoEditando("observacao", e.target.value)} />
                      <ButtonBase type="button" variant="outline" onClick={() => { setEditandoRecursoId(null); setMensagem("Edição de recurso encerrada."); }}>Fechar edição</ButtonBase>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Selecione um recurso para editar.</div>
                  )}
                </div>
              </SectionCard>
            </div>
          ) : null}

          {abaAtiva === "configuracoes" ? (
            <div className="grid gap-6 md:grid-cols-2">
              <SectionCard>
                <div className="p-8">
                  <h2 className="mb-4 text-2xl font-bold">Persistência local</h2>
                  <p className="mb-4 text-slate-600">Os dados do sistema ficam guardados no navegador deste dispositivo.</p>
                  <div className="flex flex-wrap gap-3">
                    <ButtonBase type="button" onClick={salvarRelatorio}>Salvar agora</ButtonBase>
                    <ButtonBase type="button" variant="outline" onClick={limparSistema}>Restaurar modelo</ButtonBase>
                  </div>
                </div>
              </SectionCard>
              <SectionCard>
                <div className="p-8">
                  <h2 className="mb-4 text-2xl font-bold">Exportações</h2>
                  <p className="mb-4 text-slate-600">Baixe o relatório técnico em PDF ou a planilha diária em CSV.</p>
                  <div className="flex flex-wrap gap-3">
                    <ButtonBase type="button" onClick={gerarPDF}>Gerar PDF</ButtonBase>
                    <ButtonBase type="button" variant="outline" onClick={exportarPlanilhaCSV}>Exportar CSV</ButtonBase>
                  </div>
                </div>
              </SectionCard>
            </div>
          ) : null}

          <SectionCard>
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div className="flex items-center gap-3 text-slate-700"><ShieldCheck className="text-blue-800" /> Camada profissional aplicada: edição de recursos, filtro por data, alerta de atraso e galeria por lançamento.</div>
              {mensagem ? <div className="text-sm font-medium text-blue-800">{mensagem}</div> : null}
            </div>
          </SectionCard>
        </main>
      </div>
    </div>
  );
}

export const __tests__ = {
  progressoMedio(etapasTeste: Array<{ progresso: number }>) {
    if (etapasTeste.length === 0) return 0;
    return Math.round(etapasTeste.reduce((acc, item) => acc + item.progresso, 0) / etapasTeste.length);
  },
  limitarProgresso(valor: number) {
    return Math.max(0, Math.min(100, valor));
  },
  calcularHoras,
  formatDateBr,
  csvEscape,
  getStatusPrazo,
};
