let handler = async (m, { conn }) => {
    // Plugin ini berjalan sebelum handler utama
    // untuk memberikan notifikasi jika ada kontak baru
    
    if (!global.autoSaveLidJid) return false
    
    try {
        const phoneNumber = m.sender.replace(/@s\.whatsapp\.net|@lid/g, '')
        const existingContact = global.autoSaveLidJid.getContactInfo(phoneNumber)
        
        // Jika kontak baru (belum pernah ada)
        if (!existingContact) {
            // Simpan info bahwa ini kontak baru
            global.newContactDetected = {
                jid: m.sender,
                phoneNumber: phoneNumber,
                timestamp: new Date().toISOString(),
                isGroup: m.isGroup,
                chat: m.chat
            }
        }
        
        return false // Lanjutkan ke handler berikutnya
    } catch (error) {
        console.error('[AUTO-SAVE NOTIFY ERROR]', error)
        return false
    }
}

handler.before = true
handler.priority = 10 // Prioritas tinggi

module.exports = handler