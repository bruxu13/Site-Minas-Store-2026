const express = require('express');
const session = require('express-session');
const axios = require('axios');
const path = require('path');

const app = express();

// 🔐 CONFIGURAÇÕES DISCORD
const CLIENT_ID = '1493734039209640117';
const CLIENT_SECRET = '2utsOxtByMvm7R22L7aeQ4e9bwVQyvI7';
const REDIRECT_URI = 'http://localhost:3000/callback';

// 🔥 WEBHOOK (LOG DE LOGIN)
const WEBHOOK_URL = 'https://discord.com/api/webhooks/1497249283538292858/5m_zrQ8TNwWPxjHHDQKEmJbLOJJ9-gSvZoWbzdmO0pzB1iFa2kaNDYj3et1U03ALmWYL';

// SESSÃO
app.use(session({
  secret: 'minas_store_secret_2026',
  resave: false,
  saveUninitialized: false
}));

app.use(express.static(__dirname));

// SITE PRINCIPAL
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'minas_store_website.html'));
});

// LOGIN DISCORD
app.get('/login', (req, res) => {
  const url =
    `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}` +
    `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
    `&response_type=code` +
    `&scope=identify%20email%20guilds`;

  res.redirect(url);
});

// CALLBACK DISCORD
app.get('/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.send('Erro no login');

  try {
    // TOKEN
    const tokenRes = await axios.post(
      'https://discord.com/api/oauth2/token',
      new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const access_token = tokenRes.data.access_token;

    // USER INFO
    const userRes = await axios.get('https://discord.com/api/users/@me', {
      headers: {
        Authorization: `Bearer ${access_token}`
      }
    });

    const user = userRes.data;

    // SALVAR SESSÃO
    req.session.user = user;

    // DADOS EXTRAS
    const loginTime = new Date().toLocaleString('pt-BR');
    const avatar = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`;
    const profile = `https://discord.com/users/${user.id}`;

    // 🔥 WEBHOOK LOG COMPLETO
    if (WEBHOOK_URL) {
      await axios.post(WEBHOOK_URL, {
        username: "Minas Store Bot",
        avatar_url: avatar,
        embeds: [{
          title: "🟢 Novo Login na Minas Store",
          color: 0x00ffcc,

          thumbnail: { url: avatar },

          fields: [
            { name: "👤 Nome", value: user.username, inline: true },
            { name: "🆔 ID", value: user.id, inline: true },
            { name: "📧 Email", value: user.email || "Não autorizado", inline: false },
            { name: "⏰ Horário", value: loginTime, inline: true },
            { name: "🔗 Perfil Discord", value: profile, inline: false }
          ],

          footer: {
            text: "Minas Store • Sistema de Login"
          },

          image: {
            url: "https://cdn.discordapp.com/attachments/1202250643813978163/1497086563509731339/logomgestore.png"
          }
        }]
      });
    }

    res.redirect('/');

  } catch (err) {
    console.log(err.response?.data || err);
    res.send('Erro no login Discord');
  }
});

// API USER
app.get('/user', (req, res) => {
  res.json(req.session.user || null);
});

// LOGOUT
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// START SERVER
app.listen(3000, () => {
  console.log('🔥 Minas Store rodando em http://localhost:3000');
});