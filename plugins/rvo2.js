const { downloadMediaMessage } = require('@adiwajshing/baileys');
const pino = require('pino');

// Fungsi untuk ekstrak media dari berbagai struktur pesan
function extractMediaFromMessage(quotedMsg) {
    if (!quotedMsg) return null;
    
    let targetMessage = quotedMsg;

    // Check if it's wrapped in ephemeral message
    if (quotedMsg.ephemeralMessage?.message) {
        targetMessage = quotedMsg.ephemeralMessage.message;
    }

    // Check if it's a viewOnceMessage wrapper
    if (quotedMsg.viewOnceMessage?.message) {
        targetMessage = quotedMsg.viewOnceMessage.message;
    }

    // Check all possible media types
    const mediaTypes = [
        'imageMessage',
        'videoMessage', 
        'audioMessage',
        'documentMessage',
        'stickerMessage'
    ];

    // First check direct media in the quoted message
    for (const mediaType of mediaTypes) {
        if (quotedMsg[mediaType]) {
            return {
                mediaMessage: quotedMsg[mediaType],
                mediaType: mediaType,
                isViewOnce: quotedMsg[mediaType].viewOnce === true || 
                           quotedMsg.viewOnceMessage || 
                           quotedMsg.ephemeralMessage?.message?.[mediaType]?.viewOnce === true
            };
        }
    }

    // Then check in targetMessage
    for (const mediaType of mediaTypes) {
        if (targetMessage[mediaType]) {
            return {
                mediaMessage: targetMessage[mediaType],
                mediaType: mediaType,
                isViewOnce: targetMessage[mediaType].viewOnce === true || 
                           quotedMsg.viewOnceMessage || 
                           quotedMsg.ephemeralMessage?.message?.[mediaType]?.viewOnce === true
            };
        }
    }

    // NEW: Check for direct ViewOnce media properties at top level
    // ViewOnce messages in WhatsApp Web sometimes have media properties directly
    if (quotedMsg.mimetype && quotedMsg.url && quotedMsg.mediaKey && quotedMsg.viewOnce) {
        // Determine media type based on mimetype
        let detectedMediaType = 'imageMessage'; // default
        if (quotedMsg.mimetype.startsWith('video/')) {
            detectedMediaType = 'videoMessage';
        } else if (quotedMsg.mimetype.startsWith('audio/')) {
            detectedMediaType = 'audioMessage';
        } else if (quotedMsg.mimetype.startsWith('application/') || quotedMsg.mimetype.includes('document')) {
            detectedMediaType = 'documentMessage';
        } else if (quotedMsg.mimetype.includes('webp')) {
            detectedMediaType = 'stickerMessage';
        }

        return {
            mediaMessage: {
                url: quotedMsg.url,
                mimetype: quotedMsg.mimetype,
                fileSha256: quotedMsg.fileSha256,
                fileLength: quotedMsg.fileLength,
                height: quotedMsg.height,
                width: quotedMsg.width,
                mediaKey: quotedMsg.mediaKey,
                fileEncSha256: quotedMsg.fileEncSha256,
                directPath: quotedMsg.directPath,
                mediaKeyTimestamp: quotedMsg.mediaKeyTimestamp,
                jpegThumbnail: quotedMsg.jpegThumbnail,
                viewOnce: quotedMsg.viewOnce
            },
            mediaType: detectedMediaType,
            isViewOnce: true
        };
    }

    return null;
}

// Fungsi untuk cek apakah pesan adalah view once
function isViewOnceMessage(quotedMsg) {
    // Direct view once check
    if (quotedMsg?.viewOnce === true) return true;
    
    // Wrapped view once check
    if (quotedMsg?.viewOnceMessage) return true;
    if (quotedMsg?.ephemeralMessage?.message) {
        const ephemeralMsg = quotedMsg.ephemeralMessage.message;
        if (ephemeralMsg.viewOnceMessage) return true;
    }

    // Direct media view once check
    const mediaTypes = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage'];
    for (const type of mediaTypes) {
        if (quotedMsg[type]?.viewOnce) return true;
    }

    return false;
}

