import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { BtLink, isBluetoothAvailable, scan as btScan, stopScan, type ScannedDevice } from '@/bluetooth/BluetoothService';
import { DEFAULT_JOINTS, clampAngle, homeAngles, type JointAngles, type JointConfig, type JointId } from '@/lib/joints';
import { cmdHome, cmdPose, cmdServo, cmdSpeed, parsePos } from '@/lib/protocol';

export type ConnStatus = 'disconnected' | 'scanning' | 'connecting' | 'connected' | 'demo';
export type LogEntry = { id: number; dir: 'tx' | 'rx' | 'sys'; text: string; t: number };
export type Pose = { id: string; name: string; angles: JointAngles; createdAt: number };

type RobotState = {
  joints: JointConfig[];
  angles: JointAngles;
  speed: number;
  liveMode: boolean;
  status: ConnStatus;
  deviceName: string | null;
  devices: ScannedDevice[];
  btAvailable: boolean;
  poses: Pose[];
  log: LogEntry[];
  playingPoseId: string | null;
  isPlaying: boolean;

  scan: () => Promise<void>;
  connect: (d: ScannedDevice) => Promise<void>;
  disconnect: () => Promise<void>;
  startDemo: () => void;
  setAngle: (id: JointId, v: number) => void;
  applyPose: (angles?: JointAngles) => void;
  goHome: () => void;
  setSpeed: (v: number) => void;
  setLiveMode: (v: boolean) => void;
  updateJoint: (id: JointId, patch: Partial<JointConfig>) => void;
  resetJoints: () => void;
  savePose: (name?: string) => void;
  deletePose: (id: string) => void;
  renamePose: (id: string, name: string) => void;
  movePose: (id: string, dir: -1 | 1) => void;
  importPoses: (json: string) => number;
  exportPoses: () => string;
  play: (opts: { delayMs: number; loop: boolean }) => void;
  stop: () => void;
  sendRaw: (line: string) => void;
  clearLog: () => void;
};

const Ctx = createContext<RobotState | null>(null);
const STORE_KEY = 'roboarm/v1';
const SEND_INTERVAL_MS = 50; // canlı modda servo komutları en fazla 20 Hz

