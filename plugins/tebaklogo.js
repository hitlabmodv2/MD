const axios = require('axios');

// Sistem penyimpanan game aktif
let tebakLogoGame = {};

async function handler(m, { conn, usedPrefix, command }) {
    const chatId = m.chat;
    
    try {
        if (command === 'tebaklogo') {
            // Cek apakah sudah ada game aktif di chat ini
            if (tebakLogoGame[chatId]) {
                return m.reply(`🏢 *Game Tebak Logo masih berlangsung!*

🎯 *Brand:* ${tebakLogoGame[chatId].jawaban}

💡 *Petunjuk:* ${tebakLogoGame[chatId].hint || 'Belum ada petunjuk'}

⏰ Waktu tersisa: ${Math.ceil((tebakLogoGame[chatId].timeout - Date.now()) / 1000)} detik

💰 Hadiah: 500 XP + 100 Limit

Ketik jawaban atau \`.nyerahlogo\` untuk menyerah`);
            }

            m.reply('🏢 *MENYIAPKAN GAME TEBAK LOGO...*\n\n📥 Mengambil soal dari server...\n🎯 Memproses logo brand...\n⏳ Harap tunggu sebentar...');

            // Ambil data dari API
            const response = await axios.get('https://api.siputzx.my.id/api/games/tebaklogo', {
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
            const jawaban = gameData.jawaban || gameData.answer || gameData.brand;
            const jawabanArray = jawaban.split('/').map(j => j.trim().toUpperCase());

            // Simpan data game
            tebakLogoGame[chatId] = {
                jawaban: jawabanArray,
                img: gameData.img || gameData.image,
                timeout: Date.now() + 120000, // 2 menit
                attempts: 0,
                maxAttempts: 3,
                sender: m.sender,
                originalMessage: m // Simpan pesan asli untuk reply timeout
            };

            // Buat hint dari jawaban pertama
            const mainAnswer = jawabanArray[0];
            const hint = mainAnswer.split(' ').map(word => {
                if (word.length <= 3) return word;
                const hiddenChars = Math.floor(word.length * 0.4);
                return word.substring(0, word.length - hiddenChars) + '_'.repeat(hiddenChars);
            }).join(' ');
            
            tebakLogoGame[chatId].hint = hint;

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

            // Kirim gambar dan soal
            const caption = `🏢 *TEBAK LOGO CHALLENGE* 🏢

🎯 *Logo Brand/Perusahaan:*
Tebak nama brand dari logo berikut!

💡 *Petunjuk Awal:*
${hint}

⏰ *Informasi Game:*
• ⏱️ Waktu: 2 menit
• 🎯 Kesempatan: 3x percobaan
• 🏆 Hadiah: 500 XP + 100 Limit

📋 *Cara Bermain:*
• 👀 Perhatikan logo dengan teliti
• ✍️ Ketik nama brand langsung di chat
• 🆘 Ketik \`.nyerahlogo\` untuk menyerah
• 💡 Ketik \`.hintlogo\` untuk petunjuk lebih detail

📅 *Detail Sesi:*
• 📆 ${dateStr}
• 🕐 ${timeStr}
• 👤 Pemain: ${m.pushName || 'User'}

🏢 *Brand Knowledge!*`;

            await conn.sendMessage(chatId, {
                image: { url: gameData.img || gameData.image },
                caption: caption
            }, { quoted: m });

            // Set timeout untuk game
            setTimeout(() => {
                if (tebakLogoGame[chatId]) {
                    const endDate = new Date();
                    const endTime = endDate.toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    
                    const timeoutMsg = `⏰ *WAKTU HABIS!* ⏰

🏢 *Game Tebak Logo Berakhir*

📝 *Jawaban yang Benar:*
${tebakLogoGame[chatId].jawaban.map((j, i) => `${i + 1}. ${j}`).join('\n')}

📊 *Detail Sesi:*
• 👤 Pemain: ${tebakLogoGame[chatId].sender ? global.db?.data?.users?.[tebakLogoGame[chatId].sender]?.name || 'User' : 'User'}
• ⏰ Berakhir: ${endTime}
• 🎯 Status: Timeout

🏢 *Ingin main lagi?*
Ketik \`.tebaklogo\` untuk memulai permainan baru!

🎯 *Keep Learning Brands!*`;
                    
                    conn.sendMessage(chatId, {
                        text: timeoutMsg
                    }, { quoted: tebakLogoGame[chatId].originalMessage });
                    delete tebakLogoGame[chatId];
                }
            }, 120000);

        } else if (command === 'nyerahlogo') {
            if (!tebakLogoGame[chatId]) {
                return m.reply('❌ Tidak ada game tebak logo yang sedang berlangsung!');
            }

            const jawaban = tebakLogoGame[chatId].jawaban;
            delete tebakLogoGame[chatId];

            m.reply(`😔 *Kamu menyerah!*

🎯 *Jawaban yang benar:*
${jawaban.map((j, i) => `${i + 1}. ${j}`).join('\n')}

🏢 Jangan putus asa! Ketik \`${usedPrefix}tebaklogo\` untuk coba lagi!`);

        } else if (command === 'hintlogo') {
            if (!tebakLogoGame[chatId]) {
                return m.reply('❌ Tidak ada game tebak logo yang sedang berlangsung!');
            }

            const game = tebakLogoGame[chatId];
            const mainAnswer = game.jawaban[0];
            
            // Buat hint yang lebih detail
            const words = mainAnswer.split(' ');
            const detailedHint = words.map((word, index) => {
                if (word.length <= 2) return word;
                const showChars = Math.ceil(word.length * 0.6);
                return word.substring(0, showChars) + '_'.repeat(word.length - showChars);
            }).join(' ');

            m.reply(`💡 *Petunjuk Tambahan:*

🔤 *Hint:* ${detailedHint}
📝 *Jumlah kata:* ${words.length} kata
📏 *Panjang:* ${mainAnswer.length} karakter

🏢 *Tips:* Perhatikan warna, bentuk, dan simbol dalam logo

⏰ Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik`);
        }

    } catch (error) {
        console.error('Error dalam tebaklogo:', error);
        m.reply(`❌ *Terjadi kesalahan!*

🔧 *Detail:* ${error.message}

🔄 Silakan coba lagi atau hubungi admin jika masalah berlanjut.`);
    }
}

// Handler untuk jawaban
handler.before = async function(m, { conn, usedPrefix }) {
    const chatId = m.chat;
    
    if (!tebakLogoGame[chatId] || !m.text) return;
    
    // Skip jika pesan adalah command (dimulai dengan .)
    if (m.text.trim().startsWith('.')) return;
    
    const game = tebakLogoGame[chatId];
    const userAnswer = m.text.trim().toUpperCase();
    
    // Cek apakah jawaban benar
    const isCorrect = game.jawaban.some(jawaban => {
        // Cek jawaban persis
        if (jawaban === userAnswer) return true;
        
        // Cek jawaban dengan toleransi kesalahan ketik
        const similarity = calculateSimilarity(jawaban, userAnswer);
        return similarity >= 0.8;
    });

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
        
        const correctAnswer = game.jawaban.find(jawaban => 
            jawaban === userAnswer || calculateSimilarity(jawaban, userAnswer) >= 0.8
        );

        const winDate = new Date();
        const winTime = winDate.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        const winMsg = `🎉 *SELAMAT! JAWABAN BENAR!* 🎉

✅ *Brand yang benar:*
🎯 *Nama:* ${correctAnswer}

👤 *Pemenang:* ${m.pushName || 'User'}
⏰ *Waktu Jawab:* ${winTime}

🎁 *Hadiah yang Diterima:*
• 🌟 +${exp} XP
• 💎 +${limit} Limit

📈 *Status Terkini:*
• ⭐ Total XP: ${global.db.data.users[m.sender].exp}
• 💰 Total Limit: ${global.db.data.users[m.sender].limit}

🏆 *Brand Expert!*
🏢 Ketik \`.tebaklogo\` untuk tantangan berikutnya!`;

        m.reply(winMsg);

        delete tebakLogoGame[chatId];
        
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

🏢 *Game Over untuk ${m.pushName || 'User'}*

📝 *Jawaban yang Benar:*
${game.jawaban.map((j, i) => `${i + 1}. ${j}`).join('\n')}

📊 *Detail Sesi:*
• 👤 Pemain: ${m.pushName || 'User'}
• ⏰ Berakhir: ${failTime}
• 🎯 Status: Kesempatan Habis
• 🔄 Percobaan: ${game.attempts}/${game.maxAttempts}

💪 *Keep Learning!*
🏢 Ketik \`${usedPrefix}tebaklogo\` untuk mencoba lagi!

⚡ *Brands Are Everywhere!*`;
            
            m.reply(failMsg);
            
            delete tebakLogoGame[chatId];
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
• Ketik \`.hintlogo\` untuk petunjuk lebih detail
• Perhatikan detail logo dan warna
• Coba nama brand terkenal

🏢 *Keep Guessing!*`;
            
            m.reply(wrongMsg);
        }
    }
};

// Fungsi untuk menghitung similarity
function calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
}

function levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    
    return matrix[str2.length][str1.length];
}

// Plugin definition
handler.command = ['tebaklogo', 'nyerahlogo', 'hintlogo'];
handler.help = ['tebaklogo', 'nyerahlogo', 'hintlogo'];
handler.tags = ['game'];
handler.limit = false;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;