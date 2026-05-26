"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CalendarIcon,
  CheckCircle2,
  Columns3,
  Download,
  Gamepad2,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Moon,
  MessageCircle,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  Shield,
  Sun,
  Trash2,
  UserPlus,
  Users,
  X
} from "lucide-react";
import {
  GAME_STATUSES,
  MARKETING_METRIC_KEYS,
  ROLE_LABELS,
  TASK_STATUSES,
  USER_ROLES,
  canMutate,
  type Game,
  type GameStatus,
  type Profile,
  type Task,
  type TaskStatus,
  type UserRole
} from "@oxongames/shared";

type MetricRow = {
  id: number;
  game_id: number;
  game_name: string;
  cpi: number | null;
  firebase_d1: number | null;
  firebase_d7: number | null;
  firebase_d30: number | null;
  ganalytics_d1: number | null;
  ganalytics_d7: number | null;
  ganalytics_d30: number | null;
  firebase_playtime: number | null;
  ganalytics_playtime: number | null;
  ltv: number | null;
};

type ProductivityRow = {
  profileId: number | null;
  displayName: string;
  role: UserRole;
  completedWithDeadline: number;
  completedOnTime: number;
  successPercentage: number;
};

type TaskComment = {
  id: number;
  task_id: number;
  actor_profile_id: number | null;
  note: string | null;
  created_at: string;
  actor_name: string | null;
};

type Bootstrap = {
  profiles: Profile[];
  games: Game[];
  tasks: Task[];
  metrics: MetricRow[];
  productivity: ProductivityRow[];
};

type Tab = "overview" | "games" | "tasks" | "calendar" | "metrics" | "people" | "productivity";

const emptyGame = { id: 0, name: "", status: "Developing" as GameStatus, description: "" };
const emptyProfile = { id: 0, email: "", password: "", displayName: "", role: "developer" as UserRole, active: true };
const emptyTask = {
  id: 0,
  gameId: 0,
  assignedProfileId: null as number | null,
  assignedRole: "developer" as UserRole,
  title: "",
  description: "",
  estimatedDuration: "",
  deadline: "",
  status: "To Do" as TaskStatus,
  blockedReason: ""
};

const forcedWorkspaceStyle = {
  backgroundColor: "#FAFBFC",
  minHeight: "100vh",
  padding: "24px"
} as const;

const forcedCardStyle = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #DFE1E6",
  borderRadius: "4px",
  padding: "20px",
  boxShadow: "none",
  marginBottom: "16px"
} as const;

const forcedGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
  gap: "16px",
  width: "100%"
} as const;

function formatTaskDate(value: string | null | undefined, mode: "short" | "long" = "short") {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value.slice(0, 10);
  }
  return parsed.toLocaleDateString(
    "tr-TR",
    mode === "long"
      ? { day: "2-digit", month: "long", year: "numeric" }
      : { day: "2-digit", month: "short" }
  );
}

function buildLocalDemoBootstrap(): Bootstrap {
  const today = new Date();
  const dueIn2 = new Date(today);
  dueIn2.setDate(today.getDate() + 2);
  const dueIn5 = new Date(today);
  dueIn5.setDate(today.getDate() + 5);
  const fmt = (date: Date) => date.toISOString().slice(0, 10);

  const profiles: Profile[] = [
    { id: 1, email: "admin@oxon.local", displayName: "Oxon Admin", role: "admin", active: true },
    { id: 2, email: "dev@oxon.local", displayName: "Demo Developer", role: "developer", active: true }
  ];
  const games: Game[] = [
    { id: 1, name: "Runner Lab", status: "Developing", description: "Aktif prototip geliştirme." },
    { id: 2, name: "Merge Garden", status: "Phase 2", description: "Metrik takibi." }
  ];
  const tasks: Task[] = [
    {
      id: 1,
      gameId: 1,
      gameName: "Runner Lab",
      assignedProfileId: 2,
      assignedName: "Demo Developer",
      assignedRole: "developer",
      title: "Core loop polish",
      description: "Ana döngüyü sıkılaştır.",
      estimatedDuration: "2 gün",
      deadline: fmt(dueIn2),
      status: "Doing",
      blockedReason: null,
      completedAt: null,
      approvedAt: null
    },
    {
      id: 2,
      gameId: 1,
      gameName: "Runner Lab",
      assignedProfileId: 2,
      assignedName: "Demo Developer",
      assignedRole: "developer",
      title: "Input response tuning",
      description: "Kontrol hissi.",
      estimatedDuration: "1 gün",
      deadline: fmt(dueIn5),
      status: "To Do",
      blockedReason: null,
      completedAt: null,
      approvedAt: null
    }
  ];
  return {
    profiles,
    games,
    tasks,
    metrics: [
      {
        id: 1,
        game_id: 1,
        game_name: "Runner Lab",
        cpi: 0.42,
        firebase_d1: 38.5,
        firebase_d7: 15.2,
        firebase_d30: 6.3,
        ganalytics_d1: 37.1,
        ganalytics_d7: 14.8,
        ganalytics_d30: 6,
        firebase_playtime: 11.5,
        ganalytics_playtime: 10.9,
        ltv: 0.88
      }
    ],
    productivity: [
      {
        profileId: 2,
        displayName: "Demo Developer",
        role: "developer",
        completedWithDeadline: 4,
        completedOnTime: 3,
        successPercentage: 75
      }
    ]
  };
}

