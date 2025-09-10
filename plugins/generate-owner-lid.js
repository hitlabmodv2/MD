let handler = async (m, { conn, args, usedPrefix, command }) => {
    if (!global.autoSaveLidJid) {
        return conn.reply(m.chat, '❌ Sistem auto-save LID/JID belum diinisialisasi!', m)
    }

    const phoneNumber = args[0]
    if (!phoneNumber) {
        return conn.reply(m.chat, `❌ Gunakan: ${usedPrefix + command} <nomor>\nContoh: ${usedPrefix + command} 6282263096788`, m)
    }

    const cleanNumber = phoneNumber.replace(/[^0-9]/g, '')
    const jid = cleanNumber + '@s.whatsapp.net'
    
    try {
        conn.reply(m.chat, '⏳ Mengambil LID yang akurat dari WhatsApp...', m)
        
        // Dapatkan LID yang benar dari WhatsApp
        let realLid = null
        if (typeof global.getLidFromJid === 'function') {
            realLid = await global.getLidFromJid(jid, conn)
        } else {
            // Fallback jika function belum tersedia
            const result = await conn.onWhatsApp(jid)
            if (result && result[0] && result[0].lid) {
                realLid = result[0].lid
            }
        }

        if (!realLid || realLid === jid) {
            return conn.reply(m.chat, `❌ Tidak dapat mendapatkan LID untuk nomor ${cleanNumber}.\nPastikan nomor tersebut terdaftar di WhatsApp.`, m)
        }

        // Simpan ke auto-save system
        const additionalData = {
            isGroup: false,
            chatType: 'private',
            messageType: 'owner_lid_generation',
            isOwner: true,
            addedBy: 'system_command',
            generatedAt: new Date().toISOString()
        }

        await global.autoSaveLidJid.saveContact(jid, realLid, additionalData)

        // Update config.js jika diperlukan
        if (!global.config.ownerlid.includes(realLid)) {
            global.config.ownerlid.push(realLid)
        }

        const message = `
✅ *LID BERHASIL DIGENERATE*

📱 Nomor: ${cleanNumber}
🆔 JID: ${jid}
🔗 LID: ${realLid}
📅 Generated: ${new Date().toLocaleString('id-ID')}

✅ Data telah disimpan ke:
• storage/contacts/${cleanNumber}.json
• storage/contacts/contacts_data.json  
• storage/contacts/jid_lid_mapping.json

💡 LID ini sudah ditambahkan ke config owner LID.
        `.trim()

        return conn.reply(m.chat, message, m)

    } catch (error) {
        console.error('[GENERATE LID ERROR]', error)
        return conn.reply(m.chat, `❌ Error: ${error.message}`, m)
    }
}

handler.help = ['genownerlid']
handler.tags = ['owner']
handler.command = /^(genownerlid|generatelid)$/i
handler.owner = true

module.exports = handler