const axios = require('axios');

// Sistem penyimpanan game aktif
let cerdasCermatGame = {};

// Daftar mata pelajaran yang tersedia
const availableSubjects = [
    'matematika', 'ipa', 'ips', 'penjas', 'bahasa-indonesia', 
    'sejarah', 'geografi', 'pkn', 'seni-budaya', 'prakarya'
];

async function handler(m, { conn, usedPrefix, command, text }) {
    const chatId = m.chat;
    
    try {
        if (command === 'cc-sd' || command === 'cerdascermat') {
            // Cek apakah sudah ada game aktif di chat ini
            if (cerdasCermatGame[chatId]) {
                const game = cerdasCermatGame[chatId];
                const timeLeft = Math.ceil((game.timeout - Date.now()) / 1000);
                
                return m.reply(`🧠 *Game Cerdas Cermat masih berlangsung!*

📚 *Mata Pelajaran:* ${game.matapelajaran}
❓ *Soal ${game.currentQuestion}/${game.totalQuestions}:*
${game.currentSoal.pertanyaan}

📝 *Pilihan Jawaban:*
${game.currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}

⏰ Waktu tersisa: ${timeLeft} detik
💰 Hadiah: 500 XP + 100 Limit

Ketik huruf jawaban (a/b/c/d) atau \`.nyerahcc\` untuk menyerah`);
            }

            // Jika tidak ada input text, tampilkan menu pilihan mata pelajaran
            if (!text || !text.trim()) {
                // Set status menunggu pilihan mata pelajaran
                cerdasCermatGame[chatId] = {
                    status: 'waiting_subject',
                    timeout: Date.now() + 60000, // 1 menit untuk memilih
                    sender: m.sender,
                    originalMessage: m
                };

                return m.reply(`📚 *PILIH MATA PELAJARAN CERDAS CERMAT* 📚

🎓 *Mata Pelajaran Tersedia:*
${availableSubjects.map((subj, idx) => `${idx + 1}. ${subj.replace(/-/g, ' ').toUpperCase()}`).join('\n')}

📖 *Cara Memilih:*
Reply salah satu nomor (1-10) untuk memilih mata pelajaran

⏰ Waktu memilih: 60 detik

🧠 *Pilih sekarang!*`);
            }

            // Parse mata pelajaran dari command jika ada input langsung
            let matapelajaran;
            const inputSubject = text.trim().toLowerCase().replace(/\s+/g, '-');
            if (availableSubjects.includes(inputSubject)) {
                matapelajaran = inputSubject;
            } else {
                return m.reply(`❌ *Mata pelajaran tidak valid!*

📚 Gunakan \`.cc-sd\` untuk melihat menu pilihan mata pelajaran`);
            }

            m.reply(`🧠 *MENYIAPKAN GAME CERDAS CERMAT...*

📚 Mata Pelajaran: ${matapelajaran.replace(/-/g, ' ').toUpperCase()}
📥 Mengambil soal dari server...
🤓 Memproses pertanyaan pintar...
⏳ Harap tunggu sebentar...`);

            // Ambil data dari API
            const response = await axios.get(`https://api.siputzx.my.id/api/games/cc-sd?matapelajaran=${matapelajaran}&jumlahsoal=5`, {
                headers: {
                    'accept': '*/*',
                    'User-Agent': 'WhatsApp Bot/1.0'
                },
                timeout: 10000
            });

            const data = response.data;
            
            if (!data.status || !data.data || !data.data.soal || data.data.soal.length === 0) {
                return m.reply('❌ *Gagal mengambil soal!*\nSilakan coba lagi.');
            }

            const gameData = data.data;
            const soalList = gameData.soal;
            const currentSoal = soalList[0]; // Mulai dari soal pertama

            // Simpan data game
            cerdasCermatGame[chatId] = {
                matapelajaran: gameData.matapelajaran,
                soalList: soalList,
                currentQuestion: 1,
                totalQuestions: soalList.length,
                currentSoal: currentSoal,
                correctAnswers: 0,
                timeout: Date.now() + 180000, // 3 menit total
                attempts: 0,
                maxAttempts: 3,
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

            // Kirim soal pertama
            const caption = `🧠 *CERDAS CERMAT CHALLENGE* 🧠

📚 *Mata Pelajaran:* ${gameData.matapelajaran.replace(/-/g, ' ').toUpperCase()}
❓ *Soal ${cerdasCermatGame[chatId].currentQuestion}/${cerdasCermatGame[chatId].totalQuestions}:*

🤓 *Pertanyaan:*
${currentSoal.pertanyaan}

📝 *Pilihan Jawaban:*
${currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}

⏰ *Informasi Game:*
• ⏱️ Waktu: 3 menit total
• 📊 Soal: ${cerdasCermatGame[chatId].totalQuestions} pertanyaan
• 🏆 Hadiah: 500 XP + 100 Limit (per jawaban benar)

📋 *Cara Bermain:*
• 🤓 Ketik huruf jawaban (a, b, c, atau d)
• 🆘 Ketik \`.nyerahcc\` untuk menyerah
• 💡 Ketik \`.hintcc\` untuk petunjuk

📅 *Detail Sesi:*
• 📆 ${dateStr}
• 🕐 ${timeStr}
• 👤 Pemain: ${m.pushName || 'User'}

🧠 *Be Smart!*`;

            await m.reply(caption);

            // Set timeout untuk game
            setTimeout(() => {
                if (cerdasCermatGame[chatId]) {
                    const game = cerdasCermatGame[chatId];
                    const endDate = new Date();
                    const endTime = endDate.toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    
                    const timeoutMsg = `⏰ *WAKTU HABIS!* ⏰

🧠 *Game Cerdas Cermat Berakhir*

📊 *Hasil Akhir:*
• ✅ Jawaban Benar: ${game.correctAnswers}/${game.totalQuestions}
• 📚 Mata Pelajaran: ${game.matapelajaran.replace(/-/g, ' ').toUpperCase()}
• ⏰ Status: Timeout

📝 *Jawaban Soal Terakhir:*
${game.currentSoal.pertanyaan}
✅ Jawaban: ${game.currentSoal.jawaban_benar.toUpperCase()}

👤 *Pemain:* ${game.sender ? global.db?.data?.users?.[game.sender]?.name || 'User' : 'User'}
⏰ *Berakhir:* ${endTime}

🧠 *Ingin main lagi?*
Ketik \`.cc-sd\` untuk memulai permainan baru!

🤓 *Keep Learning!*`;
                    
                    conn.sendMessage(chatId, {
                        text: timeoutMsg
                    }, { quoted: cerdasCermatGame[chatId].originalMessage });
                    delete cerdasCermatGame[chatId];
                }
            }, 180000);

        } else if (command === 'nyerahcc') {
            if (!cerdasCermatGame[chatId]) {
                return m.reply('❌ Tidak ada game cerdas cermat yang sedang berlangsung!');
            }

            const game = cerdasCermatGame[chatId];
            delete cerdasCermatGame[chatId];

            m.reply(`😔 *Kamu menyerah!*

📊 *Hasil Sementara:*
• ✅ Jawaban Benar: ${game.correctAnswers}/${game.totalQuestions}
• 📚 Mata Pelajaran: ${game.matapelajaran.replace(/-/g, ' ').toUpperCase()}

📝 *Jawaban Soal Terakhir:*
${game.currentSoal.pertanyaan}
✅ Jawaban: ${game.currentSoal.jawaban_benar.toUpperCase()}

🧠 Jangan putus asa! Ketik \`${usedPrefix}cc-sd\` untuk coba lagi!`);

        } else if (command === 'hintcc') {
            if (!cerdasCermatGame[chatId]) {
                return m.reply('❌ Tidak ada game cerdas cermat yang sedang berlangsung!');
            }

            const game = cerdasCermatGame[chatId];
            const correctOption = game.currentSoal.jawaban_benar;
            const correctAnswer = game.currentSoal.semua_jawaban.find(opt => 
                Object.keys(opt)[0] === correctOption
            );
            const answerText = correctAnswer[correctOption];
            
            // Buat hint dari jawaban
            const hint = answerText.split(' ').map(word => {
                if (word.length <= 2) return word;
                const showChars = Math.ceil(word.length * 0.5);
                return word.substring(0, showChars) + '_'.repeat(word.length - showChars);
            }).join(' ');

            m.reply(`💡 *Petunjuk Jawaban:*

🔤 *Hint:* ${hint}
📝 *Opsi:* ${correctOption.toUpperCase()}
📏 *Panjang:* ${answerText.length} karakter

❓ *Soal:* ${game.currentSoal.pertanyaan}

⏰ Waktu tersisa: ${Math.ceil((game.timeout - Date.now()) / 1000)} detik`);
        }

    } catch (error) {
        console.error('Error dalam cc-sd:', error);
        m.reply(`❌ *Terjadi kesalahan!*

🔧 *Detail:* ${error.message}

🔄 Silakan coba lagi atau hubungi admin jika masalah berlanjut.`);
    }
}

// Handler untuk jawaban
handler.before = async function(m, { conn, usedPrefix }) {
    const chatId = m.chat;
    
    // ONLY process if cc-sd game is active and no other games are running
    if (!cerdasCermatGame[chatId] || !m.text) return;
    
    // Skip jika pesan adalah command (dimulai dengan .)
    if (m.text.trim().startsWith('.')) return;

    const currentGame = cerdasCermatGame[chatId];

    // Handle subject selection
    if (currentGame.status === 'waiting_subject') {
        const userInput = m.text.trim();
        const selectedNumber = parseInt(userInput);
        
        // Cek apakah input adalah nomor yang valid (1-10)
        if (!selectedNumber || selectedNumber < 1 || selectedNumber > availableSubjects.length) {
            return m.reply(`❌ *Pilihan tidak valid!*

Pilih nomor 1-10 sesuai mata pelajaran yang tersedia.

📚 Ketik \`.cc-sd\` untuk melihat menu lagi.`);
        }

        const selectedSubject = availableSubjects[selectedNumber - 1];
        
        try {
            m.reply(`🧠 *MENYIAPKAN GAME CERDAS CERMAT...*

📚 Mata Pelajaran: ${selectedSubject.replace(/-/g, ' ').toUpperCase()}
📥 Mengambil soal dari server...
🤓 Memproses pertanyaan pintar...
⏳ Harap tunggu sebentar...`);

            // Ambil data dari API
            const response = await axios.get(`https://api.siputzx.my.id/api/games/cc-sd?matapelajaran=${selectedSubject}&jumlahsoal=5`, {
                headers: {
                    'accept': '*/*',
                    'User-Agent': 'WhatsApp Bot/1.0'
                },
                timeout: 10000
            });

            const data = response.data;
            
            if (!data.status || !data.data || !data.data.soal || data.data.soal.length === 0) {
                delete cerdasCermatGame[chatId];
                return m.reply('❌ *Gagal mengambil soal!*\nSilakan coba lagi.');
            }

            const gameData = data.data;
            const soalList = gameData.soal;
            const currentSoal = soalList[0];

            // Update data game
            cerdasCermatGame[chatId] = {
                matapelajaran: gameData.matapelajaran,
                soalList: soalList,
                currentQuestion: 1,
                totalQuestions: soalList.length,
                currentSoal: currentSoal,
                correctAnswers: 0,
                timeout: Date.now() + 180000, // 3 menit total
                attempts: 0,
                maxAttempts: 3,
                sender: m.sender,
                originalMessage: currentGame.originalMessage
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

            // Kirim soal pertama
            const caption = `🧠 *CERDAS CERMAT CHALLENGE* 🧠

📚 *Mata Pelajaran:* ${gameData.matapelajaran.replace(/-/g, ' ').toUpperCase()}
❓ *Soal ${cerdasCermatGame[chatId].currentQuestion}/${cerdasCermatGame[chatId].totalQuestions}:*

🤓 *Pertanyaan:*
${currentSoal.pertanyaan}

📝 *Pilihan Jawaban:*
${currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}

⏰ *Informasi Game:*
• ⏱️ Waktu: 3 menit total
• 📊 Soal: ${cerdasCermatGame[chatId].totalQuestions} pertanyaan
• 🏆 Hadiah: 500 XP + 100 Limit (per jawaban benar)

📋 *Cara Bermain:*
• 🤓 Ketik huruf jawaban (a, b, c, atau d)
• 🆘 Ketik \`.nyerahcc\` untuk menyerah
• 💡 Ketik \`.hintcc\` untuk petunjuk

📅 *Detail Sesi:*
• 📆 ${dateStr}
• 🕐 ${timeStr}
• 👤 Pemain: ${m.pushName || 'User'}

🧠 *Be Smart!*`;

            await m.reply(caption);

            // Set timeout untuk game
            setTimeout(() => {
                if (cerdasCermatGame[chatId]) {
                    const game = cerdasCermatGame[chatId];
                    const endDate = new Date();
                    const endTime = endDate.toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });
                    
                    const timeoutMsg = `⏰ *WAKTU HABIS!* ⏰

🧠 *Game Cerdas Cermat Berakhir*

📊 *Hasil Akhir:*
• ✅ Jawaban Benar: ${game.correctAnswers}/${game.totalQuestions}
• 📚 Mata Pelajaran: ${game.matapelajaran.replace(/-/g, ' ').toUpperCase()}
• ⏰ Status: Timeout

📝 *Jawaban Soal Terakhir:*
${game.currentSoal.pertanyaan}
✅ Jawaban: ${game.currentSoal.jawaban_benar.toUpperCase()} - ${game.currentSoal.semua_jawaban.find(opt => Object.keys(opt)[0] === game.currentSoal.jawaban_benar)[game.currentSoal.jawaban_benar]}

👤 *Pemain:* ${game.sender ? global.db?.data?.users?.[game.sender]?.name || 'User' : 'User'}
⏰ *Berakhir:* ${endTime}

🧠 *Ingin main lagi?*
Ketik \`.cc-sd\` untuk memulai permainan baru!

🤓 *Keep Learning!*`;
                    
                    conn.sendMessage(chatId, {
                        text: timeoutMsg
                    }, { quoted: cerdasCermatGame[chatId].originalMessage });
                    delete cerdasCermatGame[chatId];
                }
            }, 180000);

        } catch (error) {
            console.error('Error dalam memuat game:', error);
            delete cerdasCermatGame[chatId];
            
            let errorMessage = '';
            
            if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
                errorMessage = `⏱️ *KONEKSI TIMEOUT* ⏱️

🌐 Server API tidak merespons dalam waktu yang ditentukan.
⚡ Koneksi internet mungkin lambat atau server sedang sibuk.

💡 *Solusi:*
• Coba lagi dalam 1-2 menit
• Pastikan koneksi internet stabil
• Pilih mata pelajaran lain terlebih dahulu`;
            
            } else if (error.response && error.response.status) {
                const statusCode = error.response.status;
                
                if (statusCode === 502 || statusCode === 503 || statusCode === 504) {
                    errorMessage = `🔧 *SERVER API BERMASALAH* 🔧

⚠️ Server penyedia soal sedang mengalami gangguan.
📡 Status: ${statusCode} - Server tidak dapat diakses

💡 *Solusi:*
• Tunggu 5-10 menit lalu coba lagi
• Server mungkin sedang maintenance
• Ini bukan kesalahan dari bot, tapi dari API penyedia soal`;
                
                } else if (statusCode === 429) {
                    errorMessage = `⚡ *TERLALU BANYAK PERMINTAAN* ⚡

🚦 Server membatasi permintaan karena terlalu banyak akses.

💡 *Solusi:*
• Tunggu 2-3 menit sebelum mencoba lagi
• Jangan spam command terlalu cepat`;
                
                } else {
                    errorMessage = `❌ *ERROR ${statusCode}* ❌

🔧 Server mengembalikan error: ${statusCode}
📡 Ada masalah teknis dengan penyedia soal.

💡 *Solusi:*
• Coba lagi dalam beberapa menit
• Hubungi admin jika masalah berlanjut`;
                }
            
            } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
                errorMessage = `🌐 *TIDAK DAPAT TERHUBUNG* 🌐

📡 Tidak dapat terhubung ke server penyedia soal.
🔌 Masalah koneksi atau server tidak aktif.

💡 *Solusi:*
• Periksa koneksi internet
• Coba lagi dalam beberapa menit
• Server mungkin sedang maintenance`;
            
            } else {
                errorMessage = `❌ *KESALAHAN TIDAK DIKENAL* ❌

🔧 *Detail Error:* ${error.message}

💡 *Solusi:*
• Coba pilih mata pelajaran lain
• Tunggu beberapa menit lalu coba lagi
• Hubungi admin jika masalah terus terjadi`;
            }
            
            errorMessage += `

📚 *Alternatif:*
Ketik \`.cc-sd\` untuk memilih mata pelajaran lain
atau coba fitur game lainnya terlebih dahulu.

🤖 *Status Bot:* Normal ✅
🌐 *Status API:* Bermasalah ❌`;
            
            m.reply(errorMessage);
        }
        return;
    }
    
    // Extra safety: Return early to prevent conflicts with other games
    try {
        // Check if other game plugins are active (prevent conflicts)
        const hasOtherGames = global.tebakBenderaGame?.[chatId] || 
                             global.tebakGambarGame?.[chatId] || 
                             global.family100Game?.[chatId] ||
                             global.asahOtakGame?.[chatId] ||
                             global.cakLontongGame?.[chatId] ||
                             global.mathsGame?.[chatId];
        
        if (hasOtherGames) return; // Don't process if other games are active
    } catch (e) {
        // Ignore check errors, continue processing
    }
    
    const gameState = cerdasCermatGame[chatId];
    const userAnswer = m.text.trim().toLowerCase();
    
    // Cek apakah jawaban adalah opsi yang valid (a, b, c, d)
    if (!['a', 'b', 'c', 'd'].includes(userAnswer)) {
        return m.reply(`❌ *Format jawaban salah!*

Ketik huruf pilihan: a, b, c, atau d

📝 *Soal:* ${gameState.currentSoal.pertanyaan}

${gameState.currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}`);
    }
    
    const correctAnswer = gameState.currentSoal.jawaban_benar;
    const isCorrect = userAnswer === correctAnswer;

    if (isCorrect) {
        // Jawaban benar
        gameState.correctAnswers++;
        
        // Tambah XP dan limit user
        const exp = 500;
        const limit = 100;
        
        if (!global.db.data.users[m.sender]) {
            global.db.data.users[m.sender] = {
                exp: 0,
                limit: 0,
                level: 1
            };
        }
        
        global.db.data.users[m.sender].exp += exp;
        global.db.data.users[m.sender].limit += limit;

        const winTime = new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        // Cek apakah masih ada soal berikutnya
        if (gameState.currentQuestion < gameState.totalQuestions) {
            // Lanjut ke soal berikutnya
            gameState.currentQuestion++;
            gameState.currentSoal = gameState.soalList[gameState.currentQuestion - 1];
            
            const nextMsg = `🎉 *JAWABAN BENAR!* 🎉

✅ *Jawaban:* ${userAnswer.toUpperCase()}
👤 *Pemenang:* ${m.pushName || 'User'}
⏰ *Waktu Jawab:* ${winTime}

🎁 *Hadiah:*
• 🌟 +${exp} XP
• 💎 +${limit} Limit

📊 *Progress:* ${gameState.currentQuestion - 1}/${gameState.totalQuestions} ✅

🧠 *SOAL BERIKUTNYA:*
❓ *Soal ${gameState.currentQuestion}/${gameState.totalQuestions}:*

${gameState.currentSoal.pertanyaan}

📝 *Pilihan Jawaban:*
${gameState.currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}

⏰ Waktu tersisa: ${Math.ceil((gameState.timeout - Date.now()) / 1000)} detik`;

            m.reply(nextMsg);
            
        } else {
            // Game selesai - semua soal telah dijawab
            const finalMsg = `🏆 *SELAMAT! GAME SELESAI!* 🏆

📊 *Hasil Akhir:*
• ✅ Jawaban Benar: ${gameState.correctAnswers}/${gameState.totalQuestions}
• 📚 Mata Pelajaran: ${gameState.matapelajaran.replace(/-/g, ' ').toUpperCase()}
• 🎯 Akurasi: ${Math.round((gameState.correctAnswers / gameState.totalQuestions) * 100)}%

🎁 *Total Hadiah:*
• 🌟 +${gameState.correctAnswers * exp} XP
• 💎 +${gameState.correctAnswers * limit} Limit

📈 *Status Terkini:*
• ⭐ Total XP: ${global.db.data.users[m.sender].exp}
• 💰 Total Limit: ${global.db.data.users[m.sender].limit}

${gameState.correctAnswers === gameState.totalQuestions ? 
'🏆 *PERFECT SCORE! AMAZING!*' : 
gameState.correctAnswers >= gameState.totalQuestions * 0.8 ? 
'🥇 *EXCELLENT PERFORMANCE!*' :
gameState.correctAnswers >= gameState.totalQuestions * 0.6 ?
'🥈 *GOOD JOB!*' :
'🥉 *KEEP PRACTICING!*'}

🧠 Ketik \`.cc-sd\` untuk tantangan berikutnya!`;

            m.reply(finalMsg);
            delete cerdasCermatGame[chatId];
        }
        
    } else {
        // Jawaban salah
        gameState.attempts++;
        
        if (gameState.attempts >= gameState.maxAttempts) {
            // Kesempatan habis untuk soal ini
            const correctOption = gameState.currentSoal.semua_jawaban.find(opt => 
                Object.keys(opt)[0] === correctAnswer
            );
            const correctText = correctOption[correctAnswer];
            
            const failMsg = `❌ *JAWABAN SALAH!* ❌

🎯 *Jawaban Anda:* ${userAnswer.toUpperCase()}
✅ *Jawaban Benar:* ${correctAnswer.toUpperCase()} - ${correctText}

📊 *Status:* Lanjut ke soal berikutnya
• 🔄 Percobaan: ${gameState.attempts}/${gameState.maxAttempts}
• ✅ Progress: ${gameState.currentQuestion - 1}/${gameState.totalQuestions}`;

            // Reset attempts untuk soal berikutnya
            gameState.attempts = 0;
            
            // Cek apakah masih ada soal berikutnya
            if (gameState.currentQuestion < gameState.totalQuestions) {
                gameState.currentQuestion++;
                gameState.currentSoal = gameState.soalList[gameState.currentQuestion - 1];
                
                const nextMsg = failMsg + `

🧠 *SOAL BERIKUTNYA:*
❓ *Soal ${gameState.currentQuestion}/${gameState.totalQuestions}:*

${gameState.currentSoal.pertanyaan}

📝 *Pilihan Jawaban:*
${gameState.currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}

⏰ Waktu tersisa: ${Math.ceil((gameState.timeout - Date.now()) / 1000)} detik`;

                m.reply(nextMsg);
            } else {
                // Game selesai
                const finalFailMsg = failMsg + `

🏆 *GAME SELESAI!*

📊 *Hasil Akhir:*
• ✅ Jawaban Benar: ${gameState.correctAnswers}/${gameState.totalQuestions}
• 📚 Mata Pelajaran: ${gameState.matapelajaran.replace(/-/g, ' ').toUpperCase()}
• 🎯 Akurasi: ${Math.round((gameState.correctAnswers / gameState.totalQuestions) * 100)}%

💪 *Keep Learning!*
🧠 Ketik \`.cc-sd\` untuk mencoba lagi!`;

                m.reply(finalFailMsg);
                delete cerdasCermatGame[chatId];
            }
            
        } else {
            const remaining = gameState.maxAttempts - gameState.attempts;
            const wrongTime = new Date().toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
            
            const wrongMsg = `❌ *JAWABAN BELUM TEPAT!* ❌

🎯 *Jawaban Anda:* ${userAnswer.toUpperCase()}
⏰ *Waktu Jawab:* ${wrongTime}
🔄 *Kesempatan Tersisa:* ${remaining}x untuk soal ini

📝 *Soal:* ${gameState.currentSoal.pertanyaan}

${gameState.currentSoal.semua_jawaban.map((opt, idx) => {
    const letter = Object.keys(opt)[0];
    const answer = opt[letter];
    return `${letter.toUpperCase()}. ${answer}`;
}).join('\n')}

⏳ *Waktu tersisa:* ${Math.ceil((gameState.timeout - Date.now()) / 1000)} detik

💡 *Bantuan:* Ketik \`.hintcc\` untuk petunjuk

🧠 *Keep Thinking!*`;
            
            m.reply(wrongMsg);
        }
    }
};

// Plugin definition
handler.command = ['cc-sd', 'cerdascermat', 'nyerahcc', 'hintcc'];
handler.help = ['cc-sd', 'cerdascermat'];
handler.tags = ['game'];
handler.limit = false;
handler.group = false;
handler.premium = false;
handler.owner = false;

module.exports = handler;