// Handler utama untuk fitur .rvo2
let handler = async (m, { conn, args }) => {
    try {
        // Cek apakah ada quoted message
        if (!m.quoted) {
            return m.reply(`⚠️ *Cara Penggunaan ViewOnce V2*

📋 *Command:* .rvo2
🔄 *Action:* Reply pesan view once untuk menyimpan media

✅ *Format yang Didukung:*
• 🖼️ Gambar View Once
• 🎥 Video View Once  
• 🎵 Audio View Once
• 📄 Dokumen View Once
• 🏷️ Sticker View Once

📨 *Fitur V2:*
• Media disimpan permanen di chat Anda
• Support semua format media
• Anti delete protection
• Format caption enhanced

💡 *Cara Pakai:*
1. Reply pesan view once
2. Ketik: .rvo2
3. Media akan dikirim ke chat Anda

🔐 ViewOnce V2 - Save & Preserve Media`);
        }

        // Enhanced media detection
        const quotedMsg = m.quoted.message || m.quoted;
        const mediaInfo = extractMediaFromMessage(quotedMsg);
        const isViewOnce = isViewOnceMessage(quotedMsg);

        // Check if we found media
        if (!mediaInfo) {
            return m.reply(`❌ *Media Tidak Terdeteksi*

Pastikan Anda reply ke pesan yang berisi media (gambar, video, audio, dokumen, atau sticker).

💡 *Tips:*
• Pastikan reply ke pesan ViewOnce yang valid
• Media harus masih bisa diakses
• Coba dengan ViewOnce media yang baru`);
        }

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

        // Loading message dengan progress
        const loadingMsg = await m.reply(`🔄 *Memproses ViewOnce V2...*

⏳ Menganalisis media...
🔍 Membaca ViewOnce message...
📥 Mempersiapkan download...

_Mohon tunggu sebentar..._`);

        // Create message key for download
        const messageKey = {
            remoteJid: m.chat || '',
            fromMe: false,
            id: m.quoted?.id || '',
            participant: m.quoted?.sender || ''
        };

        // Create proper message structure for download
        let downloadMessage = {};
        downloadMessage[mediaInfo.mediaType] = mediaInfo.mediaMessage;

        try {
            // Update loading
            setTimeout(async () => {
                try {
                    await conn.sendMessage(m.chat, {
                        text: `🔄 *Memproses ViewOnce V2...*

✅ Media terdeteksi!
⬇️ Sedang mendownload...
📤 Mempersiapkan pengiriman...

_Hampir selesai..._`,
                        edit: loadingMsg.key
                    });
                } catch (err) {}
            }, 1000);

            // Download media
            const mediaBuffer = await downloadMediaMessage(
                { key: messageKey, message: downloadMessage },
                'buffer',
                {},
                { 
                    logger: pino({ level: 'silent' }), 
                    reuploadRequest: conn.updateMediaMessage 
                }
            );

            if (!mediaBuffer) {
                throw new Error('Failed to download media');
            }

            // Get media type display name
            let mediaTypeDisplay = '';
            let messageToSend = {};
            
            // Target adalah pengguna sendiri - jika di grup, kirim ke private chat pengguna
            const targetJid = m.chat.endsWith('@g.us') ? m.sender : m.chat;
            
            // Format caption yang simpel dan bagus
            const originalCaption = m.quoted.caption || '';
            
            const createCaption = (type) => {
                return `🔓 *ViewOnce V2 - Media Tersimpan*

🎯 Type: ${type}
📅 Waktu: ${jakartaTime} WIB
💬 Caption: ${originalCaption || 'Tidak ada caption'}
${m.chat.endsWith('@g.us') ? `👥 Dari Grup: ${m.chat}` : ''}
✅ Status: Berhasil disimpan

🔐 ViewOnce V2 - Media Protection`;
            };

            // Send media based on type
            switch (mediaInfo.mediaType) {
                case 'imageMessage':
                    mediaTypeDisplay = '🖼️ Gambar';
                    messageToSend = {
                        image: mediaBuffer,
                        caption: createCaption(mediaTypeDisplay)
                    };
                    break;
                    
                case 'videoMessage':
                    mediaTypeDisplay = '🎥 Video';
                    messageToSend = {
                        video: mediaBuffer,
                        caption: createCaption(mediaTypeDisplay)
                    };
                    break;
                    
                case 'audioMessage':
                    mediaTypeDisplay = '🎵 Audio';
                    messageToSend = {
                        audio: mediaBuffer,
                        mimetype: mediaInfo.mediaMessage.mimetype || 'audio/mp4',
                        ptt: mediaInfo.mediaMessage.ptt || false
                    };
                    break;
                    
                case 'documentMessage':
                    mediaTypeDisplay = '📄 Dokumen';
                    messageToSend = {
                        document: mediaBuffer,
                        fileName: mediaInfo.mediaMessage.fileName || 'document',
                        mimetype: mediaInfo.mediaMessage.mimetype || 'application/octet-stream',
                        caption: createCaption(mediaTypeDisplay)
                    };
                    break;
                    
                case 'stickerMessage':
                    mediaTypeDisplay = '🏷️ Sticker';
                    messageToSend = {
                        sticker: mediaBuffer
                    };
                    break;
                    
                default:
                    throw new Error('Unsupported media type');
            }

            // Send media message ke chat pengguna sendiri
            await conn.sendMessage(targetJid, messageToSend);
            
            // Send caption terpisah untuk audio dan sticker
            if (mediaInfo.mediaType === 'audioMessage' || mediaInfo.mediaType === 'stickerMessage') {
                await conn.sendMessage(targetJid, {
                    text: createCaption(mediaTypeDisplay)
                });
            }

            // Update loading message ke success dengan informasi tambahan jika di grup
            const successLocation = m.chat.endsWith('@g.us') ? 'Private Chat Anda' : 'Chat ini';
            try {
                await conn.sendMessage(m.chat, {
                    text: `✅ *ViewOnce V2 Berhasil!*

🎯 Media Type: ${mediaTypeDisplay}
📱 Dikirim ke: ${successLocation}
⏰ Waktu: ${jakartaTime} WIB
${m.chat.endsWith('@g.us') ? '\n👥 Media dari grup otomatis dikirim ke private chat Anda untuk privasi' : ''}

🔐 Media ViewOnce telah berhasil disimpan permanen!`,
                    edit: loadingMsg.key
                });
            } catch (editError) {
                // Fallback jika edit gagal
                return m.reply(`✅ *ViewOnce V2 Berhasil!*

🎯 Media Type: ${mediaTypeDisplay}
📱 Disimpan ke: Chat Anda
⏰ Waktu: ${jakartaTime} WIB

🔐 Media ViewOnce telah berhasil disimpan permanen!`);
            }

        } catch (downloadError) {
            console.error('Download error:', downloadError);
            
            // Update loading message ke error
            try {
                await conn.sendMessage(m.chat, {
                    text: `❌ *Error Download Media*

🚫 Gagal mendownload media ViewOnce
📋 Error: ${downloadError.message}

💡 *Troubleshooting:*
• Pastikan ViewOnce media masih valid
• Coba dengan media ViewOnce yang baru
• Media mungkin sudah expire`,
                    edit: loadingMsg.key
                });
            } catch (editError) {
                return m.reply(`❌ *Error Download Media*

🚫 Gagal mendownload media ViewOnce
📋 Error: ${downloadError.message}

💡 *Troubleshooting:*
• Pastikan ViewOnce media masih valid
• Coba dengan media ViewOnce yang baru
• Media mungkin sudah expire`);
            }
        }

    } catch (error) {
        console.error('RVO2 Handler Error:', error);
        return m.reply(`❌ *System Error*

🚫 Terjadi kesalahan sistem
📋 Error: ${error.message}

💡 Silakan coba lagi dalam beberapa saat`);
    }
};

handler.help = ['rvo2'];
handler.tags = ['tools'];
handler.command = /^(rvo2)$/i;

module.exports = handler;