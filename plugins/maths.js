const axios = require('axios');

// Sistem penyimpanan game aktif
let mathsGame = {};

async function handler(m, { conn, usedPrefix, command }) {
    const chatId = m.chat;
    
    try {
        if (command === 'maths') {
            // Cek apakah sudah ada game aktif di chat ini
            if (mathsGame[chatId]) {
                return m.reply(`🔢 *Game Matematika masih berlangsung!*

➗ *Soal:* ${mathsGame[chatId].soal}

💡 *Petunjuk:* ${mathsGame[chatId].hint || 'Belum ada petunjuk'}

⏰ Waktu tersisa: ${Math.ceil((mathsGame[chatId].timeout - Date.now()) / 1000)} detik

💰 Hadiah: 500 XP + 100 Limit

Ketik jawaban atau \`.nyerahmath\` untuk menyerah`);
            }

            m.reply('🔢 *MENYIAPKAN GAME MATEMATIKA...*\n\n📥 Mengambil soal dari server...\n➗ Memproses operasi matematika...\n⏳ Harap tunggu sebentar...');

            // Ambil data dari API
            const response = await axios.get('https://api.siputzx.my.id/api/games/maths', {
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
            const jawaban = gameData.jawaban || gameData.answer || gameData.result;
            const jawabanArray = [jawaban.toString().toUpperCase()];

            // Simpan data game
            mathsGame[chatId] = {
                jawaban: jawabanArray,
                soal: gameData.soal || gameData.question || gameData.problem,
                timeout: Date.now() + 120000, // 2 menit
                attempts: 0,
                maxAttempts: 3,
                sender: m.sender,
                originalMessage: m // Simpan pesan asli untuk reply timeout
            };

            // Buat hint dari jawaban
            const mainAnswer = jawabanArray[0];
            const hint = mainAnswer.length > 3 ? 
                mainAnswer.substring(0, Math.ceil(mainAnswer.length * 0.4)) + '_'.repeat(Math.floor(mainAnswer.length * 0.6)) : 
                '_'.repeat(mainAnswer.length);
            
            mathsGame[chatId].hint = hint;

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
            const caption = `🔢 *MATEMATIKA CHALLENGE* 🔢

➗ *Soal Matematika:*
${gameData.soal || gameData.question || gameData.problem}

💡 *Petunjuk Awal:*
${hint}

⏰ *Informasi Game:*
• ⏱️ Waktu: 2 menit
• 🎯 Kesempatan: 3x percobaan
• 🏆 Hadiah: 500 XP + 100 Limit

📋 *Cara Bermain:*
• 🔢 Hitung operasi matematika dengan teliti
• ✍️ Ketik jawaban (angka) langsung di chat
• 🆘 Ketik \`.nyerahmath\` untuk menyerah
• 💡 Ketik \`.hintmath\` untuk petunjuk lebih detail

📅 *Detail Sesi:*
• 📆 ${dateStr}
• 🕐 ${timeStr}
• 👤 Pemain: ${m.pushName || 'User'}

🔢 *Math Power!*`;

            await m.reply(caption);

            // Set timeout untuk game
            setTimeout(() => {
                if (mathsGame[chatId]) {
                    const endDate = new Date();
                    const endTime = endDate.toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    
                    const timeoutMsg = `⏰ *WAKTU HABIS!* ⏰

🔢 *Game Matematika Berakhir*

📝 *Jawaban yang Benar:*
${mathsGame[chatId].jawaban.map((j, i) => `${i + 1}. ${j}`).join('\n')}

📊 *Detail Sesi:*
• 👤 Pemain: ${mathsGame[chatId].sender ? global.db?.data?.users?.[mathsGame[chatId].sender]?.name || 'User' : 'User'}
• ⏰ Berakhir: ${endTime}
• 🎯 Status: Timeout

🔢 *Ingin main lagi?*
Ketik \`.maths\` untuk memulai permainan baru!

➗ *Keep Calculating!*`;
                    
                    conn.sendMessage(chatId, {
                        text: timeoutMsg
                    }, { quoted: mathsGame[chatId].originalMessage });
                    delete mathsGame[chatId];
                }
            }, 120000);

        } else if (command === 'nyerahmath') {
            if (!mathsGame[chatId]) {
                return m.reply('❌ Tidak ada game matematika yang sedang berlangsung!');
            }

            const jawaban = mathsGame[chatId].jawaban;
            delete mathsGame[chatId];

            m.reply(`😔 *Kamu menyerah!*

🔢 *Jawaban yang benar:*
${jawaban.map((j, i) => `${i + 1}. ${j}`).join('\n')}

➗ Jangan putus asa! Ketik \`${usedPrefix}maths\` untuk coba lagi!`);

        } else if (command === 'hintmath') {
            if (!mathsGame[chatId]) {
                return m.reply('❌ Tidak ada game matematika yang sedang berlangsung!');
            }

            const game = mathsGame[chatId];
            const mainAnswer = game.jawaban[0];
            
            // Buat hint yang lebih detail
            const detailedHint = mainAnswer.length > 2 ? 
                mainAnswer.substring(0, Math.ceil(mainAnswer.length * 0.7)) + '_'.repeat(Math.floor(mainAnswer.length * 0.3)) : 
                mainAnswer.substring(0, 1) + '_'.repeat(mainAnswer.length - 1);

            m.reply(`💡 *Petunjuk Tambahan:*

🔤 *Hint:* ${detailedHint}
📏 *Panjang jawaban:* ${mainAnswer.length} digit/karakter

➗ *Soal:* ${game.soal}

⏰ Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik`);
        }

    } catch (error) {
        console.error('Error dalam maths:', error);
        m.reply(`❌ *Terjadi kesalahan!*

🔧 *Detail:* ${error.message}

🔄 Silakan coba lagi atau hubungi admin jika masalah berlanjut.`);
    }
}

// Handler untuk jawaban
handler.before = async function(m, { conn, usedPrefix }) {
    const chatId = m.chat;
    
    if (!mathsGame[chatId] || !m.text) return;
    
    // Skip jika pesan adalah command (dimulai dengan .)
    if (m.text.trim().startsWith('.')) return;
    
    const game = mathsGame[chatId];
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

✅ *Hasil yang benar:*
🔢 *Jawaban:* ${correctAnswer}

👤 *Pemenang:* ${m.pushName || 'User'}
⏰ *Waktu Jawab:* ${winTime}

🎁 *Hadiah yang Diterima:*
• 🌟 +${exp} XP
• 💎 +${limit} Limit

📈 *Status Terkini:*
• ⭐ Total XP: ${global.db.data.users[m.sender].exp}
• 💰 Total Limit: ${global.db.data.users[m.sender].limit}

🏆 *Math Genius!*
🔢 Ketik \`.maths\` untuk tantangan berikutnya!`;

        m.reply(winMsg);

        delete mathsGame[chatId];
        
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

🔢 *Game Over untuk ${m.pushName || 'User'}*

📝 *Jawaban yang Benar:*
${game.jawaban.map((j, i) => `${i + 1}. ${j}`).join('\n')}

📊 *Detail Sesi:*
• 👤 Pemain: ${m.pushName || 'User'}
• ⏰ Berakhir: ${failTime}
• 🎯 Status: Kesempatan Habis
• 🔄 Percobaan: ${game.attempts}/${game.maxAttempts}

💪 *Keep Learning!*
🔢 Ketik \`${usedPrefix}maths\` untuk mencoba lagi!

⚡ *Math Never Ends!*`;
            
            m.reply(failMsg);
            
            delete mathsGame[chatId];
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
• Ketik \`.hintmath\` untuk petunjuk lebih detail
• Periksa kembali perhitungan Anda
• Pastikan urutan operasi matematika benar

🔢 *Keep Calculating!*`;
            
            m.reply(wrongMsg);
        }
    }
};

// Plugin definition
handler.command = ['maths', 'nyerahmath', 'hintmath'];
handler.help = ['maths', 'nyerahmath', 'hintmath'];
handler.tags = ['game'];
handler.limit = false;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;