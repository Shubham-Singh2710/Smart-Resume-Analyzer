const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const payload = jwt.verify(token, env.jwtSecret);
      const res = await query(
        'SELECT id, role, is_active FROM users WHERE id = $1',
        [payload.sub]
      );

      if (res.rows.length === 0 || !res.rows[0].is_active) {
        return next(new Error('Unauthorized user'));
      }

      socket.user = {
        id: res.rows[0].id,
        role: res.rows[0].role,
      };
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);
    socket.join(`role:${socket.user.role}`);

    socket.on('disconnect', () => {
      socket.leave(userRoom);
      socket.leave(`role:${socket.user.role}`);
    });
  });

  return io;
}

function getIO() {
  return io;
}

function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToUser,
};