export function AdminShell() {
  const [session, setSession] = useState<Profile | null>(null);
  const [email, setEmail] = useState("admin@oxon.local");
  const [password, setPassword] = useState("admin123");
  const [data, setData] = useState<Bootstrap | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [movingTaskId, setMovingTaskId] = useState<number | null>(null);
  const [taskToOpenId, setTaskToOpenId] = useState<number | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mutator = canMutate(session?.role);

  async function api<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) }
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({ error: "İşlem tamamlanamadı" }));
      throw new Error(payload.error ?? "İşlem tamamlanamadı");
    }
    return (await response.json()) as T;
  }

  async function load() {
    setError("");
    try {
      const me = await api<{ profile: Profile | null }>("/api/me");
      let profile = me.profile;
      if (!profile && typeof window !== "undefined") {
        const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
        if (isLocalHost) {
          const autoLogin = await fetch("/api/login", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: "admin@oxon.local", password: "admin123" })
          });
          if (autoLogin.ok) {
            const payload = (await autoLogin.json()) as { profile: Profile };
            profile = payload.profile;
          }
        }
      }
      setSession(profile);
      if (profile) {
        const bootstrap = await api<Bootstrap>("/api/bootstrap");
        setData(bootstrap);
        setTasks(bootstrap.tasks);
      }
    } catch {
      if (typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname)) {
        setSession({ id: 1, email: "admin@oxon.local", displayName: "Oxon Admin (Demo)", role: "admin", active: true });
        const demo = buildLocalDemoBootstrap();
        setData(demo);
        setTasks(demo.tasks);
        setError("MySQL bağlantısı yok. Geçici demo modunda açıldı.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load().catch(() => setLoading(false));
    // Initial session hydration should run once when the shell mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("oxon-theme");
    const preferredDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const resolved = stored === "dark" || stored === "light" ? stored : preferredDark ? "dark" : "light";
    setTheme(resolved);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("oxon-theme", theme);
  }, [theme]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await api<{ profile: Profile }>("/api/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setSession(result.profile);
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Giriş yapılamadı";
      if (
        typeof window !== "undefined" &&
        ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
        message.toLowerCase().includes("econnrefused")
      ) {
        setSession({ id: 1, email: "admin@oxon.local", displayName: "Oxon Admin (Demo)", role: "admin", active: true });
        setData(buildLocalDemoBootstrap());
        setError("MySQL bağlantısı yok. Geçici demo modunda açıldı.");
        return;
      }
      setError(message);
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    setSession(null);
    setData(null);
  }

  const handleRefresh = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/tasks");
      if (response.ok) {
        const payload = (await response.json()) as { tasks?: Task[] };
        if (payload.tasks) {
          setTasks(payload.tasks);
        }
      }
      await load();
    } catch (error) {
      console.error("Veri yenilenirken hata oluştu:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  async function moveTaskStatus(taskId: number, toStatus: TaskStatus) {
    if (!data || !mutator) return;
    const task = data.tasks.find((item) => item.id === taskId);
    if (!task || task.status === toStatus) return;

    setMovingTaskId(taskId);
    await mutate(setError, async () => {
      const response = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: task.id,
          gameId: task.gameId,
          assignedProfileId: task.assignedProfileId,
          assignedRole: task.assignedRole,
          title: task.title,
          description: task.description,
          estimatedDuration: task.estimatedDuration,
          deadline: task.deadline,
          status: toStatus,
          blockedReason: toStatus === "Blocked" ? task.blockedReason : null
        })
      });
      if (!response.ok) throw new Error("Görev durumu güncellenemedi");
      await load();
    });
    setMovingTaskId(null);
  }

  if (loading) {
    return <main className="center-screen">Yükleniyor...</main>;
  }

  if (!session) {
    return (
      <main className="login-page">
        <section className="login-panel">
          <div>
            <p className="eyebrow">OxonGames</p>
            <h1>Kontrol merkezi</h1>
            <p className="muted">Projeler, görevler, ekip ve metrikler tek masaüstü ekranında yönetilir.</p>
          </div>
          <form onSubmit={login} className="form-grid">
            <label>
              E-posta
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" />
            </label>
            <label>
              Şifre
              <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" />
            </label>
            {error ? <p className="error">{error}</p> : null}
            <button className="primary" type="submit">
              <Shield size={18} /> Giriş yap
            </button>
          </form>
        </section>
      </main>
    );
  }

  const tabs: Array<[Tab, string, React.ReactNode]> = [
    ["overview", "Özet", <BarChart3 size={18} key="overview" />],
    ["games", "Oyunlar", <Gamepad2 size={18} key="games" />],
    ["tasks", "Görevler", <Columns3 size={18} key="tasks" />],
    ["calendar", "Takvim", <CalendarDays size={18} key="calendar" />],
    ["metrics", "Metrikler", <BarChart3 size={18} key="metrics" />],
    ["people", "Ekip", <Users size={18} key="people" />],
    ["productivity", "Verimlilik", <CheckCircle2 size={18} key="productivity" />]
  ];

  return (
    <main className={`app-shell ${theme} ${isMobileMenuOpen ? "mobile-menu-active" : ""}`}>
      <aside className={`sidebar ${isMobileMenuOpen ? "active" : ""}`}>
        <div className="sidebar-brand-section">
          <div>
            <p className="eyebrow">OxonGames</p>
            <h1>Admin</h1>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Menüyü kapat"
          >
            <X size={18} />
          </button>
        </div>
        <nav>
          {tabs.map(([key, label, icon]) => (
            <button
              key={key}
              className={tab === key ? "active" : ""}
              onClick={() => {
                setTab(key);
                setIsMobileMenuOpen(false);
              }}
            >
              {icon}
              {label}
            </button>
          ))}
        </nav>
        <div className="collab-status-bar" aria-label="Canlı İşbirliği Durumu">
          <div className="collab-avatars">
            <span className="collab-avatar collab-purple">T</span>
            <span className="collab-avatar collab-green">R</span>
          </div>
          <span className="collab-text">Canlı İşbirliği: 2 Ekip Üyesi Aktif</span>
        </div>
        <div className="user-box">
          <strong>{session.displayName}</strong>
          <span>{ROLE_LABELS[session.role]}</span>
          <button
            onClick={() => {
              void logout();
              setIsMobileMenuOpen(false);
            }}
          >
            <LogOut size={16} /> Çıkış
          </button>
        </div>
      </aside>
      <div className="sidebar-overlay" onClick={() => setIsMobileMenuOpen(false)} />
      <section className="workspace" style={forcedWorkspaceStyle}>
        <header className="topbar">
          <div className="topbar-left-section">
            <button
              type="button"
              className="hamburger-btn"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Menüyü aç/kapat"
            >
              <Menu size={20} />
            </button>
            <div>
              <p className="eyebrow">{mutator ? "Yönetim modu" : "Salt okunur"}</p>
              <h2>{tabs.find(([key]) => key === tab)?.[1]}</h2>
            </div>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`refresh-btn ${isRefreshing ? "spinning" : ""}`}
            >
              <RefreshCw size={16} className={isRefreshing ? "spin" : ""} /> {isRefreshing ? "Yenileniyor..." : "Yenile"}
            </button>
            <button type="button" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))} aria-label="Temayı değiştir">
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />} Tema
            </button>
          </div>
        </header>
        {error ? <p className="error">{error}</p> : null}
        {data ? (
          <div className="content-stage" key={tab}>
            {tab === "overview" ? <Overview data={{ ...data, tasks }} isRefreshing={isRefreshing} readonly={!mutator} onMoveTask={moveTaskStatus} onOpenTask={(taskId) => { setTaskToOpenId(taskId); setTab("tasks"); }} movingTaskId={movingTaskId} /> : null}
            {tab === "games" ? <GamesPanel data={{ ...data, tasks }} reload={load} readonly={!mutator} setError={setError} /> : null}
            {tab === "tasks" ? <TasksPanel data={{ ...data, tasks }} reload={load} readonly={!mutator} setError={setError} onMoveTask={moveTaskStatus} movingTaskId={movingTaskId} openTaskId={taskToOpenId} onOpenHandled={() => setTaskToOpenId(null)} /> : null}
            {tab === "calendar" ? <CalendarPanel tasks={tasks} games={data.games} /> : null}
            {tab === "metrics" ? <MetricsPanel data={{ ...data, tasks }} reload={load} readonly={!mutator} setError={setError} /> : null}
            {tab === "people" ? <PeoplePanel data={{ ...data, tasks }} reload={load} readonly={!mutator} setError={setError} /> : null}
            {tab === "productivity" ? <ProductivityPanel data={{ ...data, tasks }} /> : null}
          </div>
        ) : null}
      </section>
    </main>
  );
}

function Overview({
  data,
  readonly,
  isRefreshing,
  onMoveTask,
  onOpenTask,
  movingTaskId
}: {
  data: Bootstrap;
  readonly: boolean;
  isRefreshing: boolean;
  onMoveTask: (taskId: number, status: TaskStatus) => Promise<void>;
  onOpenTask: (taskId: number) => void;
  movingTaskId: number | null;
}) {
  const [liveTasks, setLiveTasks] = useState<Task[]>(data.tasks.filter((task) => TASK_STATUSES.includes(task.status)));
  const [stableTasks, setStableTasks] = useState<Task[]>(data.tasks.filter((task) => TASK_STATUSES.includes(task.status)));

  useEffect(() => {
    setLiveTasks(data.tasks.filter((task) => TASK_STATUSES.includes(task.status)));
  }, [data.tasks]);

  useEffect(() => {
    if (isRefreshing && liveTasks.length === 0) return;
    setStableTasks(liveTasks);
  }, [liveTasks, isRefreshing]);

  const doing = stableTasks.filter((task) => task.status === "Doing").length;
  const blocked = stableTasks.filter((task) => task.status === "Blocked").length;
  const developing = data.games.filter((game) => game.status === "Developing").length;
  const blockedTasks = stableTasks.filter((task) => task.status === "Blocked").slice(0, 6);

  return (
    <div className="overview-grid">
      <MetricTile label="Aktif oyun" value={developing} tone="blue" />
      <MetricTile label="Doing görev" value={doing} tone="green" />
      <MetricTile label="Blocked görev" value={blocked} tone="orange" />
      <MetricTile label="Ekip üyesi" value={data.profiles.length} tone="gray" />
      <section className="wide-panel" style={forcedCardStyle}>
        <StatusSummaryWidget tasks={stableTasks} />
      </section>
      <section className="wide-panel" style={forcedCardStyle}>
        <MonthlyTrendWidget tasks={stableTasks} />
      </section>
      <section className="wide-panel" style={forcedCardStyle}>
        <OnlineTeamWidget />
      </section>
      <section className="wide-panel" style={forcedCardStyle}>
        <h3>Bloke işler</h3>
        <TaskDigest tasks={blockedTasks} emptyText="Bloke görev bulunmuyor." />
      </section>
      <section className="wide-panel" style={forcedCardStyle}>
        <ActivityStream />
      </section>
      <section className="wide-panel" style={forcedCardStyle}>
        <h3>Kanban nabzı</h3>
        <Kanban
          tasks={stableTasks}
          profiles={data.profiles}
          defaultGameId={data.games[0]?.id ?? 0}
          selectedGameId={null}
          games={data.games}
          isRefreshing={isRefreshing}
          readonly={readonly}
          onMove={onMoveTask}
          onPick={(task) => onOpenTask(task.id)}
          movingTaskId={movingTaskId}
        />
      </section>
    </div>
  );
}

