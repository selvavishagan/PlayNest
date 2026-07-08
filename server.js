const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'playnest-watch-together' });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('watch-room-join', ({ room }) => {
    if (!room) return;
    socket.join(room);
    socket.data.room = room;
    socket.emit('watch-room-joined', { room });
    socket.to(room).emit('watch-room-joined', { room });
  });

  socket.on('watch-sync', (payload) => {
    if (!payload || !payload.room) return;
    socket.to(payload.room).emit('watch-sync', payload);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(`PlayNest server running on http://localhost:${port}`);
});
