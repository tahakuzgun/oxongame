import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { ROLE_LABELS, shouldOpenTasks, type Game, type Profile, type Task, type UserRole } from "@oxongames/shared";

declare const process: { env: { EXPO_PUBLIC_API_BASE_URL?: string } };

type MetricRow = {
  game_id: number;
  game_name: string;
  cpi: number | null;
  firebase_d1: number | null;
  ltv: number | null;
};

type ProductivityRow = {
  displayName: string;
  role: UserRole;
  completedWithDeadline: number;
  completedOnTime: number;
  successPercentage: number;
};

type Bootstrap = {
  profiles: Profile[];
  games: Game[];
  tasks: Task[];
  metrics: MetricRow[];
  productivity: ProductivityRow[];
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ? "http://localhost:3000";
const tabs = ["Oyunlar", "Doing", "Metrikler", "Verimlilik"] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("Oyunlar");
  const [data, setData] = useState<Bootstrap | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("admin@oxon.local");
  const [password, setPassword] = useState("admin123");

  async function loadData() {
    return fetch(`${apiBaseUrl}/api/bootstrap`, { credentials: "include" })
      .then((response) => {
        if (!response.ok) throw new Error("Giriş gerekli.");
        return response.json();
      })
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }

  useEffect(() => {
    loadData();
  }, []);

  async function login() {
    setError("");
    const response = await fetch(`${apiBaseUrl}/api/login`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    if (!response.ok) {
      setError("Giriş yapılamadı.");
      return;
    }
    await loadData();
  }

  const selectedGame = data?.games.find((game) => game.id === selectedGameId) ? null;
  const gameTasks = data?.tasks.filter((task) => task.gameId === selectedGameId && !["Done", "Approved", "Cancelled"].includes(task.status)) ? [];
  const gameMetric = data?.metrics.find((metric) => metric.game_id === selectedGameId) ? null;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.eyebrow}>OxonGames</Text>
        <Text style={styles.title}>Takip ekranı</Text>
      </View>
      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tab, activeTab === tab && styles.activeTab]}>
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!data ? (
          <View style={styles.loginBox}>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" placeholder="E-posta" />
            <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Şifre" secureTextEntry />
            <Pressable style={styles.loginButton} onPress={login}>
              <Text style={styles.loginButtonText}>Giriş yap</Text>
            </Pressable>
          </View>
        ) : null}
        {data && activeTab === "Oyunlar" ? (
          <>
            {data.games.map((game) => (
              <Pressable key={game.id} style={styles.card} onPress={() => setSelectedGameId(game.id)}>
                <Text style={styles.cardTitle}>{game.name}</Text>
                <Text style={styles.status}>{game.status}</Text>
              </Pressable>
            ))}
            {selectedGame ? (
              <View style={styles.detail}>
                <Text style={styles.sectionTitle}>{selectedGame.name}</Text>
                {shouldOpenTasks(selectedGame.status) ? (
                  gameTasks.map((task) => <TaskLine key={task.id} task={task} />)
                ) : (
                  <Text>CPI {gameMetric?.cpi ? "-"} / D1 {gameMetric?.firebase_d1 ? "-"} / LTV {gameMetric?.ltv ? "-"}</Text>
                )}
              </View>
            ) : null}
          </>
        ) : null}
        {data && activeTab === "Doing" ? data.tasks.filter((task) => task.status === "Doing").map((task) => <TaskLine key={task.id} task={task} />) : null}
        {data && activeTab === "Metrikler" ? data.metrics.map((metric) => (
          <View key={metric.game_id} style={styles.card}>
            <Text style={styles.cardTitle}>{metric.game_name}</Text>
            <Text>CPI {metric.cpi ? "-"} / D1 {metric.firebase_d1 ? "-"} / LTV {metric.ltv ? "-"}</Text>
          </View>
        )) : null}
        {data && activeTab === "Verimlilik" ? data.productivity.map((row) => (
          <View key={`${row.displayName}-${row.role}`} style={styles.card}>
            <Text style={styles.cardTitle}>{row.displayName}</Text>
            <Text>{ROLE_LABELS[row.role]} / %{row.successPercentage}</Text>
          </View>
        )) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function TaskLine({ task }: { task: Task }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{task.title}</Text>
      <Text>{task.assignedName ? ROLE_LABELS[task.assignedRole]} / {task.gameName}</Text>
      <Text>Deadline: {task.deadline ? "-"} / Tahmin: {task.estimatedDuration ? "-"}</Text>
      <Text style={styles.status}>{task.status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#f5f7ef"
  },
  header: {
    padding: 20,
    paddingBottom: 8
  },
  eyebrow: {
    color: "#d25d34",
    fontWeight: "800",
    fontSize: 12
  },
  title: {
    fontSize: 34,
    fontWeight: "900",
    color: "#162019"
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 12
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d9e1d9",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff"
  },
  activeTab: {
    backgroundColor: "#0d7b67",
    borderColor: "#0d7b67"
  },
  tabText: {
    fontSize: 12,
    color: "#162019",
    fontWeight: "800"
  },
  activeTabText: {
    color: "#ffffff"
  },
  content: {
    padding: 14,
    gap: 10
  },
  card: {
    backgroundColor: "#ffffff",
    borderColor: "#d9e1d9",
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    gap: 6
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#162019"
  },
  status: {
    color: "#0d7b67",
    fontWeight: "900"
  },
  detail: {
    padding: 14,
    gap: 10,
    borderRadius: 8,
    backgroundColor: "#eaf1e9"
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "900"
  },
  error: {
    color: "#b42318",
    fontWeight: "800"
  },
  loginBox: {
    gap: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d9e1d9",
    borderRadius: 8,
    padding: 14
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: "#d9e1d9",
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff"
  },
  loginButton: {
    minHeight: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0d7b67"
  },
  loginButtonText: {
    color: "#ffffff",
    fontWeight: "900"
  }
});
