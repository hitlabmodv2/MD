const axios = require('axios');

// Sistem penyimpanan game aktif
let tebakKimiaGame = {};

async function handler(m, { conn, usedPrefix, command }) {
    const chatId = m.chat;
    
    try {
        if (command === 'tebakkimia') {
            // Cek apakah sudah ada game aktif di chat ini
            if (tebakKimiaGame[chatId]) {
                return m.reply(`⚗️ *Game Tebak Kimia masih berlangsung!*

🧪 *Unsur:* ${tebakKimiaGame[chatId].unsur}

💡 *Petunjuk:* ${tebakKimiaGame[chatId].hint || 'Belum ada petunjuk'}

⏰ Waktu tersisa: ${Math.ceil((tebakKimiaGame[chatId].timeout - Date.now()) / 1000)} detik

💰 Hadiah: 500 XP + 100 Limit

Ketik jawaban atau \`.nyerahkimia\` untuk menyerah`);
            }

            m.reply('⚗️ *MENYIAPKAN GAME TEBAK KIMIA...*\n\n📥 Mengambil soal dari server...\n🧪 Memproses unsur kimia...\n⏳ Harap tunggu sebentar...');

            // Ambil data dari API
            const response = await axios.get('https://api.siputzx.my.id/api/games/tebakkimia', {
                headers: {
                    'accept': '*/*',
                    'User-Agent': 'WhatsApp Bot/1.0'
                },
                timeout: 10000
            });

            const data = response.data;
            
            if (!data.status || !data.data) {
                return m.reply('❌ *Gagal mengambil soal!*\nSilakan coba lagi.');
            }

            const gameData = data.data;
            const jawaban = gameData.jawaban || gameData.answer || gameData.lambang;
            const jawabanArray = jawaban.split('/').map(j => j.trim().toUpperCase());

            // Simpan data game
            tebakKimiaGame[chatId] = {
                jawaban: jawabanArray,
                unsur: gameData.unsur || gameData.element || gameData.nama,
                timeout: Date.now() + 120000, // 2 menit
                attempts: 0,
                maxAttempts: 3,
                sender: m.sender
            };

            // Buat hint dari jawaban pertama
            const mainAnswer = jawabanArray[0];
            const hint = mainAnswer.length > 2 ? 
                mainAnswer.substring(0, 1) + '_'.repeat(mainAnswer.length - 1) : 
                '_'.repeat(mainAnswer.length);
            
            tebakKimiaGame[chatId].hint = hint;

            const currentDate = new Date();
            const dateStr = currentDate.toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric', 
                month: 'long',
                day: 'numeric'
            });
            const timeStr = currentDate.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit'
            });

            // Kirim soal
            const caption = `⚗️ *TEBAK KIMIA CHALLENGE* ⚗️

🧪 *Nama Unsur:*
${gameData.unsur || gameData.element || gameData.nama}

💡 *Petunjuk Lambang:*
${hint}

⏰ *Informasi Game:*
• ⏱️ Waktu: 2 menit
• 🎯 Kesempatan: 3x percobaan
• 🏆 Hadiah: 500 XP + 100 Limit

📋 *Cara Bermain:*
• ⚗️ Lihat nama unsur kimia yang diberikan
• ✍️ Ketik lambang unsur kimia (simbol) langsung di chat
• 🆘 Ketik \`.nyerahkimia\` untuk menyerah
• 💡 Ketik \`.hintkimia\` untuk petunjuk lebih detail

📅 *Detail Sesi:*
• 📆 ${dateStr}
• 🕐 ${timeStr}
• 👤 Pemain: ${m.pushName || 'User'}

⚗️ *Chemistry Time!*`;

            await m.reply(caption);

            // Set timeout untuk game
            setTimeout(() => {
                if (tebakKimiaGame[chatId]) {
                    const endDate = new Date();
                    const endTime = endDate.toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    
                    const timeoutMsg = `⏰ *WAKTU HABIS!* ⏰

⚗️ *Game Tebak Kimia Berakhir*

📝 *Jawaban yang Benar:*
🧪 *Unsur:* ${tebakKimiaGame[chatId].unsur}
⚗️ *Lambang:* ${tebakKimiaGame[chatId].jawaban.join(' / ')}

📊 *Detail Sesi:*
• 👤 Pemain: ${tebakKimiaGame[chatId].sender ? global.db?.data?.users?.[tebakKimiaGame[chatId].sender]?.name || 'User' : 'User'}
• ⏰ Berakhir: ${endTime}
• 🎯 Status: Timeout

⚗️ *Ingin main lagi?*
Ketik \`.tebakkimia\` untuk memulai permainan baru!

🧪 *Keep Learning Chemistry!*`;
                    
                    conn.sendMessage(chatId, {
                        text: timeoutMsg
                    }, { quoted: { key: { id: 'timeout' }, message: { conversation: 'Game Timeout' } } });
                    delete tebakKimiaGame[chatId];
                }
            }, 120000);

        } else if (command === 'nyerahkimia') {
            if (!tebakKimiaGame[chatId]) {
                return m.reply('❌ Tidak ada game tebak kimia yang sedang berlangsung!');
            }

            const game = tebakKimiaGame[chatId];
            delete tebakKimiaGame[chatId];

            m.reply(`😔 *Kamu menyerah!*

⚗️ *Jawaban yang benar:*
*Unsur:* ${game.unsur}
*Lambang:* ${game.jawaban.join(' / ')}

🧪 Jangan putus asa! Ketik \`${usedPrefix}tebakkimia\` untuk coba lagi!`);

        } else if (command === 'hintkimia') {
            if (!tebakKimiaGame[chatId]) {
                return m.reply('❌ Tidak ada game tebak kimia yang sedang berlangsung!');
            }

            const game = tebakKimiaGame[chatId];
            const mainAnswer = game.jawaban[0];
            
            // Buat hint yang lebih detail
            const detailedHint = mainAnswer.length > 1 ? 
                mainAnswer.substring(0, Math.ceil(mainAnswer.length * 0.6)) + '_'.repeat(Math.floor(mainAnswer.length * 0.4)) : 
                mainAnswer;

            m.reply(`💡 *Petunjuk Tambahan:*

🔤 *Hint Lambang:* ${detailedHint}
📏 *Panjang:* ${mainAnswer.length} karakter

🧪 *Unsur:* ${game.unsur}

💭 *Tips:* Ingat tabel periodik unsur kimia!

⏰ Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik`);
        }

    } catch (error) {
        console.error('Error dalam tebakkimia:', error);
        m.reply(`❌ *Terjadi kesalahan!*

🔧 *Detail:* ${error.message}

🔄 Silakan coba lagi atau hubungi admin jika masalah berlanjut.`);
    }
}

