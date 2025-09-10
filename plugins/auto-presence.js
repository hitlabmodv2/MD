/*
Auto Presence Plugin - Auto Typing & Auto Recording
Dibuat untuk WhatsApp Bot
Fitur: Auto typing dan recording saat ada pesan baru
Commands: autotyping, autorecord, typing, record
*/

let handler = async (m, { conn, text, usedPrefix, command, isROwner }) => {
    try {
        switch (command) {
            case 'autotyping':
                return await handleAutoTyping(m, conn, text, isROwner);
            case 'autorecord':
                return await handleAutoRecord(m, conn, text, isROwner);
            case 'autopresence':
                return await handleAutoPresenceStatus(m, conn);
            default:
                return m.reply('Command tidak dikenali');
        }
    } catch (error) {
        console.error('Error dalam auto-presence plugin:', error);
        m.reply('Terjadi kesalahan saat menjalankan command');
    }
};

// Handler untuk mengatur auto typing
async function handleAutoTyping(m, conn, text, isROwner) {
    if (!isROwner) return m.reply('❌ Command ini hanya untuk owner!');
    
    if (!text) {
        return m.reply(`🤖 *AUTO TYPING SETTINGS*

*Status:* ${global.setting.autoTyping ? '✅ Aktif' : '❌ Nonaktif'}
*Durasi:* ${global.setting.typingDuration}ms
*Private Chat:* ${global.setting.enableInPrivate ? '✅ Aktif' : '❌ Nonaktif'}
*Group Chat:* ${global.setting.enableInGroup ? '✅ Aktif' : '❌ Nonaktif'}

📋 *Cara Penggunaan:*
• \`autotyping on\` - Aktifkan auto typing
• \`autotyping off\` - Matikan auto typing
• \`autotyping private on/off\` - Atur untuk private chat
• \`autotyping group on/off\` - Atur untuk group chat
• \`autotyping duration 3000\` - Atur durasi (ms)`);
    }

    const args = text.toLowerCase().split(' ');
    
    if (args[0] === 'on') {
        global.setting.autoTyping = true;
        return m.reply('✅ Auto typing berhasil diaktifkan!');
    } 
    else if (args[0] === 'off') {
        global.setting.autoTyping = false;
        return m.reply('❌ Auto typing berhasil dimatikan!');
    }
    else if (args[0] === 'private') {
        if (args[1] === 'on') {
            global.setting.enableInPrivate = true;
            return m.reply('✅ Auto typing di private chat diaktifkan!');
        } else if (args[1] === 'off') {
            global.setting.enableInPrivate = false;
            return m.reply('❌ Auto typing di private chat dimatikan!');
        }
    }
    else if (args[0] === 'group') {
        if (args[1] === 'on') {
            global.setting.enableInGroup = true;
            return m.reply('✅ Auto typing di group chat diaktifkan!');
        } else if (args[1] === 'off') {
            global.setting.enableInGroup = false;
            return m.reply('❌ Auto typing di group chat dimatikan!');
        }
    }
    else if (args[0] === 'duration') {
        const duration = parseInt(args[1]);
        if (isNaN(duration) || duration < 1000 || duration > 10000) {
            return m.reply('❌ Durasi harus berupa angka antara 1000-10000 (ms)');
        }
        global.setting.typingDuration = duration;
        return m.reply(`✅ Durasi auto typing berhasil diubah menjadi ${duration}ms`);
    }
    else {
        return m.reply('❌ Parameter tidak valid. Gunakan: on/off/private/group/duration');
    }
}

