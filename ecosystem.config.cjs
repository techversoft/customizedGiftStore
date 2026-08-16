module.exports = {
  apps: [
    {
      name: 'evrly-backend',
      script: './server/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
      },
    }
  ]
};
