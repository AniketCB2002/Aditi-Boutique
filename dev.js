const { spawn } = require('child_process');
const path = require('path');

const server = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
  stdio: 'inherit',
});

const viteBin = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
const vite = spawn(process.execPath, [viteBin], {
  stdio: 'inherit',
});

function shutdown() {
  server.kill();
  vite.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.on('exit', (code) => {
  if (code) vite.kill();
});
vite.on('exit', (code) => {
  server.kill();
  process.exit(code || 0);
});
