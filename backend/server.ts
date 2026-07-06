import 'dotenv/config';
import { createServer } from 'node:http';
import next from 'next';
import { Server } from 'socket.io';
import { connectDB } from './src/lib/db';
import { setIO } from './src/lib/socket';
import { registerSocketHandlers } from './src/sockets';

const dev = process.env.NODE_ENV !== 'production';
const port = parseInt(process.env.PORT ?? '3000', 10);

const app = next({ dev });
const handleNextRequest = app.getRequestHandler();

async function main(): Promise<void> {
  // Single persistent DB connection for the whole process, before serving traffic.
  await connectDB();
  await app.prepare();

  // One HTTP server for both Next.js (REST API) and Socket.io.
  const httpServer = createServer((req, res) => {
    void handleNextRequest(req, res);
  });

  const io = new Server(httpServer, {
    cors: { origin: true, credentials: true },
  });
  setIO(io);
  registerSocketHandlers(io);

  httpServer.listen(port, () => {
    console.log(`> API + Socket.io ready on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
