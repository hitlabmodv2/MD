// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: Dxyz
// ⚡ Plugin: playsearch-downloader.mjs

import yts from 'yt-search';

let handler = async (m, { conn, text, usedPrefix }) => {
    if (!text) return m.reply('❌ Masukkan kata kunci pencarian!');
    
    try {
        await conn.sendMessage(m.chat, {
            react: {
                text: '🔍',
                key: m.key
            }
        });

        // Search alternatif lagu
        const searchResults = await yts(text);
        const alternatives = searchResults.all.slice(1, 11); // Ambil 10 alternatif

        if (alternatives.length === 0) {
            return m.reply('❌ Tidak ada alternatif lagu ditemukan.');
        }

        let categoriesList = `╭─────────────────────────╮
│    🔍 *ALTERNATIF LAGU* 🔍    │
╰─────────────────────────╯

🎵 *Pencarian:* "${text}"
📊 *Ditemukan:* ${alternatives.length} alternatif

🎯 *Pilih Kategori Lagu:*`;

        // Buat 3 button kategori untuk akses semua 10 lagu
        const categoryButtons = [
            { 
                buttonId: `${usedPrefix}altcat1 ${text}`, 
                buttonText: { displayText: "📂 KATEGORI 1-4" }, 
                type: 1 
            },
            { 
                buttonId: `${usedPrefix}altcat2 ${text}`, 
                buttonText: { displayText: "📂 KATEGORI 5-8" }, 
                type: 1 
            },
            { 
                buttonId: `${usedPrefix}altcat3 ${text}`, 
                buttonText: { displayText: "📂 KATEGORI 9-10" }, 
                type: 1 
            }
        ];

        await conn.sendMessage(m.chat, {
            image: {
                url: alternatives[0].thumbnail
            },
            caption: categoriesList,
            footer: `© ${global.config.name} • ${alternatives.length} Lagu Tersedia`,
            buttons: categoryButtons,
            contextInfo: {
                externalAdReply: {
                    mediaType: 1,
                    title: `🔍 ${alternatives.length} Alternatif Ditemukan`,
                    body: `Pencarian: "${text}"`,
                    thumbnailUrl: alternatives[0].thumbnail,
                    sourceUrl: alternatives[0].url,
                    renderLargerThumbnail: true,
                    showAdAttribution: true
                }
            }
        }, { quoted: m });

        await conn.sendMessage(m.chat, {
            react: {
                text: '✅',
                key: m.key
            }
        });

    } catch (error) {
        console.error('Error in playsearch:', error);
        await conn.sendMessage(m.chat, {
            react: {
                text: '❌',
                key: m.key
            }
        });
        await m.reply('❌ Terjadi kesalahan saat mencari alternatif lagu.');
    }
};

handler.help = ['playsearch'];
handler.tags = ['downloader'];
handler.command = /^playsearch$/i;

export default handler;