let handler = async (m, { conn }) => {
    // Cek apakah ada kontak baru yang terdeteksi
    if (global.newContactDetected && global.autoSaveLidJid) {
        try {
            const newContact = global.newContactDetected
            
            // Tunggu sebentar agar auto-save selesai
            setTimeout(async () => {
                try {
                    const contactInfo = global.autoSaveLidJid.getContactInfo(newContact.phoneNumber)
                    
                    if (contactInfo && contactInfo.usageCount === 1) {
                        // Kirim notifikasi ke owner
                        const alertMessage = `
🆕 *KONTAK BARU TERDETEKSI*

📱 Nomor: ${newContact.phoneNumber}
🆔 JID: ${newContact.jid}
🔗 LID: ${contactInfo.lid || 'Belum ada'}
📅 Waktu: ${new Date(newContact.timestamp).toLocaleString('id-ID')}
💬 Tipe: ${newContact.isGroup ? 'Group' : 'Private Chat'}
${newContact.isGroup ? `👥 Group: ${newContact.chat}` : ''}

✅ Data telah disimpan otomatis ke storage/contacts/
                        `.trim()
                        
                        // Kirim ke semua owner
                        for (let ownerJid of global.config.owner) {
                            const ownerNumber = ownerJid + '@s.whatsapp.net'
                            try {
                                await conn.sendMessage(ownerNumber, { text: alertMessage })
                            } catch (e) {
                                console.log(`Gagal kirim notifikasi ke ${ownerNumber}:`, e.message)
                            }
                        }
                        
                        console.log(`[NEW CONTACT] ${newContact.phoneNumber} berhasil disimpan dan notifikasi dikirim`)
                    }
                } catch (error) {
                    console.error('[NEW CONTACT ALERT ERROR]', error)
                }
            }, 2000)
            
            // Reset flag
            global.newContactDetected = null
            
        } catch (error) {
            console.error('[NEW CONTACT PROCESSING ERROR]', error)
        }
    }
    
    return false // Lanjutkan ke handler berikutnya
}

handler.before = true
handler.priority = 5 // Prioritas sedang, setelah auto-save

module.exports = handler