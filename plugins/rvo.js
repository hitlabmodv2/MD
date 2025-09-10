let handler = async (m, { conn }) => {
    try {
        // Cek apakah ada quoted message
        if (!m.quoted) {
            return m.reply(`⚠️ *CARA PENGGUNAAN VIEW ONCE REVEALER* ⚠️

📋 *Command:* .rvo
🔄 *Action:* Reply pesan view once yang ingin dibuka

✅ *Format yang Didukung:*
• 🖼️ Gambar View Once
• 🎥 Video View Once  
• 🎵 Audio View Once
• 📄 Dokumen View Once
• 🏷️ Sticker View Once

💡 *Contoh Penggunaan:*
1. Reply pesan view once
2. Ketik: .rvo
3. Media akan ditampilkan ulang di chat

🔐 *View Once Revealer - Ready to Use!*`);
        }

        // Cek apakah quoted message adalah view once
        const quotedMessage = m.quoted.message || m.quoted;
        let isViewOnce = false;
        let mediaType = null;

        // Cek berbagai tipe view once
        if (quotedMessage.viewOnceMessage || quotedMessage.viewOnceMessageV2 || quotedMessage.viewOnceMessageV2Extension) {
            isViewOnce = true;
        }

        // Cek media types
        const mediaTypes = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage'];
        for (const type of mediaTypes) {
            if (quotedMessage[type] || quotedMessage.viewOnceMessage?.message?.[type]) {
                mediaType = type;
                if (quotedMessage[type]?.viewOnce || quotedMessage.viewOnceMessage) {
                    isViewOnce = true;
                }
                break;
            }
        }

        // NEW: Check for direct ViewOnce media properties (WhatsApp Web structure)
        if (!mediaType && quotedMessage.mimetype && quotedMessage.url && quotedMessage.mediaKey && quotedMessage.viewOnce) {
            console.log('🔍 RVO: Found direct ViewOnce media properties');
            
            // Determine media type based on mimetype
            if (quotedMessage.mimetype.startsWith('video/')) {
                mediaType = 'videoMessage';
            } else if (quotedMessage.mimetype.startsWith('audio/')) {
                mediaType = 'audioMessage';
            } else if (quotedMessage.mimetype.startsWith('application/') || quotedMessage.mimetype.includes('document')) {
                mediaType = 'documentMessage';
            } else if (quotedMessage.mimetype.includes('webp')) {
                mediaType = 'stickerMessage';
            } else {
                mediaType = 'imageMessage'; // default for images
            }
            
            isViewOnce = true;
        }

        if (!mediaType) {
            return m.reply(`❌ *MEDIA TIDAK TERDETEKSI* ❌

🔍 *Analisis:*
• Quoted message tidak mengandung media
• Pastikan reply ke pesan yang berisi gambar, video, atau media lainnya

✅ *Format Yang Didukung:*
• 🖼️ Gambar View Once
• 🎥 Video View Once  
• 🎵 Audio View Once
• 📄 Dokumen View Once
• 🏷️ Sticker View Once

💡 *Tips:*
• Reply ke pesan view once yang valid
• Media harus masih dapat diakses

❌ Tidak dapat memproses - pastikan ini adalah media view once!`);
        }

        // Loading message
        await m.reply(`🔄 *SEDANG MEMPROSES VIEW ONCE...* 🔄

📱 Menganalisis media...
🔓 Membuka view once protection...
⚡ Mengunduh dan memproses...

⏳ Harap tunggu sebentar...`);

        // Waktu Jakarta yang akurat
        const jakartaTime = new Date().toLocaleString('id-ID', {
            timeZone: 'Asia/Jakarta',
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        const formatCaption = (type, originalCaption = '') => {
            return `🔓 *VIEW ONCE MEDIA REVEALED* 🔓

🎯 *Type:* ${type}
📅 *Waktu:* ${jakartaTime} WIB
💬 *Caption:* ${originalCaption || 'No caption'}
📱 *Sender:* ${m.quoted?.pushName || m.pushName || 'Unknown'}
✅ *Status:* Successfully Opened
${isViewOnce ? '🔐 *View Once:* Berhasil dibuka!' : '📷 *Media:* Berhasil diunduh!'}

✨ *ViewOnce Features:*
• Media permanen tersimpan
• Anti delete protection
• Support semua media type
• Enhanced caption format

📱 ViewOnce media telah berhasil dibuka!
🔐 View Once Revealer - Bot WhatsApp`;
        };

        try {
            // Download media menggunakan fungsi bot yang tersedia
            const buffer = await m.quoted.download();

            if (!buffer) {
                throw new Error('Failed to download media buffer');
            }

            const originalCaption = m.quoted.caption || '';
            let mediaTypeDisplay = '';
            let sendOptions = {};

            // Handle different media types
            switch (mediaType) {
                case 'imageMessage':
                    mediaTypeDisplay = '🖼️ Image';
                    sendOptions = {
                        image: buffer,
                        caption: formatCaption(mediaTypeDisplay, originalCaption)
                    };
                    break;

                case 'videoMessage':
                    mediaTypeDisplay = '🎥 Video';
                    sendOptions = {
                        video: buffer,
                        caption: formatCaption(mediaTypeDisplay, originalCaption)
                    };
                    break;

                case 'audioMessage':
                    mediaTypeDisplay = '🎵 Audio';
                    sendOptions = {
                        audio: buffer,
                        mimetype: 'audio/mp4',
                        ptt: false
                    };
                    // Send audio first, then caption separately
                    await conn.sendMessage(m.chat, sendOptions, { quoted: m });
                    return m.reply(formatCaption(mediaTypeDisplay, originalCaption));

                case 'documentMessage':
                    mediaTypeDisplay = '📄 Document';
                    sendOptions = {
                        document: buffer,
                        caption: formatCaption(mediaTypeDisplay, originalCaption),
                        mimetype: 'application/octet-stream',
                        fileName: 'ViewOnce_Document'
                    };
                    break;

                case 'stickerMessage':
                    mediaTypeDisplay = '🏷️ Sticker';
                    sendOptions = {
                        sticker: buffer
                    };
                    // Send sticker first, then caption separately
                    await conn.sendMessage(m.chat, sendOptions, { quoted: m });
                    return m.reply(`🏷️ *STICKER VIEW ONCE REVEALED* 🏷️

✅ Sticker view once berhasil dibuka!
📅 Waktu: ${jakartaTime} WIB
📱 Sender: ${m.quoted?.pushName || 'Unknown'}
${isViewOnce ? '🔐 View Once berhasil dibuka!' : '📷 Sticker berhasil diunduh!'}

🔓 View Once Revealer - Sticker Success!`);

                default:
                    throw new Error(`Unsupported media type: ${mediaType}`);
            }

            // Send media to same chat with quoted message
            await conn.sendMessage(m.chat, sendOptions, { quoted: m });

        } catch (downloadError) {
            console.error('RVO Download Error:', downloadError);
            return m.reply(`❌ *GAGAL MENGUNDUH MEDIA* ❌

*Detail Error:*
${downloadError.message}

*Kemungkinan Penyebab:*
• Media sudah expired/kadaluarsa
• Koneksi internet tidak stabil  
• Format media tidak didukung
• Server WhatsApp bermasalah
• View once sudah tidak dapat diakses

*Tips Solusi:*
• Pastikan media view once masih baru
• Coba reply ulang media view once yang lebih fresh
• Restart bot jika error berlanjut
• Hubungi admin jika masalah persisten

🔧 ViewOnce Error Handler`);
        }

    } catch (error) {
        console.error('RVO System Error:', error);
        return m.reply(`❌ *SISTEM ERROR* ❌

*Detail Error:*
${error.message}

*Solusi:*
• Restart bot jika error berlanjut
• Hubungi admin jika masalah persisten
• Coba gunakan command lain terlebih dahulu

⚠️ System Error Handler - RVO Plugin`);
    }
};

handler.help = ['rvo'];
handler.command = ['rvo', 'viewonce', 'readviewonce'];
handler.tags = ['tools'];
handler.limit = true;
handler.group = false;  // Bisa digunakan di private dan grup
handler.premium = false;
handler.owner = false;

module.exports = handler;