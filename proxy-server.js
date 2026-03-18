const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');

const app = express();

// Разрешаем все CORS запросы
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['*'],
}));

// Прокси для ТКМ сервера
app.use('/tkm', createProxyMiddleware({
  target: 'https://akyl-cheshmesi.online',
  changeOrigin: true,
  secure: true,
  pathRewrite: { '^/tkm': '' },
  on: {
    proxyReq: (proxyReq) => {
      proxyReq.setHeader('Origin', 'https://akyl-cheshmesi.online');
    },
    error: (err, req, res) => {
      console.error('[Proxy TKM Error]', err.message);
      res.status(502).json({ error: 'Proxy error', details: err.message });
    },
  },
}));

// Прокси для РФ сервера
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
      console.error('[Proxy RU Error]', err.message);
      res.status(502).json({ error: 'Proxy error', details: err.message });
    },
  },
}));

const PORT = 8090;
app.listen(PORT, () => {
  console.log(`✅ Прокси запущен: http://localhost:${PORT}`);
  console.log(`   TKM: http://localhost:${PORT}/tkm/`);
  console.log(`   RU:  http://localhost:${PORT}/ru/`);
});