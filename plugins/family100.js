const axios = require('axios');

// Sistem penyimpanan game aktif
let family100Game = {};

async function handler(m, { conn, usedPrefix, command }) {
    const chatId = m.chat;
    
    try {
        if (command === 'family100') {
            // Cek apakah sudah ada game aktif di chat ini
            if (family100Game[chatId]) {
                return m.reply(`👨‍👩‍👧‍👦 *Game Family 100 masih berlangsung!*

❓ *Soal:* ${family100Game[chatId].soal}

📝 *Jawaban ditemukan:* ${family100Game[chatId].found}/${family100Game[chatId].total}

⏰ Waktu tersisa: ${Math.ceil((family100Game[chatId].timeout - Date.now()) / 1000)} detik

💰 Hadiah: ${family100Game[chatId].found * 50} XP + ${family100Game[chatId].found * 10} Limit

Ketik jawaban atau \`.nyerahfamily\` untuk menyerah`);
            }

            m.reply('👨‍👩‍👧‍👦 *MENYIAPKAN GAME FAMILY 100...*\n\n📥 Mengambil soal dari server...\n🎯 Memproses survey keluarga...\n⏳ Harap tunggu sebentar...');

            // Ambil data dari API
            const response = await axios.get('https://api.siputzx.my.id/api/games/family100', {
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
            const jawabanList = gameData.jawaban || gameData.answers || [];
            
            // Simpan data game
            family100Game[chatId] = {
                soal: gameData.soal || gameData.question,
                jawaban: jawabanList.map(j => j.toUpperCase()),
                foundAnswers: [],
                found: 0,
                total: jawabanList.length,
                timeout: Date.now() + 300000, // 5 menit untuk family100
                sender: m.sender,
                originalMessage: m // Simpan pesan asli untuk reply timeout
            };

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
            const caption = `👨‍👩‍👧‍👦 *FAMILY 100 CHALLENGE* 👨‍👩‍👧‍👦

❓ *Pertanyaan Survey:*
${gameData.soal || gameData.question}

🎯 *Target:* Temukan ${jawabanList.length} jawaban tersembunyi!

⏰ *Informasi Game:*
• ⏱️ Waktu: 5 menit
• 🎯 Jawaban: ${jawabanList.length} jawaban
• 🏆 Hadiah: 50 XP + 10 Limit per jawaban

📋 *Cara Bermain:*
• 🤔 Pikirkan jawaban yang paling umum
• ✍️ Ketik jawaban langsung di chat
• 🆘 Ketik \`.nyerahfamily\` untuk menyerah
• 💡 Ketik \`.hintfamily\` untuk bantuan

📅 *Detail Sesi:*
• 📆 ${dateStr}
• 🕐 ${timeStr}
• 👤 Pemain: ${m.pushName || 'User'}

👨‍👩‍👧‍👦 *Good Luck Family!*`;

            await m.reply(caption);

            // Set timeout untuk game
            setTimeout(() => {
                if (family100Game[chatId]) {
                    const endDate = new Date();
                    const endTime = endDate.toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    
                    const timeoutMsg = `⏰ *WAKTU HABIS!* ⏰

👨‍👩‍👧‍👦 *Game Family 100 Berakhir*

📊 *Hasil Survey:*
✅ *Jawaban yang ditemukan:* ${family100Game[chatId].found}/${family100Game[chatId].total}
${family100Game[chatId].foundAnswers.length > 0 ? `\n🎯 *Jawaban benar:*\n${family100Game[chatId].foundAnswers.map((ans, i) => `${i + 1}. ${ans}`).join('\n')}` : ''}

❌ *Jawaban yang terlewat:*
${family100Game[chatId].jawaban.filter(ans => !family100Game[chatId].foundAnswers.includes(ans)).map((ans, i) => `${i + 1}. ${ans}`).join('\n')}

📊 *Detail Sesi:*
• 👤 Pemain: ${family100Game[chatId].sender ? global.db?.data?.users?.[family100Game[chatId].sender]?.name || 'User' : 'User'}
• ⏰ Berakhir: ${endTime}
• 🎯 Skor: ${family100Game[chatId].found}/${family100Game[chatId].total}

👨‍👩‍👧‍👦 *Ingin main lagi?*
Ketik \`.family100\` untuk memulai survey baru!`;
                    
                    conn.sendMessage(chatId, {
                        text: timeoutMsg
                    }, { quoted: family100Game[chatId].originalMessage });
                    delete family100Game[chatId];
                }
            }, 300000);

        } else if (command === 'nyerahfamily') {
            if (!family100Game[chatId]) {
                return m.reply('❌ Tidak ada game family 100 yang sedang berlangsung!');
            }

            const game = family100Game[chatId];
            delete family100Game[chatId];

            m.reply(`😔 *Kamu menyerah!*

📊 *Hasil Survey:*
✅ *Jawaban yang ditemukan:* ${game.found}/${game.total}
${game.foundAnswers.length > 0 ? `\n🎯 *Jawaban benar:*\n${game.foundAnswers.map((ans, i) => `${i + 1}. ${ans}`).join('\n')}` : ''}

❌ *Jawaban yang terlewat:*
${game.jawaban.filter(ans => !game.foundAnswers.includes(ans)).map((ans, i) => `${i + 1}. ${ans}`).join('\n')}

👨‍👩‍👧‍👦 Jangan putus asa! Ketik \`${usedPrefix}family100\` untuk coba lagi!`);

        } else if (command === 'hintfamily') {
            if (!family100Game[chatId]) {
                return m.reply('❌ Tidak ada game family 100 yang sedang berlangsung!');
            }

            const game = family100Game[chatId];
            const remainingAnswers = game.jawaban.filter(ans => !game.foundAnswers.includes(ans));
            
            if (remainingAnswers.length === 0) {
                return m.reply('🎉 *Selamat! Semua jawaban sudah ditemukan!*');
            }
            
            // Berikan hint untuk jawaban yang belum ditemukan
            const hints = remainingAnswers.slice(0, 3).map(ans => {
                const words = ans.split(' ');
                return words.map(word => {
                    if (word.length <= 2) return word;
                    const showChars = Math.ceil(word.length * 0.5);
                    return word.substring(0, showChars) + '_'.repeat(word.length - showChars);
                }).join(' ');
            });

            m.reply(`💡 *Petunjuk Family 100:*

🎯 *Beberapa hint jawaban:*
${hints.map((hint, i) => `${i + 1}. ${hint}`).join('\n')}

📊 *Progress:* ${game.found}/${game.total} jawaban ditemukan
⏰ Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik

💭 *Tips:* Pikirkan jawaban yang paling umum dikatakan orang!`);
        }

    } catch (error) {
        console.error('Error dalam family100:', error);
        m.reply(`❌ *Terjadi kesalahan!*

🔧 *Detail:* ${error.message}

🔄 Silakan coba lagi atau hubungi admin jika masalah berlanjut.`);
    }
}

// Handler untuk jawaban
handler.before = async function(m, { conn, usedPrefix }) {
    const chatId = m.chat;
    
    if (!family100Game[chatId] || !m.text) return;
    
    // Skip jika pesan adalah command (dimulai dengan .)
    if (m.text.trim().startsWith('.')) return;
    
    const game = family100Game[chatId];
    const userAnswer = m.text.trim().toUpperCase();
    
    // Cek apakah jawaban benar dan belum ditemukan
    const correctAnswer = game.jawaban.find(jawaban => {
        // Cek jawaban persis
        if (jawaban === userAnswer) return true;
        
        // Cek jawaban dengan toleransi kesalahan ketik
        const similarity = calculateSimilarity(jawaban, userAnswer);
        return similarity >= 0.8;
    });

    if (correctAnswer && !game.foundAnswers.includes(correctAnswer)) {
        // Jawaban benar dan belum ditemukan
        game.foundAnswers.push(correctAnswer);
        game.found++;
        
        const exp = 50;
        const limit = 10;
        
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

        const winDate = new Date();
        const winTime = winDate.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        if (game.found === game.total) {
            // Semua jawaban ditemukan!
            const perfectMsg = `🎉 *PERFECT! SEMUA JAWABAN BENAR!* 🎉

✅ *Jawaban terakhir:* ${correctAnswer}
👤 *Master Survey:* ${m.pushName || 'User'}
⏰ *Waktu selesai:* ${winTime}

🏆 *Bonus Perfect Score:*
• 🌟 +${exp * 2} XP (Bonus x2)
• 💎 +${limit * 2} Limit (Bonus x2)

📈 *Status Terkini:*
• ⭐ Total XP: ${global.db.data.users[m.sender].exp + exp}
• 💰 Total Limit: ${global.db.data.users[m.sender].limit + limit}

🏆 *AMAZING WORK!*
👨‍👩‍👧‍👦 Ketik \`.family100\` untuk tantangan berikutnya!`;

            // Bonus untuk perfect score
            global.db.data.users[m.sender].exp += exp;
            global.db.data.users[m.sender].limit += limit;

            m.reply(perfectMsg);
            delete family100Game[chatId];
        } else {
            // Masih ada jawaban yang belum ditemukan
            const progressMsg = `✅ *JAWABAN BENAR!* ✅

🎯 *Jawaban:* ${correctAnswer}
👤 *Oleh:* ${m.pushName || 'User'}
⏰ *Waktu:* ${winTime}

🎁 *Hadiah:*
• 🌟 +${exp} XP
• 💎 +${limit} Limit

📊 *Progress:* ${game.found}/${game.total} jawaban ditemukan
⏳ Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik

👨‍👩‍👧‍👦 *Lanjutkan! Masih ada ${game.total - game.found} jawaban lagi!*`;

            m.reply(progressMsg);
        }
        
    } else if (correctAnswer && game.foundAnswers.includes(correctAnswer)) {
        // Jawaban sudah ditemukan sebelumnya
        m.reply(`🔄 *Jawaban sudah ditemukan sebelumnya!*

✅ *${correctAnswer}* sudah ada dalam daftar

📊 *Progress:* ${game.found}/${game.total} jawaban ditemukan
👨‍👩‍👧‍👦 *Cari jawaban lain yang belum ditemukan!*`);
        
    } else {
        // Jawaban salah atau tidak ada
        m.reply(`❌ *Jawaban tidak ada dalam survey!*

🎯 *Jawaban Anda:* ${userAnswer}
📊 *Progress:* ${game.found}/${game.total} jawaban ditemukan

💡 *Tips:* 
• Coba jawaban yang lebih umum
• Ketik \`.hintfamily\` untuk bantuan
• Pikirkan apa yang dikatakan kebanyakan orang

👨‍👩‍👧‍👦 *Keep Trying!*`);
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
handler.command = ['family100', 'nyerahfamily', 'hintfamily'];
handler.help = ['family100', 'nyerahfamily', 'hintfamily'];
handler.tags = ['game'];
handler.limit = false;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;