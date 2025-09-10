
// 🔥® Rin-Okumura™ 🔥
// 👿 Creator: Dxyz
// ⚡ Plugin: instagram-downloader.mjs

import fetch from 'node-fetch';

let izuku = async (m, {
    conn,
    args
}) => {
    let link = args[0];
    if (!/www.instagram.com/.test(link)) throw ' *[ ! ]* Maaf Lu Harus Masukan Link Instagram !';
    try {
        const response = await fetch(`https://api.siputzx.my.id/api/d/igdl?url=${encodeURIComponent(link)}`, {
            headers: {
                'accept': '*/*'
            }
        });
        const result = await response.json();
        
        if (!result.status || !result.data || result.data.length === 0) {
            throw new Error('Gagal mengambil data dari API');
        }
        
        const ig = result.data[0]; // Ambil item pertama dari array data
        
        // Deteksi tipe media berdasarkan URL
        const isVideo = ig.url.includes('.mp4') || ig.url.includes('video');
        
        const mediaType = isVideo ? 'video' : 'image';
        const caption = `🔥 *Instagram ${isVideo ? 'Video' : 'Image'} Downloader*\n\n📱 *Downloaded from:* Instagram\n⏰ *Time:* ${result.timestamp || new Date().toISOString()}\n\n💡 *Gunakan tombol di bawah untuk aksi cepat!*`;
        
        if (isVideo) {
            await conn.sendMessage(
                m.chat, {
                    video: {
                        url: ig.url
                    },
                    caption: caption,
                    footer: `© ${config.name} • Instagram Downloader`,
                    buttons: [
                        { buttonId: `.ig ${link}`, buttonText: { displayText: "🔄 Download Ulang" }, type: 1 },
                        { buttonId: `.menu downloader`, buttonText: { displayText: "📥 Menu Download" }, type: 1 },
                        { buttonId: `.menu`, buttonText: { displayText: "🔙 Menu Utama" }, type: 1 }
                    ],
                    contextInfo: {
                        mentionedJid: [...conn.parseMention(caption)],
                        isForwarded: true,
                        externalAdReply: {
                            mediaType: 2,
                            title: "📱 Instagram Video Downloaded",
                            body: `${config.name} - Download berhasil`,
                            thumbnailUrl: ig.url,
                            sourceUrl: link,
                            renderLargerThumbnail: true,
                            showAdAttribution: true
                        }
                    }
                }, {
                    quoted: m
                });
        } else {
            await conn.sendMessage(
                m.chat, {
                    image: {
                        url: ig.url
                    },
                    caption: caption,
                    footer: `© ${config.name} • Instagram Downloader`,
                    buttons: [
                        { buttonId: `.ig ${link}`, buttonText: { displayText: "🔄 Download Ulang" }, type: 1 },
                        { buttonId: `.menu downloader`, buttonText: { displayText: "📥 Menu Download" }, type: 1 },
                        { buttonId: `.menu`, buttonText: { displayText: "🔙 Menu Utama" }, type: 1 }
                    ],
                    contextInfo: {
                        mentionedJid: [...conn.parseMention(caption)],
                        isForwarded: true,
                        externalAdReply: {
                            mediaType: 1,
                            title: "📱 Instagram Image Downloaded",
                            body: `${config.name} - Download berhasil`,
                            thumbnailUrl: ig.url,
                            sourceUrl: link,
                            renderLargerThumbnail: true,
                            showAdAttribution: true
                        }
                    }
                }, {
                    quoted: m
                });
        }
    } catch (e) {
        m.reply(' *[ ! ]* Eee... Maaf Error Mungkin Lu Kebanyakan Request');
        console.error('Error', e);
    }
};

izuku.help = ['instagram', 'ig', 'instagramdl', 'igdl']
izuku.command = /^(instagram|ig|instagramdl|igdl)$/i;
izuku.tags = ['downloader'];

export default izuku;
