// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: Dxyz
// ⚡ Plugin: play-downloader.mjs

import axios from 'axios';
import fs from 'fs';
import yts from 'yt-search';

let handler = async (m, {
    conn,
    text,
    usedPrefix,
    command
}) => {
    if (!text) return m.reply(` *[ ! ]* Mau Request Lagu Apa ? Contoh: ${usedPrefix + command} in my world rookiez`);
    return new Promise(async (resolve) => {
        await conn.sendMessage(
            m.chat, {
                react: {
                    text: '🔥',
                    key: m.key
                }
            });
        const searchResults = await yts(text);
        const {
            url: search
        } = searchResults.all[0];
        await Scraper.googleYoutube(search).then(async (result) => {
            const thumb = await thumbnail(result.title, config.name, {
                thumbnailUrl: result.thumbnail
            }, result.url, true);
            const youtubeInfo = `╭─────────────────────────╮
│    🎵 *YOUTUBE DOWNLOADER* 🎵    │
╰─────────────────────────╯

📌 *Judul:* ${result.title || 'No title'}
👤 *Channel:* ${result.author.channelTitle || 'Unknown'}
⏰ *Upload:* ${result.metadata.ago || 'Unknown'}

📊 *Statistik:*
│ 👁️ Views: ${result.metadata.view || '0'}
│ 💙 Likes: ${result.metadata.like || '0'}
│ 💬 Comments: ${result.metadata.comment || '0'}

🎯 *Pilih format download:*`;

            // Cari alternatif untuk button search lagi
            const alternativeSearch = searchResults.all.slice(1, 6).map(v => v.title).join(', ');

            await conn.sendMessage(m.chat, {
                image: {
                    url: result.thumbnail
                },
                caption: youtubeInfo,
                footer: `© ${global.config.name} • YouTube Downloader`,
                buttons: [
                    { 
                        buttonId: `${usedPrefix}ytmp3 ${result.url}`, 
                        buttonText: { displayText: "🎧 DOWNLOAD AUDIO" }, 
                        type: 1 
                    },
                    { 
                        buttonId: `${usedPrefix}ytmp4 ${result.url}`, 
                        buttonText: { displayText: "🎥 DOWNLOAD VIDEO" }, 
                        type: 1 
                    },
                    { 
                        buttonId: `${usedPrefix}playsearch ${text}`, 
                        buttonText: { displayText: "🔄 ALTERNATIF LAGU" }, 
                        type: 1 
                    }
                ],
                contextInfo: {
                    externalAdReply: {
                        mediaType: 1,
                        title: result.title,
                        body: `By: ${result.author.channelTitle}`,
                        thumbnailUrl: result.thumbnail,
                        sourceUrl: result.url,
                        renderLargerThumbnail: true,
                        showAdAttribution: true
                    }
                }
            }, { quoted: m })

        }).catch(async (err) => {
            await conn.sendMessage(
                m.chat, {
                    react: {
                        text: '❌',
                        key: m.key
                    }
                });
            await m.reply(' *[ ! ]* Maaf Mungkin Lu Kebanyakan Request Kali');
            throw err;
        });
    });
};

handler.help = ['play'];
handler.tags = ['downloader']
handler.command = /^play$/i;

export default handler;