// Handler untuk jawaban
handler.before = async function(m, { conn, usedPrefix }) {
    const chatId = m.chat;
    
    if (!tebakKimiaGame[chatId] || !m.text) return;
    
    // Skip jika pesan adalah command (dimulai dengan .)
    if (m.text.trim().startsWith('.')) return;
    
    const game = tebakKimiaGame[chatId];
    const userAnswer = m.text.trim().toUpperCase();
    
    // Cek apakah jawaban benar
    const isCorrect = game.jawaban.some(jawaban => jawaban === userAnswer);

    if (isCorrect) {
        // Jawaban benar
        const exp = 500;
        const limit = 100;
        
        // Tambah XP dan limit user
        if (!global.db.data.users[m.sender]) {
            global.db.data.users[m.sender] = {
                exp: 0,
                limit: 0,
                level: 1
            };
        }
        
        global.db.data.users[m.sender].exp += exp;
        global.db.data.users[m.sender].limit += limit;
        
        const correctAnswer = game.jawaban.find(jawaban => jawaban === userAnswer);

        const winDate = new Date();
        const winTime = winDate.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        const winMsg = `🎉 *SELAMAT! JAWABAN BENAR!* 🎉

✅ *Lambang yang benar:*
🧪 *Unsur:* ${game.unsur}
⚗️ *Lambang:* ${correctAnswer}

👤 *Pemenang:* ${m.pushName || 'User'}
⏰ *Waktu Jawab:* ${winTime}

🎁 *Hadiah yang Diterima:*
• 🌟 +${exp} XP
• 💎 +${limit} Limit

📈 *Status Terkini:*
• ⭐ Total XP: ${global.db.data.users[m.sender].exp}
• 💰 Total Limit: ${global.db.data.users[m.sender].limit}

🏆 *Chemistry Master!*
⚗️ Ketik \`.tebakkimia\` untuk tantangan berikutnya!`;

        m.reply(winMsg);

        delete tebakKimiaGame[chatId];
        
    } else {
        // Jawaban salah
        game.attempts++;
        
        if (game.attempts >= game.maxAttempts) {
            // Kesempatan habis
            const failDate = new Date();
            const failTime = failDate.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            
            const failMsg = `❌ *KESEMPATAN HABIS!* ❌

⚗️ *Game Over untuk ${m.pushName || 'User'}*

📝 *Jawaban yang Benar:*
🧪 *Unsur:* ${game.unsur}
⚗️ *Lambang:* ${game.jawaban.join(' / ')}

📊 *Detail Sesi:*
• 👤 Pemain: ${m.pushName || 'User'}
• ⏰ Berakhir: ${failTime}
• 🎯 Status: Kesempatan Habis
• 🔄 Percobaan: ${game.attempts}/${game.maxAttempts}

💪 *Keep Learning!*
⚗️ Ketik \`${usedPrefix}tebakkimia\` untuk mencoba lagi!

⚡ *Chemistry Is Fun!*`;
            
            m.reply(failMsg);
            
            delete tebakKimiaGame[chatId];
        } else {
            const remaining = game.maxAttempts - game.attempts;
            const wrongDate = new Date();
            const wrongTime = wrongDate.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            
            const wrongMsg = `❌ *JAWABAN BELUM TEPAT!* ❌

🎯 *Jawaban Anda:* ${userAnswer}
⏰ *Waktu Jawab:* ${wrongTime}
🔄 *Kesempatan Tersisa:* ${remaining}x percobaan

⏳ *Info Waktu:*
Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik

💡 *Bantuan:*
• Ketik \`.hintkimia\` untuk petunjuk lebih detail
• Ingat tabel periodik unsur kimia
• Lambang biasanya berupa huruf kapital

⚗️ *Keep Trying!*`;
            
            m.reply(wrongMsg);
        }
    }
};

// Plugin definition
handler.command = ['tebakkimia', 'nyerahkimia', 'hintkimia'];
handler.help = ['tebakkimia', 'nyerahkimia', 'hintkimia'];
handler.tags = ['game'];
handler.limit = false;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;