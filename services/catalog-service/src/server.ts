import app from "./app";
import { connectDatabase } from "./config/database";
import { disconnectRedis } from "./config/redis";


const PORT = process.env.PORT || 3002;

connectDatabase();

const server = app.listen(PORT, () => {

  console.log(
    `Catalog service running on port ${PORT}` 
  );

});

// Graceful shutdown
const gracefulShutdown = async () => {
  console.log('Received shutdown signal, closing connections...');
  
  server.close(async () => {
    console.log('HTTP server closed');
    await disconnectRedis();
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('Forced shutdown due to timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);