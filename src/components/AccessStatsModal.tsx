import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import {BarChart3, Loader2, LogIn, LogOut, RefreshCw, X} from 'lucide-react';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';

interface AccessStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface VisitRecord {
  id: string;
  dateKey: string;
  deviceType: 'mobile' | 'desktop';
  isStandalone: boolean;
  createdAt: Date | null;
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLast7DateKeys(): string[] {
  const keys: string[] = [];
  const base = new Date();
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    keys.push(`${y}-${m}-${d}`);
  }
  return keys;
}

function formatDayShort(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

function formatTimestamp(date: Date | null): string {
  if (!date) return 'agora';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const AccessStatsModal: React.FC<AccessStatsModalProps> = ({isOpen, onClose}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [totalVisits, setTotalVisits] = useState<number>(0);
  const [recentVisits, setRecentVisits] = useState<VisitRecord[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isVerifiedAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const fetchStats = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    setLoading(true);
    setError(null);

    const path = 'visit_events';
    try {
      const visitsRef = collection(db, path);
      const countSnapshot = await getCountFromServer(visitsRef);
      setTotalVisits(countSnapshot.data().count);

      const recentQuery = query(visitsRef, orderBy('createdAt', 'desc'), limit(200));
      const snap = await getDocs(recentQuery);
      const rows: VisitRecord[] = snap.docs.map((docSnap) => {
        const data = docSnap.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: docSnap.id,
          dateKey: typeof data.dateKey === 'string' ? data.dateKey : '',
          deviceType: data.deviceType === 'mobile' ? 'mobile' : 'desktop',
          isStandalone: Boolean(data.isStandalone),
          createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
        };
      });
      setRecentVisits(rows);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        setError(
          'Não foi possível carregar os acessos agora. Verifique sua conexão e tente novamente.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [isVerifiedAdmin]);

  useEffect(() => {
    if (isOpen && authReady && isVerifiedAdmin) {
      void fetchStats();
    }
  }, [isOpen, authReady, isVerifiedAdmin, fetchStats]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setError('Não foi possível concluir o login com o Google. Tente novamente.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRecentVisits([]);
    setTotalVisits(0);
  };

  const statsSummary = useMemo(() => {
    const todayKey = getTodayKey();
    const todayCount = recentVisits.filter((v) => v.dateKey === todayKey).length;
    const mobileCount = recentVisits.filter((v) => v.deviceType === 'mobile').length;
    const standaloneCount = recentVisits.filter((v) => v.isStandalone).length;

    const last7Keys = getLast7DateKeys();
    const countsByDay = new Map<string, number>();
    last7Keys.forEach((k) => countsByDay.set(k, 0));
    recentVisits.forEach((v) => {
      if (countsByDay.has(v.dateKey)) {
        countsByDay.set(v.dateKey, (countsByDay.get(v.dateKey) ?? 0) + 1);
      }
    });

    const dailySeries = last7Keys.map((dateKey) => ({
      dateKey,
      label: formatDayShort(dateKey),
      count: countsByDay.get(dateKey) ?? 0,
    }));
    const maxDaily = Math.max(1, ...dailySeries.map((d) => d.count));

    return {
      todayCount,
      mobileCount,
      desktopCount: Math.max(0, recentVisits.length - mobileCount),
      standaloneCount,
      browserCount: Math.max(0, recentVisits.length - standaloneCount),
      dailySeries,
      maxDaily,
    };
  }, [recentVisits]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-stats-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#DDD9CE] bg-[#FBFAF7] text-[#1E2026] shadow-xl dark:border-[#2E333E] dark:bg-[#20232A] dark:text-[#E6E8EC]">
        <header className="flex items-center justify-between gap-4 border-b border-[#E5E2D9] px-5 py-4 dark:border-[#2E333E]">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#527264] dark:text-[#86B09E]" aria-hidden="true" />
            <h2 id="access-stats-title" className="text-base font-semibold">
              Painel de Acessos
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de acessos"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#575B66] transition-colors hover:bg-[#ECEAE2] hover:text-[#1E2026] dark:text-[#9CA3AF] dark:hover:bg-[#262A33] dark:hover:text-[#E6E8EC]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!authReady && (
            <div className="flex items-center gap-2.5 py-6 text-sm text-[#575B66] dark:text-[#9CA3AF]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Verificando acesso...</span>
            </div>
          )}

          {authReady && !user && (
            <div className="space-y-4 py-2">
              <p className="text-sm leading-relaxed text-[#4B4F5A] dark:text-[#B8BEC9]">
                Este painel exibe a contagem anônima de acessos do <strong>Espectro Adulto</strong>{' '}
                e é restrito à conta criadora do aplicativo. Os visitantes comuns nunca precisam
                fazer login.
              </p>

              {error && (
                <p className="rounded-xl border border-[#C9A26B]/40 bg-[#C9A26B]/10 px-4 py-3 text-xs text-[#6E4F22] dark:text-[#E8CFA6]">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={signingIn}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#5C7AEA] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4D6BD9] disabled:opacity-50"
              >
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>Entrar com conta Google</span>
              </button>
            </div>
          )}

          {authReady && user && !isVerifiedAdmin && (
            <div className="space-y-4 py-2">
              <p className="text-sm leading-relaxed text-[#4B4F5A] dark:text-[#B8BEC9]">
                A conta conectada ({user.email}) não tem permissão para visualizar as estatísticas
                de acesso deste aplicativo.
              </p>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DDD9CE] px-4 py-2 text-sm font-medium text-[#1E2026] hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:text-[#E6E8EC] dark:hover:bg-[#262A33]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair desta conta</span>
              </button>
            </div>
          )}

          {authReady && isVerifiedAdmin && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#575B66] dark:text-[#9CA3AF]">
                <span>Conectado como {user?.email}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void fetchStats()}
                    disabled={loading}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DDD9CE] px-3 py-1 text-xs font-medium text-[#1E2026] hover:bg-[#ECEAE2] dark:border-[#2E333E] dark:text-[#E6E8EC] dark:hover:bg-[#262A33]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Atualizar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DDD9CE] px-3 py-1 text-xs font-medium text-[#575B66] hover:text-[#1E2026] dark:border-[#2E333E] dark:text-[#9CA3AF] dark:hover:text-[#E6E8EC]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sair</span>
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-[#C9A26B]/40 bg-[#C9A26B]/10 px-4 py-3 text-xs text-[#6E4F22] dark:text-[#E8CFA6]">
                  {error}
                </p>
              )}

              {/* Resumo numérico */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E5E2D9] bg-[#F4F3EE] p-4 dark:border-[#2E333E] dark:bg-[#181A1F]">
                  <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">
                    Total de acessos
                  </span>
                  <p className="mt-1 text-3xl font-semibold tabular-nums text-[#1E2026] dark:text-[#F3F4F6]">
                    {loading ? '—' : totalVisits}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E2D9] bg-[#F4F3EE] p-4 dark:border-[#2E333E] dark:bg-[#181A1F]">
                  <span className="text-xs text-[#575B66] dark:text-[#9CA3AF]">Acessos hoje</span>
                  <p className="mt-1 text-3xl font-semibold tabular-nums text-[#527264] dark:text-[#86B09E]">
                    {loading ? '—' : statsSummary.todayCount}
                  </p>
                </div>
              </div>

              {/* Últimos 7 dias */}
              <div className="rounded-xl border border-[#E5E2D9] bg-[#F4F3EE] p-4 dark:border-[#2E333E] dark:bg-[#181A1F]">
                <h3 className="text-xs font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
                  Últimos 7 dias
                </h3>
                <div className="mt-4 grid grid-cols-7 items-end gap-2 h-28">
                  {statsSummary.dailySeries.map((day) => {
                    const heightPct = Math.max(8, Math.round((day.count / statsSummary.maxDaily) * 100));
                    return (
                      <div key={day.dateKey} className="flex h-full flex-col items-center justify-end gap-1.5">
                        <span className="text-[11px] tabular-nums text-[#575B66] dark:text-[#9CA3AF]">
                          {day.count}
                        </span>
                        <div className="flex w-full flex-1 items-end">
                          <div
                            className="w-full rounded-t-md bg-[#6B9080] transition-all"
                            style={{height: `${day.count === 0 ? 4 : heightPct}%`}}
                          />
                        </div>
                        <span className="text-[10px] tabular-nums text-[#787D8A]">{day.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dispositivo e Modo */}
              {recentVisits.length > 0 && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[#E5E2D9] bg-[#F4F3EE] p-3.5 dark:border-[#2E333E] dark:bg-[#181A1F]">
                    <span className="text-[#575B66] dark:text-[#9CA3AF]">Dispositivo (recentes)</span>
                    <p className="mt-1.5 font-medium tabular-nums text-[#1E2026] dark:text-[#E6E8EC]">
                      Celular: {statsSummary.mobileCount} · Desktop: {statsSummary.desktopCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5E2D9] bg-[#F4F3EE] p-3.5 dark:border-[#2E333E] dark:bg-[#181A1F]">
                    <span className="text-[#575B66] dark:text-[#9CA3AF]">Abertura (recentes)</span>
                    <p className="mt-1.5 font-medium tabular-nums text-[#1E2026] dark:text-[#E6E8EC]">
                      App: {statsSummary.standaloneCount} · Site: {statsSummary.browserCount}
                    </p>
                  </div>
                </div>
              )}

              {/* Lista dos últimos registros */}
              {recentVisits.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#1E2026] dark:text-[#E6E8EC]">
                    Últimas sessões anônimas
                  </h3>
                  <ul className="mt-2 divide-y divide-[#E5E2D9] text-xs dark:divide-[#2E333E]">
                    {recentVisits.slice(0, 8).map((v) => (
                      <li key={v.id} className="flex items-center justify-between py-2 text-[#4B4F5A] dark:text-[#B8BEC9]">
                        <span className="tabular-nums">{formatTimestamp(v.createdAt)}</span>
                        <span>
                          {v.deviceType === 'mobile' ? 'Celular' : 'Computador'} ·{' '}
                          {v.isStandalone ? 'App instalado' : 'Navegador'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
