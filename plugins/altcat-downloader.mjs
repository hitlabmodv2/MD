// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: Dxyz
// ⚡ Plugin: altcat-downloader.mjs (Alternative Category)

import yts from 'yt-search';

let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply('❌ Masukkan kata kunci pencarian!');
    
    try {
        await conn.sendMessage(m.chat, {
            react: {
                text: '📂',
                key: m.key
            }
        });

        // Search alternatif lagu
        const searchResults = await yts(text);
        const alternatives = searchResults.all.slice(1, 11); // Ambil 10 alternatif

        if (alternatives.length === 0) {
            return m.reply('❌ Tidak ada alternatif lagu ditemukan.');
        }

        // Tentukan kategori berdasarkan command
        let startIndex, endIndex, categoryTitle;
        
        if (command === 'altcat1') {
            startIndex = 0; endIndex = 4; categoryTitle = "KATEGORI 1-4";
        } else if (command === 'altcat2') {
            startIndex = 4; endIndex = 8; categoryTitle = "KATEGORI 5-8";
        } else if (command === 'altcat3') {
            startIndex = 8; endIndex = 10; categoryTitle = "KATEGORI 9-10";
        }

        const categoryAlts = alternatives.slice(startIndex, endIndex);
        
        let categoryList = `╭─────────────────────────╮
│    📂 *${categoryTitle}* 📂    │
╰─────────────────────────╯

🎵 *Pencarian:* "${text}"

📋 *Pilihan di kategori ini:*\n`;

        categoryAlts.forEach((song, index) => {
            const actualIndex = startIndex + index + 1;
            const duration = song.duration ? ` (${song.duration})` : '';
            const views = song.views ? `${song.views} views` : 'N/A';
            
            categoryList += `\n*${actualIndex}.* 🎵 ${song.title}
👤 ${song.author.name}${duration}
📈 ${views}
🔗 ${song.url}\n`;
        });

        categoryList += `\n🎯 *Quick Download:*`;

        // Buat button untuk lagu di kategori ini
        const buttons = [];
        categoryAlts.forEach((song, index) => {
            const actualIndex = startIndex + index + 1;
            const shortTitle = song.title.length > 12 ? song.title.substring(0, 12) + '...' : song.title;
            buttons.push({
                buttonId: `${usedPrefix}play ${song.title}`, 
                buttonText: { displayText: `${actualIndex}. ${shortTitle}` }, 
                type: 1 
            });
        });

        // Tambah button kembali ke menu utama
        buttons.push({
            buttonId: `${usedPrefix}playsearch ${text}`, 
            buttonText: { displayText: "🔙 KEMBALI KE MENU" }, 
            type: 1 
        });

        await conn.sendMessage(m.chat, {
            image: {
                url: categoryAlts[0].thumbnail
            },
            caption: categoryList,
            footer: `© ${global.config.name} • ${categoryTitle}`,
            buttons: buttons,
            contextInfo: {
                externalAdReply: {
                    mediaType: 1,
                    title: `📂 ${categoryTitle}`,
                    body: `${categoryAlts.length} lagu tersedia`,
                    thumbnailUrl: categoryAlts[0].thumbnail,
                    sourceUrl: categoryAlts[0].url,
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
        console.error('Error in altcat:', error);
        await conn.sendMessage(m.chat, {
            react: {
                text: '❌',
                key: m.key
            }
        });
        await m.reply('❌ Terjadi kesalahan saat mengambil kategori lagu.');
    }
};

handler.help = ['altcat1', 'altcat2', 'altcat3'];
handler.tags = ['downloader'];
handler.command = /^(altcat1|altcat2|altcat3)$/i;

export default handler;