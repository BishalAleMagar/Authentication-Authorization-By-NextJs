const { spawn } = require('node:child_process');
const http = require('node:http');

const ansiPattern = /\x1B\[[0-?]*[ -/]*[@-~]/g;
const localUrlPattern = /Local:\s+(https?:\/\/[^\s]+)/i;
const maxWaitMs = 60_000;
const pollIntervalMs = 250;

const isWindows = process.platform === 'win32';
const nextProcess = isWindows
  ? spawn('cmd.exe', ['/d', '/s', '/c', 'next dev'], {
      stdio: ['inherit', 'pipe', 'pipe'],
      windowsHide: true,
    })
  : spawn('next', ['dev'], {
      stdio: ['inherit', 'pipe', 'pipe'],
    });

let localUrl;
let browserOpened = false;
let stopping = false;

function writeOutput(chunk, stream) {
  stream.write(chunk);
  const output = chunk.toString().replace(ansiPattern, '');
  const match = output.match(localUrlPattern);

  if (match && !localUrl) {
    localUrl = match[1].replace(/\/$/, '');
    waitForApiDocs();
  }
}

function waitForApiDocs(startedAt = Date.now()) {
  if (!localUrl || browserOpened || stopping) return;

  const docsUrl = `${localUrl}/api-docs`;
  const request = http.get(docsUrl, (response) => {
    response.resume();

    if (response.statusCode === 200) {
      browserOpened = true;
      const opener = spawn('open-cli', [docsUrl], {
        stdio: 'inherit',
        shell: isWindows,
      });

      opener.on('error', (error) => {
        console.error(`Could not open ${docsUrl}: ${error.message}`);
      });
      return;
    }

    retryWait(startedAt);
  });

  request.on('error', () => retryWait(startedAt));
}

function retryWait(startedAt) {
  if (Date.now() - startedAt >= maxWaitMs) {
    console.error(`Timed out waiting for ${localUrl}/api-docs`);
    return;
  }

  setTimeout(() => waitForApiDocs(startedAt), pollIntervalMs);
}

function stopNextProcess() {
  if (stopping) return;
  stopping = true;

  if (isWindows) {
    spawn('taskkill', ['/PID', String(nextProcess.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
  } else {
    nextProcess.kill('SIGTERM');
  }
}

nextProcess.stdout.on('data', (chunk) => writeOutput(chunk, process.stdout));
nextProcess.stderr.on('data', (chunk) => writeOutput(chunk, process.stderr));

nextProcess.on('error', (error) => {
  console.error(`Could not start Next.js: ${error.message}`);
  process.exitCode = 1;
});

nextProcess.on('exit', (code, signal) => {
  if (!stopping) {
    process.exitCode = code ?? (signal ? 1 : 0);
  }
});

process.on('SIGINT', () => {
  stopNextProcess();
  process.exit(0);
});

process.on('SIGTERM', () => {
  stopNextProcess();
  process.exit(0);
});
