// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: Dxyz
// ⚡ Plugin: ytboth-downloader.mjs

import pkg from '../lib/y2mate.js';
const { yta, ytv } = pkg;

let handler = async (m, { conn, text, usedPrefix }) => {
    if (!text) return m.reply('❌ Masukkan URL YouTube!');
    
    try {
        // Response awal
        await m.reply('📦 *DOWNLOAD BOTH AUDIO & VIDEO*\n\n⏳ Harap sabar, sedang memproses download audio dan video...\n🎧 Audio akan dikirim terlebih dahulu\n🎥 Video menyusul setelahnya');

        // Download audio menggunakan y2mate library
        try {
            const audioResult = await yta(text);
            
            const audioInfo = `╭───「 🎧 𝗬𝗢𝗨𝗧𝗨𝗕𝗘 𝗔𝗨𝗗𝗜𝗢 」───
│
│  📌 *Title*: ${audioResult.title}
│  📊 *Filesize*: ${audioResult.filesizeF}
│
╰───────────────────────`;

            // Kirim audio
            await conn.sendMessage(m.chat, {
                audio: { url: audioResult.dl_link },
                mimetype: 'audio/mpeg',
                fileName: `${audioResult.title}.mp3`,
                caption: audioInfo
            }, { quoted: m });

            // Tunggu sebentar sebelum download video
            await new Promise(resolve => setTimeout(resolve, 2000));
            
        } catch (audioError) {
            console.log('Audio download failed:', audioError);
            await m.reply('❌ Gagal download audio');
        }

        // Download video menggunakan y2mate library
        try {
            const videoResult = await ytv(text);
            
            const videoInfo = `╭───「 🎥 𝗬𝗢𝗨𝗧𝗨𝗕𝗘 𝗩𝗜𝗗𝗘𝗢 」───
│
│  📌 *Title*: ${videoResult.title}
│  📊 *Filesize*: ${videoResult.filesizeF}
│
╰───────────────────────

✅ *[ DONE ]* Both audio and video sent!`;

            // Kirim video
            await conn.sendMessage(m.chat, {
                video: { url: videoResult.dl_link },
                mimetype: 'video/mp4',
                fileName: `${videoResult.title}.mp4`,
                caption: videoInfo
            }, { quoted: m });
            
        } catch (videoError) {
            console.log('Video download failed:', videoError);
            await m.reply('❌ Gagal download video');
        }

    } catch (error) {
        console.error('Error in ytboth:', error);
        await m.reply('❌ Terjadi kesalahan saat mendownload audio dan video.');
    }
};

handler.help = ['ytboth'];
handler.tags = ['downloader'];
handler.command = /^ytboth$/i;

export default handler;