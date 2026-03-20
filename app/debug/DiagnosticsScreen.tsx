import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, SafeAreaView,
} from 'react-native';
import { SERVERS } from '../../config/servers';
import { authApi } from '../../services/api/auth';
import { colors, radius } from '../../constants/theme';
import { ServerIcon, CheckCircleIcon, WarningIcon, InfoIcon, GlobeIcon } from '../../components/common/Icons';

interface LogEntry {
  time: string;
  type: 'info' | 'success' | 'error';
  message: string;
}

function LogIcon({ type }: { type: LogEntry['type'] }) {
  if (type === 'success') return <CheckCircleIcon size={14} color={colors.success} />;
  if (type === 'error') return <WarningIcon size={14} color={colors.error} />;
  return <InfoIcon size={14} color={colors.info} />;
}

export default function DiagnosticsScreen() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const time = new Date().toLocaleTimeString('ru-RU');
    setLogs((prev) => [...prev, { time, type, message }]);
  };

  const runDiagnostics = async () => {
    setLogs([]);
    setIsRunning(true);
    addLog('Запуск диагностики...', 'info');

    for (const server of SERVERS) {
      addLog(`Проверяем ${server.name}: ${server.apiBase}`, 'info');
      try {
        const healthUrl = server.apiBase.replace('/api/v1', '') + '/health';
        addLog(`GET ${healthUrl}`, 'info');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(healthUrl, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          addLog(`${server.name} доступен (${res.status})`, 'success');
        } else {
          addLog(`${server.name} вернул ${res.status}`, 'error');
        }
      } catch (e: any) {
        addLog(`${server.name} недоступен: ${e?.message ?? 'timeout'}`, 'error');
      }
    }

    addLog('Проверяем /auth/login/access-token...', 'info');
    try {
      await authApi.login({ username: '__test__', password: '__test__' });
      addLog('Login endpoint отвечает', 'success');
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401 || status === 422 || status === 400) {
        addLog(`Login работает (${status} — ожидаемо)`, 'success');
      } else if (!status) {
        addLog(`Нет ответа: ${e?.message}`, 'error');
      } else {
        addLog(`Login вернул ${status}`, 'error');
      }
    }

    addLog('Диагностика завершена', 'success');
    setIsRunning(false);
  };

  const getLogColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'success': return colors.success;
      case 'error': return colors.error;
      default: return colors.textMuted;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <ServerIcon size={20} color={colors.primary} />
        <Text style={styles.title}>Диагностика серверов</Text>
      </View>

      <View style={styles.serversCard}>
        {SERVERS.map((s) => (
          <View key={s.name} style={styles.serverRow}>
            <View style={styles.serverIconWrap}>
              <GlobeIcon size={14} color={colors.primary} />
            </View>
            <View style={styles.serverBadge}>
              <Text style={styles.serverBadgeText}>{s.name}</Text>
            </View>
            <Text style={styles.serverUrl} numberOfLines={1}>{s.apiBase}</Text>
          </View>
        ))}
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.btn, isRunning && styles.btnDisabled]}
          onPress={runDiagnostics}
          disabled={isRunning}
        >
          {isRunning
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={styles.btnText}>Запустить проверку</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={styles.clearBtn} onPress={() => setLogs([])}>
          <Text style={styles.clearBtnText}>Очистить</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.logContainer} showsVerticalScrollIndicator={false}>
        {logs.length === 0 && (
          <Text style={styles.emptyLog}>Нажмите «Запустить проверку»</Text>
        )}
        {logs.map((log, idx) => (
          <View key={idx} style={styles.logRow}>
            <LogIcon type={log.type} />
            <Text style={styles.logTime}>{log.time}</Text>
            <Text style={[styles.logMsg, { color: getLogColor(log.type) }]}>
              {log.message}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 16,
  },
  title: {
    fontSize: 20, fontWeight: '700', color: colors.textPrimary,
  },
  serversCard: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg, padding: 14,
    marginBottom: 14, borderWidth: 1, borderColor: colors.border,
  },
  serverRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8,
  },
  serverIconWrap: {
    width: 24, height: 24, borderRadius: 6,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center', justifyContent: 'center',
  },
  serverBadge: {
    backgroundColor: colors.primary,
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  serverBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  serverUrl: { color: colors.textSecondary, fontSize: 12, flex: 1 },

  btnRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  btn: {
    flex: 1, backgroundColor: colors.primary,
    borderRadius: radius.md, paddingVertical: 14,
    alignItems: 'center', flexDirection: 'row',
    justifyContent: 'center', gap: 8,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  clearBtn: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md, paddingVertical: 14,
    paddingHorizontal: 16, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  clearBtnText: { color: colors.textSecondary, fontSize: 15 },

  logContainer: {
    flex: 1, backgroundColor: colors.bgCard,
    borderRadius: radius.md, padding: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  emptyLog: {
    color: colors.textMuted, textAlign: 'center', marginTop: 20, fontSize: 14,
  },
  logRow: {
    marginBottom: 6, flexDirection: 'row',
    alignItems: 'flex-start', gap: 6, flexWrap: 'wrap',
  },
  logTime: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  logMsg: { fontSize: 12, flex: 1, flexWrap: 'wrap' },
});