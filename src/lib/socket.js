import { io } from 'socket.io-client';

// ======================================================
// INSTANCE
// ======================================================

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const socket = io(API_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 2000,
  reconnectionDelayMax: 10000,
  timeout: 20000,
  transports: ['websocket', 'polling'],
  upgrade: true,
  rememberUpgrade: true,
});

let manuallyDisconnected = false;

// ======================================================
// CONNECT
// ======================================================

export async function connectSocket() {
  if (socket.connected) return true;

  manuallyDisconnected = false;

  const token = localStorage.getItem('token');
  socket.auth = { token };

  try {
    await fetch(`${API_URL}/health`, { cache: 'no-store' });
  } catch {}

  socket.connect();

  return true;
}

// ======================================================
// DISCONNECT
// ======================================================

export function disconnectSocket() {
  manuallyDisconnected = true;
  socket.disconnect();
}

// ======================================================
// EVENTS
// ======================================================

socket.on('connect', () => {
  console.log('Socket conectado:', socket.id);
});

socket.on('disconnect', reason => {
  console.warn('Socket desconectado:', reason);
});

socket.io.on('reconnect', attempt => {
  console.log('Socket reconectado:', attempt);
});

socket.io.on('reconnect_attempt', async () => {
  const token = localStorage.getItem('token');
  socket.auth = { token };

  try {
    await fetch(`${API_URL}/health`, { cache: 'no-store' });
  } catch {}
});

socket.io.on('reconnect_error', err => {
  console.warn('Erro reconnect socket:', err.message);
});

socket.io.on('reconnect_failed', () => {
  console.error('Falha reconnect socket');
});