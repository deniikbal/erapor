module.exports = {
  apps: [
    {
      name: "erapor",
      script: "npm",
      args: "run start",
      cwd: "/var/www/erapor",
      env: {
        NODE_ENV: "production",
        PORT: "3008",
        NODE_OPTIONS: "--dns-result-order=ipv4first",
      },
    },
  ],
};
