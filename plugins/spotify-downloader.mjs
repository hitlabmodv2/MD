// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: Dxyz
// ⚡ Plugin: spotify-downloader.mjs

import axios from 'axios';

let handler = async (m, {
    conn,
    usedPrefix,
    command,
    text
}) => {
    await conn.sendMessage(m.chat, {
        react: {
            text: '🔥',
            key: m.key
        }
    })
    if (!text) return m.reply(' *[ ! ]* Maaf Anda Masukan Link/Query ')
    return new Promise(async (revolse) => {
        if (/open\.spotify\.com/.test(text)) {
            if (!/open\.spotify\.com/.test(text)) return m.reply("⚠️ Link bukan dari Spotify!");
            await axios.get(`${config.apikey}/downloader/spotify?url=${text}`).then(async (a) => {
                const x = a.data.result
                const caption = `
╭───────────────────────────────╮
│  🔥 RIN'S SPOTIFY DOWNLOADER  │
├───────────────────────────────┤
│ 🎵 ${x.title || ''}               
│ 🎤 ${x.artists || ''}          
│ 💿 ${x.album || ''} 
│ 🔗 ${x.external_url || ''} 
├───────────────────────────────┤
│ 🗡️ (•̀ᴗ•́)و ︻デ═一            
│ 📥 Downloading...              
│ 💽 Format: MP3               
╰───────────────────────────────╯
"Not bad... for human music." - Rin Okumura`;
                await conn.sendMessage(m.chat, {
                    text: caption
                }, {
                    quoted: m
                })
                await conn.sendMessage(m.chat, {
                    react: {
                        text: '😆',
                        key: m.key
                    }
                })
                await conn.sendMessage(m.chat, {
                    audio: {
                        url: x.download
                    },
                    mimetype: 'audio/mpeg',
                    caption: `🎵 *Download Complete!*\n\n💡 *Gunakan tombol di bawah untuk aksi cepat!*`,
                    footer: `© ${config.name} • Spotify Downloader`,
                    buttons: [
                        { buttonId: `.spotify ${text}`, buttonText: { displayText: "🔄 Download Ulang" }, type: 1 },
                        { buttonId: `.menu downloader`, buttonText: { displayText: "📥 Menu Download" }, type: 1 },
                        { buttonId: `.menu`, buttonText: { displayText: "🔙 Menu Utama" }, type: 1 }
                    ],
                    contextInfo: {
                        mentionedJid: [...conn.parseMention(caption)],
                        isForwarded: true,
                        externalAdReply: {
                            mediaType: 2,
                            title: `🎵 ${x.title}`,
                            body: `${x.artists} - Spotify Download`,
                            thumbnailUrl: x.image || config.menu.thumbnailUrl,
                            sourceUrl: text,
                            renderLargerThumbnail: true,
                            showAdAttribution: true
                        }
                    }
                }, {
                    quoted: m
                })
            }).catch((err) => {
                m.reply(' *[ ! ]* Maaf Error Mungkin Lu Kebanyakan Request');
                console.log('msg:', err);
            });
        } else {
            await axios.get(`${config.apikey}/search/spotify?q=${text}`).then(async (a) => {
                const x = a.data.result

                const messageText = `
╭────────────────────────────╮
│ 🔥 RIN'S SPOTIFY PICKS     │
├────────────────────────────┤
│ Pilih lagu dari hasil acak:
│
${x.map((a, i) => `│ ${i + 1}. ${a.title} - ${a.artist}`).join('\n')}
╰────────────────────────────╯
Balas dengan nomor (1-${x.length}).`;

                await conn.sendMessage(m.chat, {
                    react: {
                        text: '😆',
                        key: m.key
                    }
                })
                await conn.sendAliasMessage(m.chat, {
                    text: messageText
                }, x.map((a, i) => ({
                    alias: `${i + 1}`,
                    response: `${usedPrefix + command} ${a.url || ''}`
                })), m);
            }).catch((err) => {
                m.reply(' *[ ! ]* Maaf Error Mungkin Lu Kebanyakan Request');
                console.log('msg:', err);
            });
        };
    });
};

handler.help = ['spotify', 'spdl', 'sp'].map(v => v + ' *[ query/link ]* ');
handler.tags = ['downloader'];
handler.command = /^(spotify|spdl|sp)$/i;

export default handler;
