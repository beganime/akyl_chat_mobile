const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['*'],
}));

// Прокси для основного сервера
app.use('/ru', createProxyMiddleware({
  target: 'https://akyl-cheshmesi.ru',
  changeOrigin: true,
  secure: true,
  pathRewrite: { '^/ru': '' },
  on: {
    proxyReq: (proxyReq) => {
      proxyReq.setHeader('Origin', 'https://akyl-cheshmesi.ru');
    },
    error: (err, req, res) => {
      console.error('[Proxy Error]', err.message);
      res.status(502).json({ error: 'Proxy error', details: err.message });
    },
  },
}));

const PORT = 8090;
app.listen(PORT, () => {
  console.log(`✅ Прокси запущен: http://localhost:${PORT}`);
  console.log(`   API: http://localhost:${PORT}/ru/api/v1`);
});