function ActivityStream() {
  const items = [
    {
      id: "activity-1",
      icon: <MessageCircle size={14} />,
      text: "Yasin (Developer), 'Core loop polish' görevini DOING sütununa taşıdı.",
      time: "2 dakika önce"
    },
    {
      id: "activity-2",
      icon: <Rocket size={14} />,
      text: "'Merge Garden' projesinin ilerleme durumu %80'e ulaştı.",
      time: "1 saat önce"
    },
    {
      id: "activity-3",
      icon: <UserPlus size={14} />,
      text: "Yeni bir ekip üyesi (Tasarımcı) sisteme dahil edildi.",
      time: "Dün"
    }
  ];

  return (
    <div className="activity-stream">
      <div className="section-head">
        <h3>Son Aktiviteler</h3>
      </div>
      <div className="activity-timeline">
        {items.map((item) => (
          <article key={item.id} className="activity-item">
            <span className="activity-icon">{item.icon}</span>
            <div className="activity-content">
              <p>{item.text}</p>
              <small>{item.time}</small>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function OnlineTeamWidget() {
  const members = [
    { id: "u1", name: "Yasin", status: "Kodluyor 💻" },
    { id: "u2", name: "Ahmet", status: "Toplantıda 🤝" },
    { id: "u3", name: "Ece", status: "UI revizesinde 🎨" }
  ];

  function initials(name: string) {
    return name
      .split(/\s+/)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .slice(0, 2)
      .join("");
  }

  return (
    <div className="online-team">
      <div className="section-head">
        <h3>Aktif Ekip Üyeleri</h3>
      </div>
      <div className="online-team-list">
        {members.map((member) => (
          <article key={member.id} className="online-member">
            <div className="online-avatar-wrap">
              <span className="online-avatar">{initials(member.name)}</span>
              <span className="online-dot" aria-label="Çevrimiçi" />
            </div>
            <div className="online-meta">
              <strong>{member.name}</strong>
              <small>{member.status}</small>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function TaskDigest({ tasks, emptyText }: { tasks: Task[]; emptyText: string }) {
  if (!tasks.length) {
    return <p className="muted">{emptyText}</p>;
  }

  return (
    <div className="digest-list">
      {tasks.map((task) => (
        <article key={task.id} className="digest-item">
          <div>
            <strong>{task.title}</strong>
            <p className="muted">{task.gameName}</p>
          </div>
          <div className="digest-meta">
            <span>{task.assignedName ?? ROLE_LABELS[task.assignedRole]}</span>
            <span>{formatTaskDate(task.deadline, "long")}</span>
            <b>{task.status}</b>
          </div>
        </article>
      ))}
    </div>
  );
}

function MetricTile({ label, value, tone = "gray" }: { label: string; value: number; tone?: "blue" | "green" | "orange" | "gray" }) {
  return (
    <article className={`metric-tile metric-tile-${tone}`} style={forcedCardStyle}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function StatusSummaryWidget({ tasks }: { tasks: Task[] }) {
  const segments = [
    {
      key: "off-track",
      label: "Off track",
      value: tasks.filter((task) => task.status === "Blocked").length,
      color: "#de350b"
    },
    {
      key: "at-risk",
      label: "At risk",
      value: tasks.filter((task) => task.status === "To Do").length,
      color: "#ff8b00"
    },
    {
      key: "on-track",
      label: "On track",
      value: tasks.filter((task) => task.status === "Doing" || task.status === "Done" || task.status === "Approved").length,
      color: "#36b37e"
    },
    {
      key: "paused",
      label: "Paused",
      value: tasks.filter((task) => task.status === "Cancelled").length,
      color: "#6b778c"
    }
  ];
  const total = segments.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="status-widget">
      <div className="status-widget-head">
        <h3>Bugün Proje Durumu</h3>
        <span>{total} iş</span>
      </div>
      <div className="status-track" aria-label="Durum dağılım çubuğu">
        {segments.map((segment) => (
          <span
            key={segment.key}
            className="status-track-segment"
            style={{ width: `${total ? (segment.value / total) * 100 : 0}%`, backgroundColor: segment.color }}
            title={`${segment.label}: ${segment.value}`}
          />
        ))}
      </div>
      <div className="status-legend">
        {segments.map((segment) => (
          <div key={segment.key} className="status-legend-item">
            <span className="status-dot" style={{ backgroundColor: segment.color }} />
            <span>{segment.label}</span>
            <b>{segment.value}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function MonthlyTrendWidget({ tasks }: { tasks: Task[] }) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const now = new Date();
  const monthStarts = Array.from({ length: 5 }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (4 - offset), 1);
    return date;
  });
  const months = monthStarts.map((start, index) => {
    const monthLabel = start.toLocaleDateString("en-US", { month: "short" });
    const bucket = tasks.filter((task) => {
      if (!task.deadline) return false;
      const deadline = new Date(task.deadline);
      return deadline.getFullYear() === start.getFullYear() && deadline.getMonth() === start.getMonth();
    });
    const offTrack = bucket.filter((task) => task.status === "Blocked").length;
    const atRisk = bucket.filter((task) => task.status === "To Do").length;
    const onTrack = bucket.filter((task) => task.status === "Doing" || task.status === "Done" || task.status === "Approved").length;
    const paused = bucket.filter((task) => task.status === "Cancelled").length;
    return { name: monthLabel, offTrack, atRisk, onTrack, paused, focus: index === 3 };
  });
  const maxTotal = Math.max(1, ...months.map((month) => month.offTrack + month.atRisk + month.onTrack + month.paused));

  return (
    <div className="trend-widget">
      <div className="status-widget-head">
        <h3>Aylık Görev Trendi</h3>
        <span>Kasım - Mart</span>
      </div>
      <div className="trend-chart">
        {months.map((month) => {
          const total = month.offTrack + month.atRisk + month.onTrack + month.paused;
          const scale = (value: number) => `${(value / maxTotal) * 100}%`;
          return (
            <div
              key={month.name}
              className={`trend-col ${month.focus ? "is-focus" : ""} ${hoveredMonth === month.name ? "is-hover" : ""}`}
              onMouseEnter={() => setHoveredMonth(month.name)}
              onMouseLeave={() => setHoveredMonth(null)}
            >
              <div className="trend-stack">
                <span style={{ height: scale(month.paused), backgroundColor: "#6b778c" }} />
                <span style={{ height: scale(month.onTrack), backgroundColor: "#36b37e" }} />
                <span style={{ height: scale(month.atRisk), backgroundColor: "#ff8b00" }} />
                <span style={{ height: scale(month.offTrack), backgroundColor: "#de350b" }} />
              </div>
              <small>{month.name}</small>
              {hoveredMonth === month.name ? (
                <>
                  <span className="trend-cursor" aria-hidden="true">↖</span>
                  <div className="trend-tooltip">
                    <p>Off track: {month.offTrack}</p>
                    <p>At risk: {month.atRisk}</p>
                  </div>
                </>
              ) : null}
              <span className="sr-only">Toplam {total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GamesPanel({ data, reload, readonly, setError }: PanelProps) {
  const [form, setForm] = useState(emptyGame);
  const [showEditor, setShowEditor] = useState(false);
  const [customStagesByGame, setCustomStagesByGame] = useState<Record<number, string[]>>({});

  const games = data.games.length
    ? data.games
    : [
        { id: 9001, name: "Runner Lab", status: "Developing" as GameStatus, description: "Örnek proje kartı" },
        { id: 9002, name: "Merge Garden", status: "Phase 1" as GameStatus, description: "Örnek proje kartı" },
        { id: 9003, name: "Space Shooter X", status: "Developing" as GameStatus, description: "Örnek proje kartı" }
      ];

  function cardStats(gameId: number) {
    const demoStats: Record<number, { activeTasks: number; progress: number; devCount: number }> = {
      9001: { activeTasks: 12, progress: 60, devCount: 3 },
      9002: { activeTasks: 7, progress: 25, devCount: 2 },
      9003: { activeTasks: 5, progress: 40, devCount: 2 }
    };
    if (demoStats[gameId]) {
      return demoStats[gameId];
    }
    const gameTasks = data.tasks.filter((task) => task.gameId === gameId);
    const activeTasks = gameTasks.filter((task) => !["Done", "Approved", "Cancelled"].includes(task.status)).length;
    const completed = gameTasks.filter((task) => ["Done", "Approved"].includes(task.status)).length;
    const scoped = gameTasks.filter((task) => task.status !== "Cancelled");
    const progress = scoped.length ? Math.round((completed / scoped.length) * 100) : 0;
    const devCount = new Set(gameTasks.map((task) => task.assignedProfileId).filter((id): id is number => Boolean(id))).size;
    return { activeTasks, progress, devCount };
  }

  function gamePlatform(gameName: string) {
    const key = gameName.toLowerCase();
    if (key.includes("runner") || key.includes("shooter")) return "PC";
    return "Mobil";
  }

  const basePipelineStages = ["Fikir", "Tasarım", "Yazılım", "Backend Aşaması", "Test"];
  const stageStatusMap: Record<string, GameStatus> = {
    Fikir: "Phase 1",
    Tasarım: "Phase 2",
    Yazılım: "Developing",
    "Backend Aşaması": "Phase 3",
    Test: "Phase 4"
  };

  function statusToStageIndex(status: GameStatus) {
    const map: Record<GameStatus, number> = {
      Killed: 0,
      "Phase 1": 0,
      "Phase 2": 1,
      Developing: 2,
      "Phase 3": 3,
      "Phase 4": 4
    };
    return map[status] ?? 0;
  }

  async function setGameStage(game: Game, stage: string) {
    const mappedStatus = stageStatusMap[stage];
    if (!mappedStatus || readonly) return;
    await mutate(setError, async () => {
      const response = await fetch("/api/games", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: game.id,
          name: game.name,
          status: mappedStatus,
          description: game.description ?? ""
        })
      });
      if (!response.ok) throw new Error("Oyun aşaması güncellenemedi");
      if (form.id === game.id) {
        setForm((current) => ({ ...current, status: mappedStatus }));
      }
      await reload();
    });
  }

  function addCustomStage(gameId: number) {
    const value = window.prompt("Yeni aşama adı");
    if (!value?.trim()) return;
    setCustomStagesByGame((current) => {
      const next = { ...current };
      const list = next[gameId] ?? [];
      next[gameId] = [...list, value.trim()];
      return next;
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Oyun adı zorunludur.");
      return;
    }
    await mutate(setError, async () => {
      const response = await fetch("/api/games", {
        method: form.id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form)
      });
      if (!response.ok) throw new Error("Oyun kaydedilemedi");
      setForm(emptyGame);
      setShowEditor(false);
      await reload();
    });
  }
  async function remove() {
    if (!form.id) return;
    await mutate(setError, async () => {
      const response = await fetch(`/api/games?id=${form.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Oyun silinemedi");
      setForm(emptyGame);
      setShowEditor(false);
      await reload();
    });
  }
  return (
    <section>
      <div className="section-head">
        <h3 className="page-title">Oyun Projeleri</h3>
        {!readonly ? (
          <button
            className="primary"
            type="button"
            onClick={() => {
              setForm(emptyGame);
              setShowEditor(true);
            }}
          >
            <Plus size={16} /> Yeni Oyun Ekle
          </button>
        ) : null}
      </div>
      <div className="project-grid" style={forcedGridStyle}>
        {games.map((game) => {
          const stats = cardStats(game.id);
          const allStages = [...basePipelineStages, ...(customStagesByGame[game.id] ?? [])];
          const activeStageIndex = statusToStageIndex(game.status);
          return (
            <article
              className="project-card"
              style={forcedCardStyle}
              key={game.id}
              onClick={() => {
                if (!readonly && game.id < 9000) {
                  setForm({ ...game, description: game.description ?? "" });
                  setShowEditor(true);
                }
              }}
            >
              <h4>{game.name}</h4>
              <p className="muted">{game.status}</p>
              <p className="project-platform">Platform: {gamePlatform(game.name)}</p>
              <div className="pipeline">
                <button
                  type="button"
                  className="pipeline-add"
                  onClick={(event) => {
                    event.stopPropagation();
                    addCustomStage(game.id);
                  }}
                >
                  +
                </button>
                {allStages.map((stage, stageIndex) => {
                  const isBase = stageIndex < basePipelineStages.length;
                  const isPast = stageIndex < activeStageIndex;
                  const isActive = stageIndex === activeStageIndex;
                  return (
                    <button
                      key={`${game.id}-${stage}`}
                      type="button"
                      className={`pipeline-step ${isActive ? "active" : ""} ${isPast ? "past" : ""} ${!isPast && !isActive ? "future" : ""}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (isBase) {
                          void setGameStage(game, stage);
                        }
                      }}
                    >
                      <span>{isPast ? "✓" : ""}</span>{stage}
                    </button>
                  );
                })}
              </div>
              <div className="progress-shell">
                <div className="progress-fill" style={{ width: `${stats.progress}%` }} />
              </div>
              <small className="muted">%{stats.progress} tamamlandı</small>
              <div className="project-meta">
                <span>{stats.activeTasks} Aktif Görev</span>
                <span>{stats.devCount} Geliştirici</span>
              </div>
            </article>
          );
        })}
      </div>
      {showEditor ? (
        <form className="editor project-editor" onSubmit={save}>
          <h3>{form.id ? "Oyunu düzenle" : "Yeni oyun"}</h3>
          <input disabled={readonly} placeholder="Oyun adı" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <select disabled={readonly} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as GameStatus })}>
            {GAME_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
          <textarea disabled={readonly} placeholder="Not" value={form.description ?? ""} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          {!readonly ? (
            <div className="action-row">
              <button className="primary"><Save size={16} /> Kaydet</button>
              {form.id ? <button type="button" className="danger" onClick={remove}><Trash2 size={16} /> Sil</button> : null}
              <button type="button" onClick={() => setShowEditor(false)}>Kapat</button>
            </div>
          ) : <p className="muted">Bu rol sadece görüntüleyebilir.</p>}
        </form>
      ) : null}
      {!data.games.length ? (
        <p className="muted">Şu an örnek kartlar gösteriliyor. Yeni oyun eklediğinizde gerçek proje verileri listelenir.</p>
      ) : null}
    </section>
  );
}

type PanelProps = {
  data: Bootstrap;
  reload: () => Promise<void>;
  readonly: boolean;
  setError: (error: string) => void;
};

type TasksPanelProps = PanelProps & {
  onMoveTask: (taskId: number, status: TaskStatus) => Promise<void>;
  movingTaskId: number | null;
  openTaskId: number | null;
  onOpenHandled: () => void;
};

function TasksPanel({ data, reload, readonly, setError, onMoveTask, movingTaskId, openTaskId, onOpenHandled }: TasksPanelProps) {
  const kanbanTasks = data.tasks.filter((task) => TASK_STATUSES.includes(task.status));
  const [selectedGameFilter, setSelectedGameFilter] = useState<string>(data.games[0]?.id ? String(data.games[0].id) : "all");
  const [form, setForm] = useState({ ...emptyTask, gameId: data.games[0]?.id ?? 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [priority, setPriority] = useState("Orta");
  const [tags, setTags] = useState("");
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [priorityByTaskId, setPriorityByTaskId] = useState<Record<number, string>>({});
  const selectedProfile = data.profiles.find((profile) => profile.id === form.assignedProfileId);
  const filteredKanbanTasks =
    selectedGameFilter === "all"
      ? kanbanTasks
      : kanbanTasks.filter((task) => task.gameId === Number(selectedGameFilter));

  useEffect(() => {
    if (!data.games.length) {
      setSelectedGameFilter("all");
      return;
    }
    setSelectedGameFilter((current) => {
      if (current === "all") return current;
      const exists = data.games.some((game) => String(game.id) === current);
      return exists ? current : String(data.games[0].id);
    });
  }, [data.games]);

  useEffect(() => {
    const raw = localStorage.getItem("task-priority-map");
    if (!raw) return;
    try {
      setPriorityByTaskId(JSON.parse(raw) as Record<number, string>);
    } catch {
      setPriorityByTaskId({});
    }
  }, []);

  useEffect(() => {
    if (selectedProfile) {
      setForm((current) => ({ ...current, assignedRole: selectedProfile.role }));
    }
  }, [selectedProfile]);

  useEffect(() => {
    if (!openTaskId) return;
    const task = kanbanTasks.find((item) => item.id === openTaskId);
    if (task) {
      setForm({
        ...task,
        gameId: task.gameId,
        assignedProfileId: task.assignedProfileId,
        assignedRole: task.assignedRole,
        blockedReason: task.blockedReason ?? "",
        description: task.description ?? "",
        estimatedDuration: task.estimatedDuration ?? "",
        deadline: task.deadline ?? ""
      });
      setPriority(priorityByTaskId[task.id] ?? "Orta");
      setTags("");
      setDrawerOpen(true);
      void fetch(`/api/tasks/comments?taskId=${task.id}`).then(async (response) => {
        if (response.ok) {
          const payload = (await response.json()) as { comments: TaskComment[] };
          setComments(payload.comments);
        }
      });
    }
    onOpenHandled();
  }, [openTaskId, kanbanTasks, onOpenHandled, priorityByTaskId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Görev başlığı zorunludur.");
      return;
    }
    await mutate(setError, async () => {
      const response = await fetch("/api/tasks", {
        method: form.id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form)
      });
      if (!response.ok) throw new Error("Görev kaydedilemedi");
      setForm({ ...emptyTask, gameId: data.games[0]?.id ?? 0 });
      setDrawerOpen(false);
      await reload();
    });
  }
  async function remove() {
    if (!form.id) return;
    await mutate(setError, async () => {
      const response = await fetch(`/api/tasks?id=${form.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Görev silinemedi");
      setForm({ ...emptyTask, gameId: data.games[0]?.id ?? 0 });
      setDrawerOpen(false);
      await reload();
    });
  }

  function openNewTaskDrawer() {
    setForm({ ...emptyTask, gameId: data.games[0]?.id ?? 0 });
    setPriority("Orta");
    setTags("");
    setComments([]);
    setCommentText("");
    setDrawerOpen(true);
  }

  async function openTaskDrawer(task: Task) {
    setForm({
      ...task,
      gameId: task.gameId,
      assignedProfileId: task.assignedProfileId,
      assignedRole: task.assignedRole,
      blockedReason: task.blockedReason ?? "",
      description: task.description ?? "",
      estimatedDuration: task.estimatedDuration ?? "",
      deadline: task.deadline ?? ""
    });
    setPriority(priorityByTaskId[task.id] ?? "Orta");
    setTags("");
    setDrawerOpen(true);
    const response = await fetch(`/api/tasks/comments?taskId=${task.id}`);
    if (response.ok) {
      const payload = (await response.json()) as { comments: TaskComment[] };
      setComments(payload.comments);
    }
  }

  async function persistTask(next: typeof form) {
    if (!next.id) return;
    await mutate(setError, async () => {
      const response = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next)
      });
      if (!response.ok) throw new Error("Görev güncellenemedi");
      await reload();
    });
  }

  function updatePriority(taskId: number, value: string) {
    const next = { ...priorityByTaskId, [taskId]: value };
    setPriorityByTaskId(next);
    localStorage.setItem("task-priority-map", JSON.stringify(next));
  }

  async function addComment() {
    if (!form.id || !commentText.trim()) return;
    await mutate(setError, async () => {
      const response = await fetch("/api/tasks/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ taskId: form.id, note: commentText.trim() })
      });
      if (!response.ok) throw new Error("Yorum kaydedilemedi");
      setCommentText("");
      const refresh = await fetch(`/api/tasks/comments?taskId=${form.id}`);
      if (refresh.ok) {
        const payload = (await refresh.json()) as { comments: TaskComment[] };
        setComments(payload.comments);
      }
    });
  }

  return (
    <>
      <section className="tasks-board-screen">
        <div className="section-head">
          <div className="tasks-head-block">
            <h3 className="page-title">Görev Panosu</h3>
            <label className="game-filter">
              <Gamepad2 size={14} />
              <select value={selectedGameFilter} onChange={(event) => setSelectedGameFilter(event.target.value)}>
                <option value="all">Tüm Oyunlar</option>
                {data.games.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!readonly ? (
            <button className="primary" type="button" onClick={openNewTaskDrawer}>
              <Plus size={16} /> Yeni görev
            </button>
          ) : null}
        </div>
        <Kanban
          tasks={filteredKanbanTasks}
          profiles={data.profiles}
          defaultGameId={data.games[0]?.id ?? 0}
          selectedGameId={selectedGameFilter === "all" ? null : Number(selectedGameFilter)}
          games={data.games}
          isRefreshing={false}
          readonly={readonly}
          onMove={onMoveTask}
          movingTaskId={movingTaskId}
          onPick={openTaskDrawer}
        />
      </section>
      {drawerOpen ? (
        <div className="drawer-shell" role="dialog" aria-modal="true">
          <button className="drawer-backdrop" type="button" onClick={() => setDrawerOpen(false)} aria-label="Paneli kapat" />
          <aside className="drawer-panel">
            <div className="drawer-head">
              <h3>{form.id ? "Görev düzenle" : "Yeni görev"}</h3>
              <button type="button" onClick={() => setDrawerOpen(false)}>Kapat</button>
            </div>
            <form className="editor" onSubmit={save}>
              <label>
                Görev başlığı
                <input
                  disabled={readonly}
                  required
                  placeholder="Örn. Core loop polish"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  onBlur={() => void persistTask(form)}
                />
              </label>
              <textarea disabled={readonly} placeholder="Bu görev için henüz bir açıklama girilmedi..." value={form.description ?? ""} onChange={(event) => setForm({ ...form, description: event.target.value })} onBlur={() => void persistTask(form)} />
              <aside className="task-settings-sidebar">
                <h4>Ayarlar</h4>
                <label>
                  Öncelik
                  <select
                    disabled={readonly}
                    value={priority}
                    className={`priority-select priority-${priority.toLowerCase()}`}
                    onChange={(event) => {
                      const value = event.target.value;
                      setPriority(value);
                      if (form.id) updatePriority(form.id, value);
                    }}
                  >
                    <option>Kritik</option>
                    <option>Yüksek</option>
                    <option>Orta</option>
                    <option>Düşük</option>
                  </select>
                </label>
                <label>
                  Etiket
                  <input disabled={readonly} placeholder="Örn. Core, UI, Bug" value={tags} onChange={(event) => setTags(event.target.value)} />
                </label>
                <label>
                  Süre
                  <input disabled={readonly} placeholder="Tahmin, örn. 2 gün" value={form.estimatedDuration ?? ""} onChange={(event) => setForm({ ...form, estimatedDuration: event.target.value })} />
                </label>
                <label>
                  Teslim tarihi
                  <input disabled={readonly} type="date" value={form.deadline ?? ""} onChange={(event) => { const next = { ...form, deadline: event.target.value }; setForm(next); void persistTask(next); }} />
                </label>
                <label>
                  Oyun
                  <select disabled={readonly} value={form.gameId} onChange={(event) => setForm({ ...form, gameId: Number(event.target.value) })}>
                    {data.games.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
                  </select>
                </label>
                <label>
                  Atanan
                  <select
                    disabled={readonly}
                    value={form.assignedProfileId ?? ""}
                    onChange={(event) => {
                      const profileId = event.target.value ? Number(event.target.value) : null;
                      const role = data.profiles.find((profile) => profile.id === profileId)?.role ?? form.assignedRole;
                      const next = { ...form, assignedProfileId: profileId, assignedRole: role };
                      setForm(next);
                      void persistTask(next);
                    }}
                  >
                    <option value="">Atanmamış</option>
                    {data.profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.displayName}</option>)}
                  </select>
                </label>
                <label>
                  Rol
                  <select disabled={readonly} value={form.assignedRole} onChange={(event) => setForm({ ...form, assignedRole: event.target.value as UserRole })}>
                    {USER_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                  </select>
                </label>
                <label>
                  Durum
                  <select disabled={readonly} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}>
                    {TASK_STATUSES.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
                {form.status === "Blocked" ? <textarea disabled={readonly} placeholder="Blokaj sebebi" value={form.blockedReason ?? ""} onChange={(event) => setForm({ ...form, blockedReason: event.target.value })} /> : null}
              </aside>
              <section className="comments-panel">
                <h4>Yorumlar</h4>
                {form.id ? (
                  <>
                    <div className="comment-form">
                      <textarea
                        placeholder="Yorum yaz..."
                        value={commentText}
                        onChange={(event) => setCommentText(event.target.value)}
                        disabled={readonly}
                      />
                      {!readonly ? (
                        <button type="button" onClick={() => void addComment()}>
                          Yorumu ekle
                        </button>
                      ) : null}
                    </div>
                    <div className="comment-list">
                      {comments.map((comment) => (
                        <article key={comment.id} className="comment-item">
                          <strong>{comment.actor_name ?? "Ekip üyesi"}</strong>
                          <p>{comment.note}</p>
                          <small>{new Date(comment.created_at).toLocaleString("tr-TR")}</small>
                        </article>
                      ))}
                      {!comments.length ? <p className="muted">Henüz yorum yok.</p> : null}
                    </div>
                  </>
                ) : (
                  <p className="muted">Yorum eklemek için görevi önce kaydedin.</p>
                )}
              </section>
              {!readonly ? (
                <div className="action-row">
                  <button className="primary"><Plus size={16} /> Kaydet</button>
                  {form.id ? <button type="button" className="danger" onClick={remove}><Trash2 size={16} /> Sil</button> : null}
                </div>
              ) : <p className="muted">Bu rol sadece görüntüleyebilir.</p>}
            </form>
          </aside>
        </div>
      ) : null}
    </>
  );
}

function Kanban({
  tasks,
  profiles,
  defaultGameId,
  selectedGameId,
  games,
  isRefreshing,
  readonly,
  onPick,
  onMove,
  movingTaskId
}: {
  tasks: Task[];
  profiles: Profile[];
  defaultGameId: number;
  selectedGameId: number | null;
  games: Game[];
  isRefreshing: boolean;
  readonly: boolean;
  onPick?: (task: Task) => void;
  onMove: (taskId: number, status: TaskStatus) => Promise<void>;
  movingTaskId: number | null;
}) {
  const [liveTasks, setLiveTasks] = useState<Task[]>(tasks);
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [hoverStatus, setHoverStatus] = useState<TaskStatus | null>(null);
  const [dropPulseStatus, setDropPulseStatus] = useState<TaskStatus | null>(null);
  const [mobileActiveStatus, setMobileActiveStatus] = useState<TaskStatus>("To Do");
  const [createStatus, setCreateStatus] = useState<TaskStatus | null>(null);
  const [createTitle, setCreateTitle] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createAssigneeId, setCreateAssigneeId] = useState<number | null>(null);
  const [createGameId, setCreateGameId] = useState<number>(selectedGameId ?? defaultGameId);
  const [createLoading, setCreateLoading] = useState(false);
  const kanbanTasks = liveTasks.filter((task) => TASK_STATUSES.includes(task.status));

  useEffect(() => {
    if (isRefreshing && tasks.length === 0 && liveTasks.length > 0) return;
    setLiveTasks(tasks);
    // Keep the last stable cards rendered while refresh is in progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, isRefreshing]);

  async function dropTo(status: TaskStatus) {
    if (readonly || !draggingTaskId) return;
    setHoverStatus(null);
    await onMove(draggingTaskId, status);
    setDropPulseStatus(status);
    setTimeout(() => setDropPulseStatus((current) => (current === status ? null : current)), 320);
    setDraggingTaskId(null);
  }

  function openCreateModal(status: TaskStatus) {
    setCreateStatus(status);
    setCreateTitle("");
    setCreateDescription("");
    setCreateAssigneeId(null);
    setCreateGameId(selectedGameId ?? defaultGameId);
  }

  function closeCreateModal() {
    setCreateStatus(null);
    setCreateTitle("");
    setCreateDescription("");
    setCreateAssigneeId(null);
  }

  async function createTask() {
    if (!createStatus || readonly || !createGameId || !createTitle.trim()) return;
    const selected = profiles.find((profile) => profile.id === createAssigneeId);
    const assignedRole = selected?.role ?? "developer";
    setCreateLoading(true);
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          gameId: createGameId,
          assignedProfileId: createAssigneeId,
          assignedRole,
          title: createTitle.trim(),
          description: createDescription.trim(),
          estimatedDuration: "",
          deadline: "",
          status: createStatus,
          blockedReason: ""
        })
      });
      if (!response.ok) throw new Error("Görev eklenemedi");
      const refresh = await fetch("/api/tasks", { cache: "no-store" });
      if (refresh.ok) {
        const payload = (await refresh.json()) as { tasks?: Task[] };
        if (payload.tasks) {
          setLiveTasks(payload.tasks);
        }
      }
      closeCreateModal();
    } finally {
      setCreateLoading(false);
    }
  }

  return (
    <div className="kanban-wrapper">
      <div className="kanban-mobile-tabs" role="tablist">
        {TASK_STATUSES.map((status) => {
          const count = kanbanTasks.filter((task) => task.status === status).length;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={mobileActiveStatus === status}
              className={`kanban-mobile-tab ${mobileActiveStatus === status ? "active" : ""}`}
              onClick={() => setMobileActiveStatus(status)}
            >
              <span>{status}</span>
              <span className="count-badge">{count}</span>
            </button>
          );
        })}
      </div>
      <div className="kanban">
        {TASK_STATUSES.map((status) => (
          <div
            className={`column ${hoverStatus === status ? "column-drop" : ""} ${dropPulseStatus === status ? "column-drop-success" : ""} ${mobileActiveStatus === status ? "mobile-active" : "mobile-inactive"}`}
            key={status}
            onDragOver={(event) => {
              if (readonly) return;
              event.preventDefault();
              setHoverStatus(status);
            }}
            onDragLeave={() => setHoverStatus((current) => (current === status ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              void dropTo(status);
            }}
          >
            <h4>{status}</h4>
            {kanbanTasks.filter((task) => task.status === status).map((task) => {
              const assigneeName = task.assignedName ?? ROLE_LABELS[task.assignedRole];
              const initials = assigneeName
                ? assigneeName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? "")
                    .join("")
                : "-";
              return (
                <button
                  className={`task-card ${draggingTaskId === task.id || movingTaskId === task.id ? "task-card-dragging" : ""}`}
                  key={task.id}
                  draggable={!readonly}
                  onDragStart={() => setDraggingTaskId(task.id)}
                  onDragEnd={() => {
                    setDraggingTaskId(null);
                    setHoverStatus(null);
                  }}
                  onClick={() => onPick?.(task)}
                >
                  <div className="task-card-head">
                    <strong>{task.title}</strong>
                    {task.status === "Done" ? <span className="task-done-indicator" aria-label="Tamamlandı">✓</span> : null}
                  </div>
                  <div className="task-progress-mini" aria-hidden="true">
                    <span
                      className="task-progress-mini-fill"
                      style={{
                        width: `${
                          task.status === "To Do"
                            ? 20
                            : task.status === "Doing"
                            ? 55
                            : task.status === "Blocked"
                            ? 45
                            : task.status === "Done"
                            ? 100
                            : task.status === "Approved"
                            ? 100
                            : 0
                        }%`
                      }}
                    />
                  </div>
                  <div className="task-card-footer">
                    <div className="task-card-left">
                      {task.status === "Blocked" ? <span className="task-status-dot task-status-dot-blocked" title="Blocked" /> : null}
                      <span className="task-id">OXO-{task.id}</span>
                      {task.deadline ? (
                        <span className="task-date" title="Teslim tarihi">
                          <CalendarIcon size={10} /> {formatTaskDate(task.deadline)}
                        </span>
                      ) : null}
                    </div>
                    <span className="task-avatar-circle" title={assigneeName} aria-label={assigneeName}>
                      {initials}
                    </span>
                  </div>
                </button>
              );
            })}
            {!readonly ? (
              <button
                type="button"
                className="quick-add-trigger"
                onClick={() => openCreateModal(status)}
              >
                + Görev Ekle
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {createStatus ? (
        <div className="kanban-modal-overlay" role="dialog" aria-modal="true">
          <div className="kanban-modal">
            <div className="kanban-modal-head">
              <h4>{createStatus} sütununa görev ekle</h4>
              <button type="button" onClick={closeCreateModal}>Kapat</button>
            </div>
            <form
              className="kanban-modal-form"
              onSubmit={(event) => {
                event.preventDefault();
                void createTask();
              }}
            >
              <label>
                Görev Başlığı
                <input
                  required
                  value={createTitle}
                  onChange={(event) => setCreateTitle(event.target.value)}
                  placeholder="Örn. Sprint retro hazırlığı"
                />
              </label>
              <label>
                Görev Açıklaması
                <textarea
                  value={createDescription}
                  onChange={(event) => setCreateDescription(event.target.value)}
                  placeholder="Görev detayını yazın"
                />
              </label>
              <label>
                Atanan Kişi
                <select
                  value={createAssigneeId ?? ""}
                  onChange={(event) => setCreateAssigneeId(event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="">Atanmamış</option>
                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.displayName}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                İlgili Oyun
                <select value={createGameId} onChange={(event) => setCreateGameId(Number(event.target.value))}>
                  {games.map((game) => (
                    <option key={game.id} value={game.id}>
                      {game.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="kanban-modal-actions">
                <button type="button" onClick={closeCreateModal}>Vazgeç</button>
                <button className="primary" type="submit" disabled={createLoading}>
                  {createLoading ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MetricsPanel({ data, reload, readonly, setError }: PanelProps) {
  const [editing, setEditing] = useState<MetricRow | null>(data.metrics[0] ?? null);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    await mutate(setError, async () => {
      const response = await fetch("/api/metrics", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...editing, gameId: editing.game_id })
      });
      if (!response.ok) throw new Error("Metrikler kaydedilemedi");
      await reload();
    });
  }

  return (
    <div className="split">
      <section>
        <div className="section-head">
          <h3>Metrik tablosu</h3>
          <a className="button-link" href="/api/export">
            <Download size={16} /> CSV
          </a>
          <a className="button-link" href="/api/export?format=xlsx">
            <Download size={16} /> XLSX
          </a>
        </div>
        <div className="table">
          {data.metrics.map((metric) => (
            <button className="row-button" key={metric.id} onClick={() => setEditing(metric)}>
              <strong>{metric.game_name}</strong>
              <span>CPI {metric.cpi ?? "-"} / D1 {metric.firebase_d1 ?? "-"} / LTV {metric.ltv ?? "-"}</span>
            </button>
          ))}
        </div>
      </section>
      {editing ? (
        <form className="editor" onSubmit={save}>
          <h3>{editing.game_name}</h3>
          <div className="metric-cell-grid">
            {MARKETING_METRIC_KEYS.map((key) => (
              <label key={key} className="metric-cell">
                <span>{key}</span>
                <input disabled={readonly} type="number" step="0.01" value={editing[key] ?? ""} onChange={(event) => setEditing({ ...editing, [key]: event.target.value ? Number(event.target.value) : null })} />
              </label>
            ))}
          </div>
          {!readonly ? <button className="primary"><Save size={16} /> Kaydet</button> : null}
        </form>
      ) : null}
    </div>
  );
}

function PeoplePanel({ data, reload, readonly, setError }: PanelProps) {
  const [form, setForm] = useState(emptyProfile);
  const [showEditor, setShowEditor] = useState(false);
  const profiles = data.profiles.length
    ? data.profiles
    : [
        { id: 7001, email: "", displayName: "Demo Developer", role: "developer" as UserRole, active: true },
        { id: 7002, email: "", displayName: "Lead Designer", role: "game_designer" as UserRole, active: true },
        { id: 7003, email: "", displayName: "Pixel Artist", role: "artist" as UserRole, active: true },
        { id: 7004, email: "", displayName: "Observer One", role: "observer" as UserRole, active: true }
      ];

  function initials(name: string) {
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
  }

  function activeTaskCount(profileId: number) {
    return data.tasks.filter(
      (task) =>
        task.assignedProfileId === profileId &&
        task.status !== "Done" &&
        task.status !== "Approved" &&
        task.status !== "Cancelled"
    ).length;
  }

  const roleDisplay: Record<UserRole, string> = {
    admin: "Yönetici",
    yagiz: "Yönetici",
    observer: "Gözlemci",
    developer: "Geliştirici",
    game_designer: "Tasarımcı",
    artist: "Artist"
  };

  async function save(event: React.FormEvent) {
    event.preventDefault();
    await mutate(setError, async () => {
      const response = await fetch("/api/profiles", {
        method: form.id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form)
      });
      if (!response.ok) throw new Error("Kullanıcı kaydedilemedi");
      setForm(emptyProfile);
      setShowEditor(false);
      await reload();
    });
  }
  return (
    <section>
      <div className="section-head">
        <h3 className="page-title">Ekip Üyeleri</h3>
        {!readonly ? (
          <button
            type="button"
            className="primary"
            onClick={() => {
              setForm(emptyProfile);
              setShowEditor(true);
            }}
          >
            <Plus size={16} /> Üye Ekle
          </button>
        ) : null}
      </div>
      <div className="people-table-wrap">
        <table className="people-table">
          <thead>
            <tr>
              <th>Üye</th>
              <th>Rol</th>
              <th>Aktif Görev</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((profile) => (
              <tr
                key={profile.id}
                onClick={() => {
                  if (!readonly && profile.id < 7000) {
                    setForm({ ...profile, password: "" });
                    setShowEditor(true);
                  }
                }}
              >
                <td>
                  <div className="people-user-cell">
                    <span className="member-avatar">{initials(profile.displayName)}</span>
                    <strong>{profile.displayName}</strong>
                  </div>
                </td>
                <td>{roleDisplay[profile.role] ?? ROLE_LABELS[profile.role]}</td>
                <td>
                  <span className="member-badge">{activeTaskCount(profile.id)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showEditor ? (
        <form className="editor member-editor" onSubmit={save}>
          <h3>{form.id ? "Kullanıcı düzenle" : "Yeni kullanıcı"}</h3>
          {!form.id ? <input disabled={readonly} placeholder="E-posta" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /> : null}
          <input disabled={readonly} placeholder="Ad soyad" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
          <input disabled={readonly} placeholder={form.id ? "Yeni şifre (opsiyonel)" : "Şifre"} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <select disabled={readonly} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}>
            {USER_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
          </select>
          <label className="checkline">
            <input disabled={readonly} type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
            Aktif kullanıcı
          </label>
          {!readonly ? (
            <div className="action-row">
              <button className="primary"><Save size={16} /> Kaydet</button>
              <button type="button" onClick={() => setShowEditor(false)}>Kapat</button>
            </div>
          ) : null}
        </form>
      ) : null}
      {!data.profiles.length ? (
        <p className="muted">Şu an örnek ekip kartları gösteriliyor. Üye eklediğinizde gerçek veriler listelenir.</p>
      ) : null}
    </section>
  );
}

function CalendarPanel({ tasks, games }: { tasks: Task[]; games: Game[] }) {
  type CalendarComment = { id: string; author: string; note: string };
  type CalendarCommentView = CalendarComment & { storeKey: string };
  const calendarRef = useRef<HTMLDivElement | null>(null);
  const [selectedGameFilter, setSelectedGameFilter] = useState<string>(games[0]?.id ? String(games[0].id) : "all");
  const [commentsByGameDate, setCommentsByGameDate] = useState<Record<string, CalendarComment[]>>({
    [`${games[0]?.id ?? "all"}::${new Date().toISOString().slice(0, 10)}`]: [{ id: "seed-1", author: "Yasin (Dev)", note: "Bu tarihe kadar core loop yetişmeli." }]
  });
  const [activeCommentDate, setActiveCommentDate] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState("");
  const [editingComment, setEditingComment] = useState<{ storeKey: string; id: string; text: string } | null>(null);

  useEffect(() => {
    if (!games.length) {
      setSelectedGameFilter("all");
      return;
    }
    setSelectedGameFilter((current) => {
      if (current === "all") return current;
      const exists = games.some((game) => String(game.id) === current);
      return exists ? current : String(games[0].id);
    });
  }, [games]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!calendarRef.current) return;
      if (!calendarRef.current.contains(event.target as Node)) {
        setActiveCommentDate(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const kanbanTasks = tasks.filter((task) => TASK_STATUSES.includes(task.status));
  const filteredTasks =
    selectedGameFilter === "all"
      ? kanbanTasks
      : kanbanTasks.filter((task) => task.gameId === Number(selectedGameFilter));
  const datedTasks = filteredTasks.filter((task) => task.deadline);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const firstWeekday = (monthStart.getDay() + 6) % 7;
  const daysInMonth = monthEnd.getDate();
  const gridCells: Array<{ dateKey: string | null; day: number | null }> = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    gridCells.push({ dateKey: null, day: null });
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), day);
    const dateKey = date.toISOString().slice(0, 10);
    gridCells.push({ dateKey, day });
  }
  while (gridCells.length % 7 !== 0) {
    gridCells.push({ dateKey: null, day: null });
  }

  const tasksByDate = new Map<string, Task[]>();
  for (const task of datedTasks) {
    const key = task.deadline as string;
    const bucket = tasksByDate.get(key) ?? [];
    bucket.push(task);
    tasksByDate.set(key, bucket);
  }

  const weekdays = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cts", "Paz"];
  const monthLabel = now.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  const currentGameKey = selectedGameFilter === "all" ? "all" : selectedGameFilter;

  function commentKey(gameKey: string, dateKey: string) {
    return `${gameKey}::${dateKey}`;
  }

  function commentsForDate(dateKey: string): CalendarCommentView[] {
    if (selectedGameFilter === "all") {
      const merged: CalendarCommentView[] = [];
      for (const key of Object.keys(commentsByGameDate)) {
        if (key.endsWith(`::${dateKey}`)) {
          merged.push(...(commentsByGameDate[key] ?? []).map((comment) => ({ ...comment, storeKey: key })));
        }
      }
      return merged;
    }
    const key = commentKey(currentGameKey, dateKey);
    return (commentsByGameDate[key] ?? []).map((comment) => ({ ...comment, storeKey: key }));
  }

  function addCommentForDate(dateKey: string) {
    const text = newCommentText.trim();
    if (!text) return;
    setCommentsByGameDate((current) => {
      const next = { ...current };
      const key = commentKey(currentGameKey, dateKey);
      const list = next[key] ?? [];
      next[key] = [...list, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, author: "Yönetici", note: text }];
      return next;
    });
    setNewCommentText("");
  }

  function removeComment(storeKey: string, commentId: string) {
    setCommentsByGameDate((current) => {
      const next = { ...current };
      const remaining = (next[storeKey] ?? []).filter((item) => item.id !== commentId);
      if (remaining.length) {
        next[storeKey] = remaining;
      } else {
        delete next[storeKey];
      }
      return next;
    });
    if (editingComment?.id === commentId) {
      setEditingComment(null);
    }
  }

  function saveEditedComment() {
    if (!editingComment) return;
    const text = editingComment.text.trim();
    if (!text) return;
    setCommentsByGameDate((current) => {
      const next = { ...current };
      const list = next[editingComment.storeKey] ?? [];
      next[editingComment.storeKey] = list.map((item) =>
        item.id === editingComment.id ? { ...item, note: text } : item
      );
      return next;
    });
    setEditingComment(null);
  }

  return (
    <section className="calendar-screen" ref={calendarRef}>
      <div className="section-head">
        <div className="tasks-head-block">
          <h3 className="page-title">Takvim</h3>
          <label className="game-filter">
            <Gamepad2 size={14} />
            <select value={selectedGameFilter} onChange={(event) => setSelectedGameFilter(event.target.value)}>
              <option value="all">Tüm Oyunlar</option>
              {games.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <span className="muted month-label">{monthLabel}</span>
      </div>
      <div className="month-grid-head">
        {weekdays.map((weekday) => (
          <div key={weekday} className="month-weekday">{weekday}</div>
        ))}
      </div>
      <div className="month-grid">
        {gridCells.map((cell, index) => {
          const dayTasks = cell.dateKey ? tasksByDate.get(cell.dateKey) ?? [] : [];
          const dayComments = cell.dateKey ? commentsForDate(cell.dateKey) : [];
          const hasComments = Boolean(dayComments.length);
          const isCommentOpen = cell.dateKey ? activeCommentDate === cell.dateKey : false;
          const weekDayIndex = index % 7;
          const popoverAlignRight = weekDayIndex >= 5;
          return (
            <article
              key={`${cell.dateKey ?? "empty"}-${index}`}
              className={`month-day ${cell.day ? "" : "month-day-empty"}`}
              onClick={() => {
                if (!cell.dateKey) return;
                setActiveCommentDate((current) => (current === cell.dateKey ? null : cell.dateKey));
              }}
            >
              {cell.day ? <strong>{cell.day}</strong> : null}
              {cell.dateKey ? (
                <button
                  type="button"
                  className={`calendar-comment-trigger ${hasComments ? "has-comments" : ""}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveCommentDate((current) => (current === cell.dateKey ? null : cell.dateKey));
                    setNewCommentText("");
                  }}
                  aria-label="Gün yorumları"
                >
                  <MessageSquare size={12} />
                </button>
              ) : null}
              <div className="day-badges">
                {dayTasks.slice(0, 3).map((task) => (
                  <span key={task.id} className={`day-badge day-badge-${task.status.replace(/\s+/g, "-").toLowerCase()}`}>
                    {task.title}
                  </span>
                ))}
                {dayTasks.length > 3 ? <span className="day-badge day-badge-more">+{dayTasks.length - 3}</span> : null}
              </div>
              {cell.dateKey && isCommentOpen ? (
                <div className={`calendar-comment-popover ${popoverAlignRight ? "align-right" : "align-left"}`} onClick={(event) => event.stopPropagation()}>
                  <h4>Gün Notları</h4>
                  <div className="calendar-comment-list">
                    {dayComments.map((comment, commentIndex) => (
                      <article key={`${cell.dateKey}-${comment.id}-${commentIndex}`} className="calendar-comment-item">
                        {editingComment?.id === comment.id && editingComment.storeKey === comment.storeKey ? (
                          <div className="calendar-comment-edit">
                            <input
                              value={editingComment.text}
                              onChange={(event) => setEditingComment({ ...editingComment, text: event.target.value })}
                            />
                            <div className="calendar-comment-edit-actions">
                              <button type="button" onClick={saveEditedComment}>Kaydet</button>
                              <button type="button" onClick={() => setEditingComment(null)}>Vazgeç</button>
                            </div>
                          </div>
                        ) : (
                          <div className="calendar-comment-row">
                            <div>
                              <strong>{comment.author}:</strong> <span>{comment.note}</span>
                            </div>
                            <div className="calendar-comment-row-actions">
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => setEditingComment({ storeKey: comment.storeKey, id: comment.id, text: comment.note })}
                                aria-label="Yorumu düzenle"
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                onClick={() => removeComment(comment.storeKey, comment.id)}
                                aria-label="Yorumu sil"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    ))}
                    {!dayComments.length ? <p className="muted">Henüz yorum yok.</p> : null}
                  </div>
                  <div className="calendar-comment-form">
                    <input
                      value={newCommentText}
                      onChange={(event) => setNewCommentText(event.target.value)}
                      placeholder="Yeni yorum yazın"
                    />
                    <button type="button" onClick={() => addCommentForDate(cell.dateKey as string)}>
                      Gönder
                    </button>
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      {!datedTasks.length ? <p className="muted">Teslim tarihi olan görev bulunmuyor.</p> : null}
    </section>
  );
}

function ProductivityPanel({ data }: { data: Bootstrap }) {
  const totalCompletedWithDeadline = data.productivity.reduce((sum, row) => sum + row.completedWithDeadline, 0);
  const totalCompletedOnTime = data.productivity.reduce((sum, row) => sum + row.completedOnTime, 0);
  const overallSuccess = totalCompletedWithDeadline
    ? Math.round((totalCompletedOnTime / totalCompletedWithDeadline) * 1000) / 10
    : 0;
  const activeBlocked = data.tasks.filter((task) => task.status === "Blocked").length;

  return (
    <section>
      <h3>Deadline başarısı</h3>
      <div className="overview-grid report-grid">
        <MetricTile label="Deadline'li tamamlanan" value={totalCompletedWithDeadline} />
        <MetricTile label="Zamanında tamamlanan" value={totalCompletedOnTime} />
        <MetricTile label="Genel başarı %" value={Number(overallSuccess.toFixed(1))} />
        <MetricTile label="Aktif blocked" value={activeBlocked} />
      </div>
      <div className="productivity">
        {data.productivity.map((row) => (
          <article key={`${row.profileId}-${row.role}`} className="progress-row">
            <div>
              <strong>{row.displayName}</strong>
              <span>{ROLE_LABELS[row.role]}</span>
            </div>
            <div className="bar"><span style={{ width: `${row.successPercentage}%` }} /></div>
            <b>{row.successPercentage}%</b>
          </article>
        ))}
        {!data.productivity.length ? <p className="muted">Deadline ile tamamlanan görev henüz yok.</p> : null}
      </div>
    </section>
  );
}

async function mutate(setError: (error: string) => void, action: () => Promise<void>) {
  setError("");
  try {
    await action();
  } catch (error) {
    setError(error instanceof Error ? error.message : "İşlem tamamlanamadı");
  }
}


