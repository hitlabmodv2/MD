// 📱 QR Code Generator Plugin
// 🌸 Kashiwada-san Bot
// ⚡ Plugin: qr.js

const axios = require('axios');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');

let rin = {
    help: ['qr', 'qrcode'],
    command: ['qr', 'qrcode'],
    tags: ['tools'],
    limit: true,
    code: async (m, { conn, text, usedPrefix, command }) => {
        try {
            // If no text provided, show help
            if (!text) {
                const helpText = `📱 *QR CODE GENERATOR* 📱

🌸 *Cara Penggunaan:*
• ${usedPrefix}qr [teks] - Buat QR code dari teks
• ${usedPrefix}qr [url] - Buat QR code dari link
• ${usedPrefix}qr [nomor] - Buat QR code WhatsApp

📋 *Contoh:*
• ${usedPrefix}qr Hello World!
• ${usedPrefix}qr https://www.google.com
• ${usedPrefix}qr 628123456789
• ${usedPrefix}qr Kashiwada-san adalah yang terbaik!

📱 *Fitur:*
• ✅ QR code berkualitas tinggi
• ✅ Format sticker WhatsApp
• ✅ Design minimalis dan jelas
• ✅ Ukuran optimal 512x512px
• ✅ Support semua teks & URL

💡 *Tips:*
• QR code bisa discan dengan kamera HP
• Cocok untuk sharing link atau info
• Otomatis jadi sticker WhatsApp

📦 *Info Sticker:*
• Pack: Kashiwada-san Bot
• Author: © Kashiwada-san

🌸 _Masukkan teks yang ingin dijadikan QR code!_`;

                return m.reply(helpText);
            }

            // Send processing message
            await m.reply('📱 *Sedang membuat QR code...*\n⏳ Mohon tunggu sebentar...');

            try {
                // Generate QR Code using multiple APIs for reliability
                let qrBuffer;

                // API 1: QR Server (primary)
                try {
                    const qrUrl1 = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(text)}&bgcolor=ffffff&color=000000&format=png`;
                    
                    const response1 = await axios.get(qrUrl1, {
                        responseType: 'arraybuffer',
                        timeout: 15000,
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                        }
                    });

                    if (response1.data && response1.data.byteLength > 0) {
                        qrBuffer = Buffer.from(response1.data);
                    }
                } catch (error) {
                    console.log('QR API 1 failed, trying fallback...');
                }

                // API 2: Quickchart fallback
                if (!qrBuffer) {
                    try {
                        const qrUrl2 = `https://quickchart.io/qr?text=${encodeURIComponent(text)}&size=512&format=png&dark=000000&light=ffffff`;
                        
                        const response2 = await axios.get(qrUrl2, {
                            responseType: 'arraybuffer',
                            timeout: 15000,
                            headers: {
                                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                            }
                        });

                        if (response2.data && response2.data.byteLength > 0) {
                            qrBuffer = Buffer.from(response2.data);
                        }
                    } catch (error) {
                        console.log('QR API 2 failed, trying final fallback...');
                    }
                }

                // API 3: Google Charts API final fallback
                if (!qrBuffer) {
                    const qrUrl3 = `https://chart.googleapis.com/chart?chs=512x512&cht=qr&chl=${encodeURIComponent(text)}&choe=UTF-8&chld=H|0`;
                    
                    const response3 = await axios.get(qrUrl3, {
                        responseType: 'arraybuffer',
                        timeout: 15000,
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                        }
                    });

                    if (response3.data && response3.data.byteLength > 0) {
                        qrBuffer = Buffer.from(response3.data);
                    }
                }

                if (!qrBuffer || qrBuffer.length === 0) {
                    throw new Error('Gagal membuat QR code dari semua API');
                }

                // Create sticker using wa-sticker-formatter
                const stickerMetadata = {
                    pack: 'Kashiwada-san Bot',
                    author: '© Kashiwada-san',
                    type: StickerTypes.FULL,
                    categories: ['📱', '🔗'],
                    quality: 100,
                    background: 'transparent'
                };

                // Create sticker instance
                const sticker = new Sticker(qrBuffer, stickerMetadata);
                const stickerBuffer = await sticker.toBuffer();

                if (!stickerBuffer || stickerBuffer.length === 0) {
                    throw new Error('Gagal membuat sticker dari QR code');
                }

                // Send sticker
                await conn.sendMessage(m.chat, {
                    sticker: stickerBuffer,
                    mimetype: 'image/webp'
                }, { quoted: m });

                // Send success message
                const successText = `✅ *QR CODE BERHASIL DIBUAT!*

📱 *Detail QR Code:*
📝 Data: ${text.length > 50 ? text.substring(0, 50) + '...' : text}
📏 Ukuran: 512x512px
🎨 Format: WebP Sticker
📦 Pack: ${stickerMetadata.pack}
✍️ Creator: ${stickerMetadata.author}

💡 *Cara Gunakan:*
• Scan QR code dengan kamera HP
• Buka aplikasi QR scanner
• Arahkan kamera ke QR code
• Otomatis akan terbuka link/teks

🌸 _QR code siap digunakan! Scan dan bagikan._`;

                await m.reply(successText);

            } catch (apiError) {
                console.error('QR Code API Error:', apiError);
                
                const errorText = `❌ *GAGAL MEMBUAT QR CODE*

🚫 *Error:* ${apiError.message}

🔧 *Kemungkinan Penyebab:*
• API QR code sedang down
• Koneksi internet tidak stabil
• Teks terlalu panjang (max 2000 karakter)
• Server sedang overload

💡 *Solusi:*
• Coba lagi dalam beberapa saat
• Gunakan teks yang lebih pendek
• Periksa koneksi internet
• Hindari karakter khusus aneh

🌸 _Silakan coba lagi dengan teks yang berbeda!_`;

                await m.reply(errorText);
            }

        } catch (error) {
            console.error('QR Code Handler Error:', error);
            
            const generalErrorText = `❌ *SYSTEM ERROR*

💥 *Terjadi kesalahan sistem!*

🔧 *Kemungkinan Penyebab:*
• Bot sedang mengalami gangguan
• Memory atau CPU overload
• Network connection error
• Sticker formatter error

💡 *Solusi:*
• Tunggu beberapa saat lalu coba lagi
• Restart bot jika diperlukan
• Periksa status sistem
• Contact admin jika masalah berlanjut

🌸 _Mohon maaf atas ketidaknyamanan ini!_`;

            await m.reply(generalErrorText);
        }
    }
};

module.exports = rin;