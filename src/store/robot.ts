import { create } from 'zustand';
import { DEFAULT_ANGLES, JOINTS } from '@/constants/arm';
import { encodeAll, encodeServo, swapChannels } from '@/services/protocol';
import { getTransport, type ConnectionStatus, type RobotDevice } from '@/services/bluetooth';

export interface LogLine {
  id: number;
  dir: 'tx' | 'rx' | 'sys';
  text: string;
}

export interface Pose {
  id: string;
  name: string;
  angles: number[];
}

interface RobotState {
  angles: number[];
  /** Slider hareket ettikçe komutu anında gönder. */
  liveSend: boolean;
  status: ConnectionStatus;
  device: RobotDevice | null;
  error: string | null;
  log: LogLine[];
  poses: Pose[];

  setLiveSend: (value: boolean) => void;
  setAngle: (index: number, value: number) => void;
  applyPose: (angles: readonly number[]) => void;
  /** Sliderlardaki mevcut pozu tek komutla gönderir. */
  sendCurrent: () => void;
  sendRaw: (text: string) => void;
  savePose: (name: string) => void;
  deletePose: (id: string) => void;
  clearLog: () => void;

  connect: (device: RobotDevice) => Promise<void>;
  disconnect: () => Promise<void>;
}

const MAX_LOG = 200;
const SEND_INTERVAL_MS = 50;
let logId = 0;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const pending = new Map<number, number>();

const clamp = (index: number, value: number) => {
  const j = JOINTS[index];
  return Math.min(j.max, Math.max(j.min, Math.round(value)));
};

export const useRobot = create<RobotState>((set, get) => {
  const addLog = (dir: LogLine['dir'], text: string) =>
    set((s) => ({ log: [...s.log, { id: ++logId, dir, text }].slice(-MAX_LOG) }));

  const transmit = (text: string) => {
    if (get().status !== 'connected') return;
    addLog('tx', text.trim());
    getTransport()
      .send(text)
      .catch((e: unknown) => set({ error: e instanceof Error ? e.message : String(e) }));
  };

  return {
    angles: [...DEFAULT_ANGLES],
    liveSend: true,
    status: 'disconnected',
    device: null,
    error: null,
    log: [],
    poses: [],

    setLiveSend: (liveSend) => set({ liveSend }),

    setAngle: (index, value) => {
      const v = clamp(index, value);
      if (get().angles[index] === v) return;
      set((s) => ({ angles: s.angles.map((a, i) => (i === index ? v : a)) }));
      if (!get().liveSend) return;

      // Aynı servoya sık komut göndermemek için kısıtla; son değer mutlaka gider.
      pending.set(index, v);
      if (timers.has(index)) return;
      timers.set(
        index,
        setTimeout(() => {
          timers.delete(index);
          const latest = pending.get(index);
          if (latest != null) transmit(encodeServo(index + 1, latest));
        }, SEND_INTERVAL_MS),
      );
    },

    applyPose: (angles) => {
      const next = angles.map((a, i) => clamp(i, a));
      set({ angles: next });
      transmit(encodeAll(next));
    },

    sendCurrent: () => transmit(encodeAll(get().angles)),

    sendRaw: (text) => transmit(text.endsWith('\n') ? text : `${text}\n`),

    savePose: (name) =>
      set((s) => ({
        poses: [
          ...s.poses,
          { id: String(Date.now()), name: name.trim() || `Poz ${s.poses.length + 1}`, angles: [...s.angles] },
        ],
      })),

    deletePose: (id) => set((s) => ({ poses: s.poses.filter((p) => p.id !== id) })),

    clearLog: () => set({ log: [] }),

    connect: async (device) => {
      set({ error: null, device });
      try {
        await getTransport().connect(device.id);
        addLog('sys', `${device.name} bağlandı`);
        // Kolun gerçek konumunu iste; cevap (POS:...) önizlemeyi ve sliderları eşitler.
        transmit('?\n');
      } catch (e) {
        set({ error: e instanceof Error ? e.message : String(e), device: null });
        throw e;
      }
    },

    disconnect: async () => {
      await getTransport().disconnect();
      set({ device: null });
      addLog('sys', 'Bağlantı kesildi');
    },
  };
});

let initialised = false;

/** Kök layout'ta bir kez çağrılır: transport olaylarını store'a bağlar. */
export function initRobotTransport() {
  if (initialised) return;
  initialised = true;
  const transport = getTransport();
  transport.onStatusChange((status) =>
    useRobot.setState((s) => ({ status, device: status === 'disconnected' ? null : s.device })),
  );
  transport.onData((line) =>
    useRobot.setState((s) => {
      const pos = /^POS:(\d{1,3}(?:,\d{1,3}){5})$/.exec(line);
      return {
        angles: pos ? swapChannels(pos[1].split(',').map(Number)).map((n, i) => clamp(i, n)) : s.angles,
        log: [...s.log, { id: ++logId, dir: 'rx' as const, text: line }].slice(-MAX_LOG),
      };
    }),
  );
}
