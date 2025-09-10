// Plugin untuk mengubah mode bot (self/public)
let handler = async (m, { conn, args }) => {
    if (!global.config.owner.includes(m.sender.split('@')[0])) {
        return m.reply('❌ Command ini hanya untuk owner!')
    }
    
    if (!args[0]) {
        const currentMode = global.db.data.settings[conn.user.jid].self ? 'SELF' : 'PUBLIC'
        return m.reply(`🤖 *Bot Mode Status*

📊 Mode saat ini: *${currentMode}*

💡 Untuk mengubah mode:
• .mode self - Mode pribadi (hanya owner)
• .mode public - Mode publik (semua user)

ℹ️ *Penjelasan:*
• SELF: Bot hanya merespon owner
• PUBLIC: Bot merespon semua user`)
    }
    
    const mode = args[0].toLowerCase()
    
    if (mode === 'self') {
        global.db.data.settings[conn.user.jid].self = true
        return m.reply('✅ *Bot Mode: SELF*\n\n🔒 Bot sekarang hanya merespon owner\n📱 Mode pribadi aktif')
    } 
    else if (mode === 'public') {
        global.db.data.settings[conn.user.jid].self = false
        return m.reply('✅ *Bot Mode: PUBLIC*\n\n🌐 Bot sekarang merespon semua user\n📢 Mode publik aktif')
    }
    else {
        return m.reply('❌ Mode tidak valid!\n\nGunakan: .mode self atau .mode public')
    }
}

handler.help = ['mode']
handler.tags = ['owner']
handler.command = /^(mode|botmode)$/i
handler.owner = true

module.exports = handler