// Handler untuk mengatur auto recording
async function handleAutoRecord(m, conn, text, isROwner) {
    if (!isROwner) return m.reply('❌ Command ini hanya untuk owner!');
    
    if (!text) {
        return m.reply(`🎙️ *AUTO RECORDING SETTINGS*

*Status:* ${global.setting.autoRecord ? '✅ Aktif' : '❌ Nonaktif'}
*Durasi:* ${global.setting.recordDuration}ms
*Private Chat:* ${global.setting.enableInPrivate ? '✅ Aktif' : '❌ Nonaktif'}
*Group Chat:* ${global.setting.enableInGroup ? '✅ Aktif' : '❌ Nonaktif'}

📋 *Cara Penggunaan:*
• \`autorecord on\` - Aktifkan auto recording
• \`autorecord off\` - Matikan auto recording
• \`autorecord private on/off\` - Atur untuk private chat
• \`autorecord group on/off\` - Atur untuk group chat
• \`autorecord duration 4000\` - Atur durasi (ms)`);
    }

    const args = text.toLowerCase().split(' ');
    
    if (args[0] === 'on') {
        global.setting.autoRecord = true;
        return m.reply('✅ Auto recording berhasil diaktifkan!');
    } 
    else if (args[0] === 'off') {
        global.setting.autoRecord = false;
        return m.reply('❌ Auto recording berhasil dimatikan!');
    }
    else if (args[0] === 'private') {
        if (args[1] === 'on') {
            global.setting.enableInPrivate = true;
            return m.reply('✅ Auto recording di private chat diaktifkan!');
        } else if (args[1] === 'off') {
            global.setting.enableInPrivate = false;
            return m.reply('❌ Auto recording di private chat dimatikan!');
        }
    }
    else if (args[0] === 'group') {
        if (args[1] === 'on') {
            global.setting.enableInGroup = true;
            return m.reply('✅ Auto recording di group chat diaktifkan!');
        } else if (args[1] === 'off') {
            global.setting.enableInGroup = false;
            return m.reply('❌ Auto recording di group chat dimatikan!');
        }
    }
    else if (args[0] === 'duration') {
        const duration = parseInt(args[1]);
        if (isNaN(duration) || duration < 1000 || duration > 15000) {
            return m.reply('❌ Durasi harus berupa angka antara 1000-15000 (ms)');
        }
        global.setting.recordDuration = duration;
        return m.reply(`✅ Durasi auto recording berhasil diubah menjadi ${duration}ms`);
    }
    else {
        return m.reply('❌ Parameter tidak valid. Gunakan: on/off/private/group/duration');
    }
}


// Handler untuk status auto presence
async function handleAutoPresenceStatus(m, conn) {
    const status = `🤖 *STATUS AUTO PRESENCE*

📝 *Auto Typing:*
├ Status: ${global.setting.autoTyping ? '✅ Aktif' : '❌ Nonaktif'}
├ Durasi: ${global.setting.typingDuration}ms
├ Private: ${global.setting.enableInPrivate ? '✅' : '❌'}
└ Group: ${global.setting.enableInGroup ? '✅' : '❌'}

🎙️ *Auto Recording:*
├ Status: ${global.setting.autoRecord ? '✅ Aktif' : '❌ Nonaktif'}
├ Durasi: ${global.setting.recordDuration}ms
├ Private: ${global.setting.enableInPrivate ? '✅' : '❌'}
└ Group: ${global.setting.enableInGroup ? '✅' : '❌'}

💡 *Commands Tersedia:*
• \`.autotyping\` - Atur auto typing (on/off/private/group/duration)
• \`.autorecord\` - Atur auto recording (on/off/private/group/duration)
• \`.autopresence\` - Lihat status`;

    return m.reply(status);
}

// Fungsi utama untuk auto presence (dipanggil dari handler.js)
async function executeAutoPresence(conn, m) {
    try {
        // Cek apakah fitur aktif
        if (!global.setting.autoTyping && !global.setting.autoRecord) return;
        
        // Cek apakah pesan dari bot sendiri
        if (m.key.fromMe) return;
        
        // Tentukan apakah grup atau private
        const isGroup = m.chat.includes('@g.us');
        const isPrivate = !isGroup;
        
        // Cek pengaturan berdasarkan jenis chat
        if (isPrivate && !global.setting.enableInPrivate) return;
        if (isGroup && !global.setting.enableInGroup) return;
        
        // Jalankan auto typing jika aktif
        if (global.setting.autoTyping) {
            await conn.sendPresenceUpdate('composing', m.chat);
            setTimeout(async () => {
                try {
                    await conn.sendPresenceUpdate('paused', m.chat);
                } catch (error) {
                    console.error('Error stopping typing:', error);
                }
            }, global.setting.typingDuration);
        }
        
        // Jalankan auto recording jika aktif (dengan delay agar tidak konflik)
        if (global.setting.autoRecord) {
            setTimeout(async () => {
                try {
                    await conn.sendPresenceUpdate('recording', m.chat);
                    setTimeout(async () => {
                        try {
                            await conn.sendPresenceUpdate('paused', m.chat);
                        } catch (error) {
                            console.error('Error stopping recording:', error);
                        }
                    }, global.setting.recordDuration);
                } catch (error) {
                    console.error('Error starting recording:', error);
                }
            }, global.setting.autoTyping ? global.setting.typingDuration + 500 : 0);
        }
        
    } catch (error) {
        console.error('Error dalam executeAutoPresence:', error);
    }
}

// Export fungsi untuk digunakan di handler.js
global.executeAutoPresence = executeAutoPresence;

// Definisi plugin
handler.command = ['autotyping', 'autorecord', 'autopresence'];
handler.help = ['autotyping', 'autorecord', 'autopresence'];
handler.tags = ['owner'];
handler.owner = true; // Owner only commands

module.exports = handler;