export function RobotProvider({ children }: { children: ReactNode }) {
  const [joints, setJoints] = useState<JointConfig[]>(DEFAULT_JOINTS);
  const [angles, setAngles] = useState<JointAngles>(() => homeAngles(DEFAULT_JOINTS));
  const [speed, setSpeedState] = useState(60);
  const [liveMode, setLiveMode] = useState(true);
  const [status, setStatus] = useState<ConnStatus>('disconnected');
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [devices, setDevices] = useState<ScannedDevice[]>([]);
  const [poses, setPoses] = useState<Pose[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [playingPoseId, setPlayingPoseId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const logId = useRef(0);
  const pending = useRef(new Map<number, number>());
  const playToken = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const jointsRef = useRef(joints);
  jointsRef.current = joints;

  const addLog = useCallback((dir: LogEntry['dir'], text: string) => {
    setLog((l) => [...l.slice(-299), { id: ++logId.current, dir, text, t: Date.now() }]);
  }, []);

  const link = useMemo(
    () =>
      new BtLink(
        (line) => {
          addLog('rx', line);
          const pos = parsePos(line);
          if (pos) {
            setAngles((a) => {
              const next = { ...a };
              for (const j of jointsRef.current) if (pos[j.channel] >= 0) next[j.id] = pos[j.channel];
              return next;
            });
          }
        },
        () => {
          setStatus('disconnected');
          setDeviceName(null);
          addLog('sys', 'Bağlantı koptu');
        },
      ),
    [addLog],
  );

  const send = useCallback(
    (line: string) => {
      const s = statusRef.current;
      if (s === 'connected') {
        link.write(line);
        addLog('tx', line);
      } else if (s === 'demo') {
        addLog('tx', line);
        setTimeout(() => addLog('rx', 'OK'), 40);
      }
    },
    [link, addLog],
  );

  // Kayıtlı ayarları yükle / kaydet
  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY)
      .then((raw) => {
        if (!raw) return;
        const d = JSON.parse(raw);
        if (Array.isArray(d.joints)) {
          const merged = DEFAULT_JOINTS.map((def) => ({ ...def, ...d.joints.find((j: JointConfig) => j.id === def.id) }));
          setJoints(merged);
          setAngles(homeAngles(merged));
        }
        if (Array.isArray(d.poses)) setPoses(d.poses);
        if (typeof d.speed === 'number') setSpeedState(d.speed);
        if (typeof d.liveMode === 'boolean') setLiveMode(d.liveMode);
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORE_KEY, JSON.stringify({ joints, poses, speed, liveMode })).catch(() => undefined);
  }, [loaded, joints, poses, speed, liveMode]);

  // Canlı mod: biriken servo değerlerini sabit aralıkla gönder
  useEffect(() => {
    const t = setInterval(() => {
      if (pending.current.size === 0) return;
      for (const [ch, v] of pending.current) send(cmdServo(ch, v));
      pending.current.clear();
    }, SEND_INTERVAL_MS);
    return () => clearInterval(t);
  }, [send]);

  const scan = useCallback(async () => {
    setDevices([]);
    setStatus('scanning');
    addLog('sys', 'Cihaz taranıyor…');
    try {
      await btScan((d) =>
        setDevices((list) => (list.some((x) => x.id === d.id) ? list.map((x) => (x.id === d.id ? d : x)) : [...list, d])),
      );
    } catch (e) {
      addLog('sys', e instanceof Error ? e.message : String(e));
    } finally {
      setStatus((s) => (s === 'scanning' ? 'disconnected' : s));
    }
  }, [addLog]);

  const connect = useCallback(
    async (d: ScannedDevice) => {
      stopScan();
      setStatus('connecting');
      try {
        await link.connect(d.id);
        setDeviceName(d.name);
        setStatus('connected');
        addLog('sys', `${d.name} cihazına bağlanıldı`);
        link.write(cmdSpeed(speed));
      } catch (e) {
        setStatus('disconnected');
        addLog('sys', `Bağlanamadı: ${e instanceof Error ? e.message : String(e)}`);
      }
    },
    [link, addLog, speed],
  );

  const disconnect = useCallback(async () => {
    playToken.current++;
    setPlayingPoseId(null);
    if (statusRef.current === 'connected') await link.disconnect();
    setStatus('disconnected');
    setDeviceName(null);
    addLog('sys', 'Bağlantı kesildi');
  }, [link, addLog]);

  const startDemo = useCallback(() => {
    setStatus('demo');
    setDeviceName('Demo Kol');
    addLog('sys', 'Demo modu: komutlar sadece terminale yazılır');
  }, [addLog]);

  const setAngle = useCallback(
    (id: JointId, v: number) => {
      const j = jointsRef.current.find((x) => x.id === id);
      if (!j) return;
      const val = clampAngle(j, v);
      setAngles((a) => (a[id] === val ? a : { ...a, [id]: val }));
      if (liveMode) pending.current.set(j.channel, val);
    },
    [liveMode],
  );

  const applyPose = useCallback(
    (next?: JointAngles) => {
      const target = next ?? angles;
      if (next) setAngles(next);
      pending.current.clear();
      send(cmdPose(jointsRef.current, target));
    },
    [angles, send],
  );

  const goHome = useCallback(() => {
    const h = homeAngles(jointsRef.current);
    setAngles(h);
    pending.current.clear();
    send(cmdHome());
  }, [send]);

  const setSpeed = useCallback(
    (v: number) => {
      setSpeedState(Math.round(v));
      send(cmdSpeed(v));
    },
    [send],
  );

  const updateJoint = useCallback((id: JointId, patch: Partial<JointConfig>) => {
    setJoints((js) => js.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }, []);

  const resetJoints = useCallback(() => setJoints(DEFAULT_JOINTS), []);

  const savePose = useCallback(
    (name?: string) => {
      setPoses((p) => [
        ...p,
        { id: `${Date.now()}`, name: name?.trim() || `Poz ${p.length + 1}`, angles: { ...angles }, createdAt: Date.now() },
      ]);
    },
    [angles],
  );

  const deletePose = useCallback((id: string) => setPoses((p) => p.filter((x) => x.id !== id)), []);
  const renamePose = useCallback(
    (id: string, name: string) => setPoses((p) => p.map((x) => (x.id === id ? { ...x, name } : x))),
    [],
  );
  const movePose = useCallback((id: string, dir: -1 | 1) => {
    setPoses((p) => {
      const i = p.findIndex((x) => x.id === id);
      const k = i + dir;
      if (i < 0 || k < 0 || k >= p.length) return p;
      const copy = [...p];
      [copy[i], copy[k]] = [copy[k], copy[i]];
      return copy;
    });
  }, []);

  const exportPoses = useCallback(() => JSON.stringify({ app: 'Robo ARM', version: 1, poses }, null, 2), [poses]);
  const importPoses = useCallback((json: string) => {
    const d = JSON.parse(json);
    const list: Pose[] = (Array.isArray(d) ? d : d.poses) ?? [];
    const valid = list.filter((p) => p && typeof p.name === 'string' && p.angles);
    setPoses((p) => [...p, ...valid.map((v, i) => ({ ...v, id: `${Date.now()}-${i}` }))]);
    return valid.length;
  }, []);

  const play = useCallback(
    ({ delayMs, loop }: { delayMs: number; loop: boolean }) => {
      if (poses.length === 0) return;
      const token = ++playToken.current;
      const list = [...poses];
      (async () => {
        do {
          for (const p of list) {
            if (playToken.current !== token) return;
            setPlayingPoseId(p.id);
            setAngles(p.angles);
            send(cmdPose(jointsRef.current, p.angles));
            await new Promise((r) => setTimeout(r, delayMs));
          }
        } while (loop && playToken.current === token);
        if (playToken.current === token) setPlayingPoseId(null);
      })();
    },
    [poses, send],
  );

  const stop = useCallback(() => {
    playToken.current++;
    setPlayingPoseId(null);
  }, []);

  const sendRaw = useCallback((line: string) => line.trim() && send(line.trim()), [send]);
  const clearLog = useCallback(() => setLog([]), []);

  const value: RobotState = {
    joints,
    angles,
    speed,
    liveMode,
    status,
    deviceName,
    devices,
    btAvailable: isBluetoothAvailable(),
    poses,
    log,
    playingPoseId,
    isPlaying: playingPoseId !== null,
    scan,
    connect,
    disconnect,
    startDemo,
    setAngle,
    applyPose,
    goHome,
    setSpeed,
    setLiveMode,
    updateJoint,
    resetJoints,
    savePose,
    deletePose,
    renamePose,
    movePose,
    importPoses,
    exportPoses,
    play,
    stop,
    sendRaw,
    clearLog,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRobot() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRobot RobotProvider içinde kullanılmalı');
  return v;
}

export const isOnline = (s: ConnStatus) => s === 'connected' || s === 'demo';
