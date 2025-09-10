// Plugin test untuk cek bot response dan owner detection
let handler = async (m, { conn }) => {
    const isOwner = global.config.owner.includes(m.sender.split('@')[0])
    const botMode = global.db.data.settings[conn.user.jid].self ? 'SELF' : 'PUBLIC'
    
    const info = `🤖 *Bot Response Test*

📊 *Status:*
• Sender: ${m.sender.split('@')[0]}
• Owner: ${isOwner ? '✅ Ya' : '❌ Tidak'}
• Bot Mode: ${botMode}
• JID Bot: ${conn.user.jid}

🔍 *Deteksi:*
• Owner List: ${global.config.owner.join(', ')}
• Self Mode: ${global.db.data.settings[conn.user.jid].self}

✅ *Bot merespon normal!*`
    
    return m.reply(info)
}

handler.help = ['test']
handler.tags = ['info']
handler.command = /^(test|cek|check)$/i

module.exports = handler