
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const BOT_NAME = "𝑫𝒊𝑨𝑩𝑳𝑶 𝑩𝑶𝑻";
const PREFIX = "!";
const OWNER = ["201022592679"];
let greeted = new Set();
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  console.log('نسخة واتساب:', version.join('.'));
  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    auth: state,
    printQRInTerminal: true,
    browser: ['Ubuntu', 'Chrome', '20.0.04'],
    syncFullHistory: false,
    markOnlineOnConnect: false,
  });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect, qr } = u;
    if (qr) console.log('\n>>> امسح الـ QR اللي فوق ده بواتساب رقم البوت <<<\n');
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('اتقفل، هرجع...');
      if (shouldReconnect) start();
    }
    if (connection === 'open') console.log(`😈 ${BOT_NAME} اشتغل يا ديابلو`);
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const from = m.key.remoteJid;
    const isGroup = from.endsWith('@g.us');
    const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || '';
    const sender = m.key.participant || m.key.remoteJid;
    const senderNum = sender.split('@')[0];
    const isOwner = OWNER.includes(senderNum);
    const lower = text.toLowerCase();
    if (lower.includes('سلام') || lower.includes('هلا') || lower.includes('ازيك') || lower.includes('ديابلو')) {
      if (!greeted.has(sender + from)) { greeted.add(sender + from); await sock.sendMessage(from, { text: `هلا بيك يا وحش 😈 انا ${BOT_NAME}\nاكتب !اوامر` }, { quoted: m }); }
      return;
    }
    if (!text.startsWith(PREFIX)) return;
    const [cmd] = text.slice(PREFIX.length).trim().split(/\s+/);
    const command = cmd.toLowerCase();
    const reply = (t) => sock.sendMessage(from, { text: t }, { quoted: m });
    if (command === 'اوامر' || command === 'help' || command === 'menu') return reply(`😈 *${BOT_NAME}*\n\n!اوامر\n!منشن - منشن الكل\n!طرد @شخص - طرد (ادمن بس)\n!ترحيب\n!ايدي\n!وقت\n!ديابلو`);
    if (command === 'وقت') return reply(`الساعة: ${new Date().toLocaleString('ar-EG')}`);
    if (command === 'ايدي') return reply(`رقمك: ${senderNum}`);
    if (command === 'ترحيب') return reply(`نورتوا يا رجالة 😈 ${BOT_NAME} وصل`);
    if (command === 'ديابلو') return reply('انا هنا يا معلم 😈🔥');
    if (command === 'منشن' || command === 'tagall') {
      if (!isGroup) return reply('في الجروب بس');
      const meta = await sock.groupMetadata(from);
      const mentions = meta.participants.map(p => p.id);
      return sock.sendMessage(from, { text: `😈 ${BOT_NAME} بينادي عليكم\n` + mentions.map(x => '@' + x.split('@')[0]).join(' '), mentions });
    }
    if (command === 'طرد' || command === 'kick') {
      if (!isOwner) return reply('مش ليك يا صاحبي 😈 ده للادمن بس');
      if (!isGroup) return reply('في الجروب بس');
      const mentioned = m.message.extendedTextMessage?.contextInfo?.mentionedJid;
      if (!mentioned || !mentioned.length) return reply('استخدم كده: !طرد @الشخص');
      try { await sock.groupParticipantsUpdate(from, mentioned, 'remove'); return reply('اتطرد 😈✅'); }
      catch { return reply('مقدرتش، لازم البوت يكون ادمن في الجروب'); }
    }
  });
}
start();
