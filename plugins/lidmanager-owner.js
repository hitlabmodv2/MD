const fs = require('fs')
const path = require('path')

let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!global.autoSaveLidJid) {
        return conn.reply(m.chat, '❌ Sistem auto-save LID/JID belum diinisialisasi!', m)
    }

    const cmd = text?.split(' ')[0]?.toLowerCase()
    const args = text?.split(' ').slice(1)

    switch (cmd) {
        case 'stats':
        case 'status':
            const stats = global.autoSaveLidJid.getStats()
            const message = `
📊 *STATISTIK LID/JID AUTO-SAVE*

👥 Total Kontak: ${stats.totalContacts}
🔗 Total Mapping: ${stats.totalMappings}
📁 Storage Dir: ${stats.storageDir}

💾 *File Storage:*
• contacts_data.json
• jid_lid_mapping.json 
• Individual contact files

✅ Sistem auto-save berjalan normal!
            `.trim()
            return conn.reply(m.chat, message, m)

        case 'search':
        case 'cari':
            if (!args[0]) {
                return conn.reply(m.chat, `❌ Gunakan: ${usedPrefix + command} search <nomor>`, m)
            }
            
            const phoneNumber = args[0].replace(/[^0-9]/g, '')
            const contactInfo = global.autoSaveLidJid.getContactInfo(phoneNumber)
            
            if (!contactInfo) {
                return conn.reply(m.chat, `❌ Kontak ${phoneNumber} tidak ditemukan!`, m)
            }
            
            const contactMessage = `
📱 *INFO KONTAK: ${phoneNumber}*

🆔 JID: ${contactInfo.jid}
🔗 LID: ${contactInfo.lid || 'Tidak ada'}
📅 Pertama kali: ${new Date(contactInfo.firstSeen).toLocaleString('id-ID')}
🕐 Terakhir: ${new Date(contactInfo.lastSeen).toLocaleString('id-ID')}
📊 Total Penggunaan: ${contactInfo.usageCount}
💬 Tipe Chat: ${contactInfo.chatType || 'unknown'}
📝 Tipe Pesan: ${contactInfo.messageType || 'unknown'}
${contactInfo.lastGroupChat ? `👥 Group Terakhir: ${contactInfo.lastGroupChat}` : ''}
            `.trim()
            return conn.reply(m.chat, contactMessage, m)

        case 'list':
        case 'daftar':
            const contacts = global.autoSaveLidJid.loadContactsData()
            const contactList = Object.keys(contacts)
            
            if (contactList.length === 0) {
                return conn.reply(m.chat, '❌ Belum ada kontak yang tersimpan!', m)
            }
            
            const limit = 20
            const page = parseInt(args[0]) || 1
            const start = (page - 1) * limit
            const end = start + limit
            const pageData = contactList.slice(start, end)
            
            let listMessage = `📋 *DAFTAR KONTAK (Halaman ${page})*\n\n`
            
            pageData.forEach((phone, index) => {
                const contact = contacts[phone]
                listMessage += `${start + index + 1}. *${phone}*\n`
                listMessage += `   └ Penggunaan: ${contact.usageCount}x\n`
                listMessage += `   └ Terakhir: ${new Date(contact.lastSeen).toLocaleDateString('id-ID')}\n\n`
            })
            
            listMessage += `\nTotal: ${contactList.length} kontak\n`
            if (end < contactList.length) {
                listMessage += `📄 Gunakan ${usedPrefix + command} list ${page + 1} untuk halaman selanjutnya`
            }
            
            return conn.reply(m.chat, listMessage, m)

        case 'mapping':
        case 'map':
            if (!args[0]) {
                return conn.reply(m.chat, `❌ Gunakan: ${usedPrefix + command} mapping <jid/lid>`, m)
            }
            
            const input = args[0]
            let result
            
            if (input.includes('@lid')) {
                result = global.autoSaveLidJid.getJidFromLid(input)
                return conn.reply(m.chat, `🔗 LID: ${input}\n📱 JID: ${result || 'Tidak ditemukan'}`, m)
            } else if (input.includes('@s.whatsapp.net')) {
                result = global.autoSaveLidJid.getLidFromJid(input)
                return conn.reply(m.chat, `📱 JID: ${input}\n🔗 LID: ${result || 'Tidak ditemukan'}`, m)
            } else {
                return conn.reply(m.chat, '❌ Format tidak valid! Gunakan JID atau LID yang lengkap.', m)
            }

        case 'clear':
        case 'hapus':
            if (args[0] !== 'confirm') {
                return conn.reply(m.chat, `⚠️ *PERINGATAN!*\n\nIni akan menghapus SEMUA data LID/JID yang tersimpan!\n\nKetik: ${usedPrefix + command} clear confirm`, m)
            }
            
            try {
                const storageDir = path.join(process.cwd(), 'storage', 'contacts')
                if (fs.existsSync(storageDir)) {
                    fs.rmSync(storageDir, { recursive: true, force: true })
                }
                
                // Reinitialize
                global.autoSaveLidJid.init()
                
                return conn.reply(m.chat, '✅ Semua data LID/JID berhasil dihapus!', m)
            } catch (error) {
                return conn.reply(m.chat, `❌ Error: ${error.message}`, m)
            }

        case 'help':
        case 'bantuan':
        default:
            const helpMessage = `
🤖 *LID/JID MANAGER COMMANDS*

📊 *${usedPrefix + command} stats* - Lihat statistik
🔍 *${usedPrefix + command} search <nomor>* - Cari kontak
📋 *${usedPrefix + command} list [halaman]* - Daftar kontak
🔗 *${usedPrefix + command} mapping <jid/lid>* - Cek mapping
🗑️ *${usedPrefix + command} clear confirm* - Hapus semua data

ℹ️ Sistem ini secara otomatis menyimpan LID dan JID setiap kali bot digunakan.
            `.trim()
            return conn.reply(m.chat, helpMessage, m)
    }
}

handler.help = ['lidmanager']
handler.tags = ['owner']
handler.command = /^(lidmanager|lidmgr)$/i
handler.owner = true

module.exports = handler