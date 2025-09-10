const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');

function loadConfig() {
    try {
        const configPath = path.join(process.cwd(), 'config.json');
        if (fs.existsSync(configPath)) {
            const configData = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(configData);
        }
    } catch (error) {
        // Silent error
    }
    return {
        bot: { mode: 'public', prefix: '.', owner: '', botNumber: '' },
        sticker: { packname: 'Kashiwada-san Bot', author: '© Kashiwada-san' }
    };
}

function checkAccess(senderNumber, config, fromMe = false) {
    const botMode = config?.bot?.mode || 'public';

    if (botMode === 'public') {
        return true;
    }

    const botNumber = config?.bot?.botNumber;
    const ownerNumber = config?.bot?.owner;

    const cleanSender = senderNumber?.split('@')[0]?.split(':')[0];
    const cleanBot = botNumber?.split('@')[0]?.split(':')[0];
    const cleanOwner = ownerNumber?.split('@')[0]?.split(':')[0];

    const isBotNumber = cleanSender === cleanBot;
    const isOwnerNumber = cleanSender === cleanOwner;
    const isFromMe = fromMe === true;

    return isFromMe || isBotNumber || isOwnerNumber;
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
    try {
        const config = loadConfig();

        // Check access based on bot mode
        const senderJid = m.sender;
        const fromMe = m.key?.fromMe || false;

        if (!checkAccess(senderJid, config, fromMe)) {
            return; // Silent exit for unauthorized users in self mode
        }

        // Extract text
        let qcText = text?.trim() || '';

        // If no text provided, show help
        if (!qcText) {
            const helpText = `╭━━━『 💬 QUOTE CARD CREATOR 』━━━❀
┃ 
┃ 📝 *Cara penggunaan:*
┃ 
┃ ${usedPrefix}qc [teks yang ingin dijadikan quote]
┃ 
┃ 📋 *Contoh penggunaan:*
┃ • ${usedPrefix}qc Halo semua!
┃ • ${usedPrefix}qc @62812345678 Quotes kamu keren!
┃ • ${usedPrefix}qc 081234567890 Semangat terus!
┃ • Reply pesan lalu ${usedPrefix}qc Quotes untuk orang ini
┃ 
┃ 👤 *Target foto profil:*
┃ • Reply pesan: Gunakan PP orang yang direply
┃ • Mention: ${usedPrefix}qc @username teks quote
┃ • Nomor: ${usedPrefix}qc 62812345678 teks quote
┃ • Default: Gunakan PP pengirim jika tidak ada target
┃ 
┃ 🎨 *Fitur:*
┃ • Auto deteksi target user untuk PP
┃ • Background hitam elegan & kontras tinggi
┃ • Format optimal untuk sticker
┃ • Ukuran 512x512 standar WhatsApp
┃ 
┃ 📦 *Info sticker pack:*
┃ • Pack: ${config.sticker?.packname || 'Kashiwada-san Bot'}
┃ • Author: ${config.sticker?.author || '© Kashiwada-san'}
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

_Ketik ${usedPrefix}qc diikuti teks untuk membuat quote card!_`;

            return await m.reply(helpText);
        }

        // Send processing message
        await m.reply("⏳ Sedang membuat quote card sticker...");

        // Get user profile picture - check if there's a target user mentioned
        let ppuser;
        let targetJid = null;
        let targetName = "";

        // Check if message is from bot itself (fromMe = true)
        const isFromBot = fromMe;

        if (isFromBot) {
            // If bot is using the command, use bot's own profile picture by default
            targetJid = conn.user?.id?.split(':')[0] + '@s.whatsapp.net';
            targetName = "Bot";
        } else {
            // For regular users, use existing logic

            // Priority 1: Check if replying to someone's message
            if (m.quoted?.sender) {
                targetJid = m.quoted.sender;
                targetName = targetJid.split('@')[0];
            }

            // Priority 2: Check for mentions
            if (!targetJid && m.mentionedJid?.length > 0) {
                targetJid = m.mentionedJid[0];
                targetName = targetJid.split('@')[0];
            }

            // Priority 3: Extract number from text (@62812345678 format)
            if (!targetJid) {
                const mentionMatch = qcText.match(/@(\d+)/);
                if (mentionMatch) {
                    let number = mentionMatch[1];
                    // Format number properly
                    if (number.startsWith('0')) {
                        number = '62' + number.substring(1);
                    } else if (!number.startsWith('62')) {
                        number = '62' + number;
                    }
                    targetJid = number + '@s.whatsapp.net';
                    targetName = number;
                    // Remove the mention from qcText
                    qcText = qcText.replace(/@\d+/g, '').trim();
                }
            }

            // Priority 4: Extract phone number from text
            if (!targetJid) {
                const phoneMatch = qcText.match(/(?:\+?62|0)[\s-]?(\d{1,4})[\s-]?(\d{1,4})[\s-]?(\d{1,4})[\s-]?(\d{0,4})/);
                if (phoneMatch) {
                    let number = phoneMatch[0].replace(/[\s-]/g, '');
                    if (number.startsWith('0')) {
                        number = '62' + number.substring(1);
                    } else if (!number.startsWith('62')) {
                        number = '62' + number;
                    }
                    targetJid = number + '@s.whatsapp.net';
                    targetName = number;
                    // Remove the phone number from qcText
                    qcText = qcText.replace(/(?:\+?62|0)[\s-]?(\d{1,4})[\s-]?(\d{1,4})[\s-]?(\d{1,4})[\s-]?(\d{0,4})/, '').trim();
                }
            }

            // If no target specified, use sender's profile picture (original behavior)
            if (!targetJid) {
                targetJid = m.sender;
                targetName = "You";
            }
        }

        try {
            ppuser = await conn.profilePictureUrl(targetJid, 'image');
        } catch (err) {
            ppuser = 'https://telegra.ph/file/a059a6a734ed202c879d3.jpg';
        }

        // Use black background for better text visibility and elegant look
        const backgroundColor = "#000000";

        // Prepare JSON for quote API dengan ukuran yang optimal untuk sticker
        const json = {
            "type": "quote",
            "format": "png",
            "backgroundColor": backgroundColor,
            "width": 512,  // Ukuran optimal untuk sticker
            "height": 512, // Ukuran optimal untuk sticker
            "scale": 2,
            "messages": [
                {
                    "entities": [],
                    "avatar": true,
                    "from": {
                        "id": 1,
                        "name": m.pushName || "Anonymous",
                        "photo": {
                            "url": ppuser
                        }
                    },
                    "text": qcText,
                    "replyMessage": {}
                }
            ]
        };

        try {
            // Make request to quote API
            const response = await axios.post('https://bot.lyo.su/quote/generate', json, {
                headers: {'Content-Type': 'application/json'},
                timeout: 30000
            });

            if (!response.data || !response.data.result || !response.data.result.image) {
                throw new Error('API response tidak valid');
            }

            // Convert base64 to buffer
            const buffer = Buffer.from(response.data.result.image, 'base64');

            if (!buffer || buffer.length === 0) {
                throw new Error('Gagal mengkonversi gambar');
            }

            // Create sticker using wa-sticker-formatter for proper format
            const stickerMetadata = {
                pack: config.sticker?.packname || 'Kashiwada-san Bot',
                author: config.sticker?.author || '© Kashiwada-san',
                type: StickerTypes.FULL,
                categories: ['💬', '🗨️'],
                quality: 100,
                background: 'transparent'
            };

            // Create sticker instance
            const sticker = new Sticker(buffer, stickerMetadata);
            const stickerBuffer = await sticker.toBuffer();

            if (!stickerBuffer || stickerBuffer.length === 0) {
                throw new Error('Gagal membuat sticker dari quote card');
            }

            // Send sticker with proper mimetype
            await conn.sendMessage(m.chat, {
                sticker: stickerBuffer,
                mimetype: 'image/webp'
            }, { quoted: m });

            // Send success message
            const successText = `╭━━━『 ✅ QUOTE CARD BERHASIL 』━━━❀
┃ 
┃ 💬 *Quote card sticker berhasil dibuat!*
┃ 👤 Profile Picture: ${targetName}
┃ 📦 Pack: ${stickerMetadata.pack}
┃ ✍️ Author: ${stickerMetadata.author}
┃ 🎨 Background: Black (Elegant Style)
┃ 📏 Size: 512x512px (Optimal)
┃ 
┃ 💡 *Tips:*
┃ • Sticker sudah terkirim di atas ⬆️
┃ • Ukuran dioptimalkan untuk WhatsApp
┃ • Format WebP untuk kualitas terbaik
┃ • Background hitam untuk kontras maksimal
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

_Quote: "${qcText}"_`;

            await m.reply(successText);

        } catch (apiError) {
            const errorText = `╭━━━『 ❌ ERROR QUOTE CARD 』━━━❀
┃ 
┃ 💥 *Gagal membuat quote card sticker!*
┃ 
┃ 🔧 *Kemungkinan penyebab:*
┃ • API quote generator sedang down
┃ • Koneksi internet tidak stabil
┃ • Teks terlalu panjang
┃ • Server sedang overload
┃ 
┃ 💡 *Solusi:*
┃ • Coba lagi dalam beberapa saat
┃ • Gunakan teks yang lebih pendek
┃ • Periksa koneksi internet
┃ • Hindari karakter khusus yang aneh
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

_Silakan coba lagi dengan teks yang berbeda!_`;

            await m.reply(errorText);
        }

    } catch (error) {
        const generalErrorText = `╭━━━『 ❌ SYSTEM ERROR 』━━━❀
┃ 
┃ 💥 *Terjadi kesalahan sistem!*
┃ 
┃ 🔧 *Kemungkinan penyebab:*
┃ • Bot sedang mengalami gangguan
┃ • Memory atau CPU overload
┃ • Network connection error
┃ • Sticker formatter error
┃ 
┃ 💡 *Solusi:*
┃ • Tunggu beberapa saat lalu coba lagi
┃ • Restart bot jika diperlukan
┃ • Periksa status sistem
┃ • Contact admin jika masalah berlanjut
┃ 
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━❀

_Mohon maaf atas ketidaknyamanan ini!_`;

        await m.reply(generalErrorText);
    }
};

handler.help = ['qc *[text]*'];
handler.tags = ['sticker'];
handler.command = ['qc', 'quotecreator', 'quotecard'];
handler.limit = true;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;