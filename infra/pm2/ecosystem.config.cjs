const BASE = process.env.ECOM_APP_ROOT || "/var/www/ecom";

const common = {
  instances: 1,
  autorestart: true,
  watch: false,
  kill_timeout: 10000,
  max_memory_restart: "300M",
  env: {
    NODE_ENV: "production",
  },
};

module.exports = {
  apps: [
    {
      ...common,
      name: "ecom-auth",
      cwd: `${BASE}/services/auth`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-user",
      cwd: `${BASE}/services/user`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-product",
      cwd: `${BASE}/services/product`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-inventory",
      cwd: `${BASE}/services/inventory`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-cart",
      cwd: `${BASE}/services/cart`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-order",
      cwd: `${BASE}/services/order`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-email",
      cwd: `${BASE}/services/email`,
      script: "dist/index.js",
    },
    {
      ...common,
      name: "ecom-gateway",
      cwd: `${BASE}/api-gateway`,
      script: "dist/src/index.js",
    },
    {
      ...common,
      name: "ecom-client",
      cwd: `${BASE}/client`,
      script: "node_modules/.bin/next",
      args: "start -H 127.0.0.1 -p 3002",
      max_memory_restart: "512M",
    },
  ],
};
