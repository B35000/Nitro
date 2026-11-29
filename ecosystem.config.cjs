module.exports = {
  apps: [
    {
      name: "server",
      script: "server.cjs",
      interpreter: "deno",
      interpreter_args: "run -A",
      autorestart: true,
      max_restarts: 10,
      min_uptime: "30s",
      listen_timeout: 30_000,
      kill_timeout: 20000,
      exec_mode: "fork",
    },
  ],
};